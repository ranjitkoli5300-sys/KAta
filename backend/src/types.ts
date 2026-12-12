import type { Role, User } from '@prisma/client';
import type { TokenPayload } from 'google-auth-library';

export type AuthenticatedUser = Pick<
  User,
  'id' | 'name' | 'email' | 'profileImage' | 'authProvider' | 'role' | 'createdAt' | 'updatedAt'
>;

export type GoogleVerifier = (credential: string) => Promise<TokenPayload | undefined>;

export interface AuthTokenPayload {
  userId: string;
  role: Role;
}

export type PublicUser = Omit<User, 'password'>;
