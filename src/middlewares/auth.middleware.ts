import { Request, Response, NextFunction } from "express";
import { verifyAccessToken, UserTokenPayload } from "../utils/jwt";
import { UnauthorizedError } from "../utils/app-error";

export interface AuthenticatedRequest extends Request {
  user?: UserTokenPayload;
}

export function authenticate(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new UnauthorizedError("Akses ditolak. Token tidak disediakan atau format tidak valid");
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      throw new UnauthorizedError("Akses ditolak. Token tidak ditemukan");
    }

    const decoded = verifyAccessToken(token);
    req.user = decoded;

    next();
  } catch (error: any) {
    if (error?.name === "TokenExpiredError") {
      return next(new UnauthorizedError("Token telah kedaluwarsa. Silakan login kembali atau refresh token"));
    }
    if (error?.name === "JsonWebTokenError") {
      return next(new UnauthorizedError("Token tidak valid"));
    }
    next(error);
  }
}
