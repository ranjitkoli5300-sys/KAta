import bcrypt from 'bcryptjs';
import { getEnv } from '../config/env.js';
import { AppError } from '../utils/errors.js';

export function sanitizeUser(user) {
  if (!user) return null;
  const { password: _password, ...safe } = user;
  return safe;
}

export async function registerUser(prisma, { name, email, password }) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError(409, 'An account with this email already exists.');
  }

  const { bcryptSaltRounds } = getEnv();
  const hashedPassword = await bcrypt.hash(password, bcryptSaltRounds);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
      role: 'USER', // Public registration always assigns USER
      authProvider: 'LOCAL',
    },
  });

  return sanitizeUser(user);
}

export async function loginUser(prisma, { email, password }) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new AppError(401, 'Invalid email or password.');
  }

  if (!user.password) {
    throw new AppError(401, 'This account uses Google Sign-In. Please continue with Google.');
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new AppError(401, 'Invalid email or password.');
  }

  return sanitizeUser(user);
}

export async function authenticateWithGoogle(prisma, googleVerifier, credential) {
  let payload;
  try {
    payload = await googleVerifier(credential);
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(401, 'Invalid Google credential.');
  }

  if (!payload || !payload.sub || !payload.email) {
    throw new AppError(401, 'Invalid Google account payload.');
  }

  if (payload.email_verified !== true) {
    throw new AppError(403, 'Your Google email address must be verified before signing in.');
  }

  const googleId = payload.sub;
  const email = payload.email.trim().toLowerCase();
  const name = (payload.name || email.split('@')[0]).trim();
  const picture = payload.picture || null;

  // 1. Check by Google ID first
  const byGoogleId = await prisma.user.findUnique({ where: { googleId } });
  if (byGoogleId) {
    if (picture && byGoogleId.profileImage !== picture) {
      const updated = await prisma.user.update({
        where: { id: byGoogleId.id },
        data: { profileImage: picture },
      });
      return sanitizeUser(updated);
    }
    return sanitizeUser(byGoogleId);
  }

  // 2. Safely link existing account with verified email without modifying role
  const byEmail = await prisma.user.findUnique({ where: { email } });
  if (byEmail) {
    if (byEmail.googleId && byEmail.googleId !== googleId) {
      throw new AppError(409, 'This email is already linked to another Google account.');
    }

    const linked = await prisma.user.update({
      where: { id: byEmail.id },
      data: {
        googleId,
        profileImage: byEmail.profileImage || picture,
        authProvider: byEmail.password ? 'BOTH' : 'GOOGLE',
      },
    });
    return sanitizeUser(linked);
  }

  // 3. Create new USER account
  try {
    const created = await prisma.user.create({
      data: {
        name,
        email,
        googleId,
        profileImage: picture,
        authProvider: 'GOOGLE',
        role: 'USER', // Never grant ADMIN via Google OAuth
        password: null,
      },
    });
    return sanitizeUser(created);
  } catch (err) {
    if (err?.code === 'P2002') {
      const retry = await prisma.user.findUnique({ where: { email } });
      if (retry && (!retry.googleId || retry.googleId === googleId)) {
        return sanitizeUser(retry);
      }
      throw new AppError(409, 'Account conflict occurred while signing in with Google.');
    }
    throw err;
  }
}

export async function updateUserProfile(prisma, userId, { name, profileImage }) {
  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      name,
      ...(profileImage !== undefined ? { profileImage: profileImage || null } : {}),
    },
  });
  return sanitizeUser(updated);
}
