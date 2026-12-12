import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
  email: z.string().trim().email('Please provide a valid email address').transform((v) => v.toLowerCase()),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be at most 128 characters'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address').transform((v) => v.toLowerCase()),
  password: z.string().min(1, 'Password is required'),
});

export const otpSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address').transform((v) => v.toLowerCase()),
  purpose: z.enum(['REGISTER', 'LOGIN']),
  otp: z.string().regex(/^\d{6}$/, 'Verification code must contain 6 digits'),
});

export const resendOtpSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address').transform((v) => v.toLowerCase()),
  purpose: z.enum(['REGISTER', 'LOGIN']),
});

export const googleAuthSchema = z.object({
  credential: z.string().trim().min(1, 'Google credential token is required'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  profileImage: z
    .string()
    .trim()
    .url('Profile image must be a valid URL')
    .or(z.literal(''))
    .optional(),
});
