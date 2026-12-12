import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { getEnv } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import { sanitizeUser } from './auth.service.js';

const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const OTP_MAX_REQUESTS_PER_HOUR = 5;

function hashOtp(email, purpose, otp) {
  const { jwtSecret } = getEnv();
  return createHmac('sha256', jwtSecret).update(`${email}:${purpose}:${otp}`).digest('hex');
}

function makeOtp() {
  return String(randomInt(0, 1_000_000)).padStart(6, '0');
}

async function issueOtp(prisma, emailService, challengeData) {
  const now = new Date();
  const latest = await prisma.emailOtpChallenge.findFirst({
    where: { email: challengeData.email, purpose: challengeData.purpose },
    orderBy: { createdAt: 'desc' },
  });

  if (latest && now.getTime() - new Date(latest.createdAt).getTime() < OTP_RESEND_COOLDOWN_MS) {
    throw new AppError(429, 'Please wait one minute before requesting another code.');
  }

  const recentRequests = await prisma.emailOtpChallenge.count({
    where: {
      email: challengeData.email,
      purpose: challengeData.purpose,
      createdAt: { gte: new Date(now.getTime() - 60 * 60 * 1000) },
    },
  });
  if (recentRequests >= OTP_MAX_REQUESTS_PER_HOUR) {
    throw new AppError(429, 'Too many verification code requests. Try again later.');
  }

  await prisma.emailOtpChallenge.updateMany({
    where: { email: challengeData.email, purpose: challengeData.purpose, consumedAt: null },
    data: { consumedAt: now },
  });

  const otp = makeOtp();
  const challenge = await prisma.emailOtpChallenge.create({
    data: {
      ...challengeData,
      otpHash: hashOtp(challengeData.email, challengeData.purpose, otp),
      expiresAt: new Date(now.getTime() + OTP_TTL_MS),
      attempts: 0,
    },
  });

  try {
    await emailService.sendOtpEmail({
      email: challenge.email,
      name: challenge.name || challengeData.displayName,
      otp,
      purpose: challenge.purpose,
    });
  } catch (error) {
    await prisma.emailOtpChallenge.update({
      where: { id: challenge.id },
      data: { consumedAt: new Date() },
    });
    throw error;
  }

  return { email: challenge.email, purpose: challenge.purpose };
}

export async function requestRegistrationOtp(prisma, emailService, { name, email, password }) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError(409, 'An account with this email already exists.');
  }

  const { bcryptSaltRounds } = getEnv();
  const passwordHash = await bcrypt.hash(password, bcryptSaltRounds);
  return issueOtp(prisma, emailService, {
    email,
    purpose: 'REGISTER',
    name,
    passwordHash,
    userId: null,
  });
}

export async function requestLoginOtp(prisma, emailService, { email, password }) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.password) {
    throw new AppError(401, 'Invalid email or password.');
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new AppError(401, 'Invalid email or password.');
  }

  return issueOtp(prisma, emailService, {
    email,
    purpose: 'LOGIN',
    userId: user.id,
    name: user.name,
    passwordHash: null,
  });
}

export async function resendOtp(prisma, emailService, { email, purpose }) {
  const previous = await prisma.emailOtpChallenge.findFirst({
    where: { email, purpose },
    orderBy: { createdAt: 'desc' },
  });
  if (!previous || previous.consumedAt) {
    throw new AppError(400, 'Request a new verification code first.');
  }

  if (purpose === 'REGISTER') {
    if (!previous.name || !previous.passwordHash) {
      throw new AppError(400, 'Registration verification is no longer available. Please register again.');
    }
    return issueOtp(prisma, emailService, {
      email,
      purpose,
      name: previous.name,
      passwordHash: previous.passwordHash,
      userId: null,
    });
  }

  const user = await prisma.user.findUnique({ where: { id: previous.userId } });
  if (!user) {
    throw new AppError(400, 'This login request is no longer available. Please sign in again.');
  }
  return issueOtp(prisma, emailService, {
    email,
    purpose,
    userId: user.id,
    name: user.name,
    passwordHash: null,
  });
}

export async function verifyEmailOtp(prisma, { email, purpose, otp }) {
  const now = new Date();
  const challenge = await prisma.emailOtpChallenge.findFirst({
    where: { email, purpose, consumedAt: null, expiresAt: { gt: now } },
    orderBy: { createdAt: 'desc' },
  });
  if (!challenge || challenge.attempts >= OTP_MAX_ATTEMPTS) {
    throw new AppError(400, 'The verification code is invalid or expired.');
  }

  const receivedHash = Buffer.from(hashOtp(email, purpose, otp), 'hex');
  const storedHash = Buffer.from(challenge.otpHash, 'hex');
  const isValid = receivedHash.length === storedHash.length && timingSafeEqual(receivedHash, storedHash);

  if (!isValid) {
    await prisma.emailOtpChallenge.updateMany({
      where: { id: challenge.id, consumedAt: null, attempts: { lt: OTP_MAX_ATTEMPTS } },
      data: { attempts: { increment: 1 } },
    });
    throw new AppError(400, 'The verification code is invalid or expired.');
  }

  const user = await prisma.$transaction(async (tx) => {
    const consumed = await tx.emailOtpChallenge.updateMany({
      where: {
        id: challenge.id,
        consumedAt: null,
        expiresAt: { gt: now },
        attempts: { lt: OTP_MAX_ATTEMPTS },
      },
      data: { consumedAt: now },
    });
    if (consumed.count !== 1) {
      throw new AppError(400, 'The verification code is invalid or expired.');
    }

    if (purpose === 'REGISTER') {
      const created = await tx.user.create({
        data: {
          name: challenge.name,
          email: challenge.email,
          password: challenge.passwordHash,
          role: 'USER',
          authProvider: 'LOCAL',
        },
      });
      return sanitizeUser(created);
    }

    const existing = await tx.user.findUnique({ where: { id: challenge.userId } });
    if (!existing) {
      throw new AppError(401, 'This account is no longer available.');
    }
    return sanitizeUser(existing);
  });

  return user;
}
