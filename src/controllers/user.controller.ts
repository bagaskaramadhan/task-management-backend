import { Request, Response, NextFunction } from "express";
import * as userService from "../services/user.service";
import { BadRequestError, UnauthorizedError } from "../utils/app-error";
import { AuthenticatedRequest } from "../middlewares/auth.middleware";

export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const { name, email, password } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      throw new BadRequestError("Nama wajib diisi");
    }

    if (!email || typeof email !== "string" || !email.trim()) {
      throw new BadRequestError("Email wajib diisi");
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      throw new BadRequestError("Format email tidak valid");
    }

    if (!password || typeof password !== "string" || password.length < 6) {
      throw new BadRequestError("Password minimal 6 karakter");
    }

    await userService.registerUser(
      name.trim(),
      email.trim().toLowerCase(),
      password
    );

    res.status(201).json({
      success: true,
      message: "Registrasi user berhasil",
    });
  } catch (error) {
    next(error);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, password } = req.body;

    if (!email || typeof email !== "string" || !email.trim()) {
      throw new BadRequestError("Email wajib diisi");
    }

    if (!password || typeof password !== "string") {
      throw new BadRequestError("Password wajib diisi");
    }

    const result = await userService.loginUser(email.trim().toLowerCase(), password);

    res.status(200).json({
      success: true,
      message: "Login berhasil",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getProfile(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      throw new UnauthorizedError("User belum terautentikasi");
    }

    const profile = await userService.getUserProfile(userId);

    res.status(200).json({
      success: true,
      message: "Berhasil mengambil profil user",
      data: profile,
    });
  } catch (error) {
    next(error);
  }
}

export async function refreshToken(req: Request, res: Response, next: NextFunction) {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken || typeof refreshToken !== "string") {
      throw new BadRequestError("Refresh token wajib disertakan");
    }

    const result = await userService.refreshAccessToken(refreshToken);

    res.status(200).json({
      success: true,
      message: "Access token berhasil diperbarui",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function logout(req: Request, res: Response, next: NextFunction) {
  try {
    const { refreshToken } = req.body;

    if (refreshToken && typeof refreshToken === "string") {
      await userService.logoutUser(refreshToken);
    }

    res.status(200).json({
      success: true,
      message: "Logout berhasil",
    });
  } catch (error) {
    next(error);
  }
}
