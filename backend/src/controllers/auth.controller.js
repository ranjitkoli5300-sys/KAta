import {
  registerSchema,
  loginSchema,
  googleAuthSchema,
  updateProfileSchema,
} from '../validators/auth.validator.js';
import {
  registerUser,
  loginUser,
  authenticateWithGoogle,
  updateUserProfile,
} from '../services/auth.service.js';
import { signJwt, setAuthCookies, setCsrfCookie, clearAuthCookies, CSRF_COOKIE_NAME } from '../utils/jwt.js';

export function createAuthController(prisma, googleVerifier) {
  return {
    getCsrfToken: (req, res) => {
      const csrfToken = setCsrfCookie(res);
      res.status(200).json({ csrfToken });
    },

    register: async (req, res, next) => {
      try {
        const input = registerSchema.parse(req.body);
        const user = await registerUser(prisma, input);
        const token = signJwt({ userId: user.id, role: user.role });
        const csrfToken = setAuthCookies(res, token);
        res.status(201).json({ user, csrfToken });
      } catch (err) {
        next(err);
      }
    },

    login: async (req, res, next) => {
      try {
        const input = loginSchema.parse(req.body);
        const user = await loginUser(prisma, input);
        const token = signJwt({ userId: user.id, role: user.role });
        const csrfToken = setAuthCookies(res, token);
        res.status(200).json({ user, csrfToken });
      } catch (err) {
        next(err);
      }
    },

    googleLogin: async (req, res, next) => {
      try {
        const { credential } = googleAuthSchema.parse(req.body);
        const user = await authenticateWithGoogle(prisma, googleVerifier, credential);
        const token = signJwt({ userId: user.id, role: user.role });
        const csrfToken = setAuthCookies(res, token);
        res.status(200).json({ user, csrfToken });
      } catch (err) {
        next(err);
      }
    },

    me: async (req, res) => {
      const csrfToken = req.cookies?.[CSRF_COOKIE_NAME] || setCsrfCookie(res);
      res.status(200).json({ user: req.user, csrfToken });
    },

    updateProfile: async (req, res, next) => {
      try {
        const input = updateProfileSchema.parse(req.body);
        const user = await updateUserProfile(prisma, req.user.id, input);
        res.status(200).json({ user });
      } catch (err) {
        next(err);
      }
    },

    logout: (req, res) => {
      clearAuthCookies(res);
      res.status(200).json({ message: 'Logged out successfully.' });
    },
  };
}
