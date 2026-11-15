import jwt, { Secret, SignOptions } from "jsonwebtoken";
import { env } from "../config/env";

export interface UserTokenPayload {
  userId: string;
  email: string;
}

export function generateAccessToken(payload: UserTokenPayload): string {
  const options: SignOptions = {
    expiresIn: env.jwt.expiresIn as SignOptions["expiresIn"],
  };
  return jwt.sign(payload, env.jwt.secret as Secret, options);
}

export function generateRefreshToken(payload: UserTokenPayload): string {
  const options: SignOptions = {
    expiresIn: env.jwt.refreshExpiresIn as SignOptions["expiresIn"],
  };
  return jwt.sign(payload, env.jwt.refreshSecret as Secret, options);
}

export function verifyAccessToken(token: string): UserTokenPayload {
  return jwt.verify(token, env.jwt.secret as Secret) as unknown as UserTokenPayload;
}

export function verifyRefreshToken(token: string): UserTokenPayload {
  return jwt.verify(token, env.jwt.refreshSecret as Secret) as unknown as UserTokenPayload;
}
