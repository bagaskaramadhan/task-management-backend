import { Request, Response, NextFunction } from "express";
import { Prisma } from "@prisma/client";
import { AppError } from "../utils/app-error";

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case "P2002":
        return res.status(409).json({
          success: false,
          message: "Data yang dimasukkan sudah ada (unique constraint violation)",
        });
      case "P2025":
        return res.status(404).json({
          success: false,
          message: "Data tidak ditemukan",
        });
      default:
        console.error("Prisma Error:", err.code, err.message);
        return res.status(400).json({
          success: false,
          message: "Terjadi kesalahan pada operasi database",
          ...(process.env.NODE_ENV === "development" && {
            code: err.code,
            detail: err.message,
          }),
        });
    }
  }

  if (
    err instanceof Prisma.PrismaClientValidationError ||
    err?.name === "PrismaClientValidationError"
  ) {
    return res.status(400).json({
      success: false,
      message: "Format input data tidak valid",
    });
  }

  const driverMessage: string | undefined = err?.meta?.driverAdapterError?.message;
  if (driverMessage?.includes("invalid input syntax for type uuid")) {
    return res.status(400).json({
      success: false,
      message: "Format ID tidak valid (harus format UUID)",
    });
  }

  console.error("Unhandled Error:", err);

  return res.status(500).json({
    success: false,
    message: "Terjadi kesalahan pada server",
    ...(process.env.NODE_ENV === "development" && {
      detail: err?.message,
      stack: err?.stack,
    }),
  });
}
