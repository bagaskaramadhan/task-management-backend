import { prisma } from "../lib/prisma";
import { hashPassword, comparePassword } from "../utils/password";
import { ConflictError, UnauthorizedError, NotFoundError } from "../utils/app-error";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from "../utils/jwt";
import { removeMemberByEmail } from "./taskMember.service";

interface Member {
  email: string;
  name?: string;
}

export async function findUserByEmail(email: string) {
  return await prisma.user.findUnique({
    where: { email },
  });
}

export async function getUserProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw new NotFoundError("User tidak ditemukan");
  }

  return user;
}

export async function registerUser(name: string, email: string, rawPassword: string) {
  const existingUser = await findUserByEmail(email);
  if (existingUser) {
    throw new ConflictError("Email sudah terdaftar");
  }

  const hashedPassword = await hashPassword(rawPassword);

  const newUser = await prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
    },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
    },
  });

  return newUser;
}

export async function loginUser(email: string, rawPassword: string) {
  const user = await findUserByEmail(email);
  if (!user) {
    throw new UnauthorizedError("Email atau password salah");
  }

  const isPasswordValid = await comparePassword(rawPassword, user.password);
  if (!isPasswordValid) {
    throw new UnauthorizedError("Email atau password salah");
  }

  const tokenPayload = {
    userId: user.id,
    email: user.email,
  };

  const accessToken = generateAccessToken(tokenPayload);
  const refreshToken = generateRefreshToken(tokenPayload);

  // Simpan refresh token ke database (berlaku 7 hari)
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  await prisma.refreshToken.create({
    data: {
      token: refreshToken,
      userId: user.id,
      expiresAt,
    },
  });

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
    },
    accessToken,
    refreshToken,
  };
}

export async function refreshAccessToken(refreshTokenInput: string) {
  let payload;
  try {
    payload = verifyRefreshToken(refreshTokenInput);
  } catch {
    throw new UnauthorizedError("Refresh token tidak valid atau telah kedaluwarsa");
  }

  // Cek apakah refresh token tercatat di database dan belum expired
  const savedToken = await prisma.refreshToken.findUnique({
    where: { token: refreshTokenInput },
    include: { user: true },
  });

  if (!savedToken) {
    throw new UnauthorizedError("Refresh token tidak terdaftar atau telah dicabut");
  }

  if (new Date() > savedToken.expiresAt) {
    await prisma.refreshToken.delete({ where: { id: savedToken.id } });
    throw new UnauthorizedError("Refresh token telah kedaluwarsa. Silakan login kembali");
  }

  // Generate access token baru
  const newAccessToken = generateAccessToken({
    userId: savedToken.user.id,
    email: savedToken.user.email,
  });

  return {
    accessToken: newAccessToken,
  };
}

export async function logoutUser(refreshTokenInput: string) {
  try {
    await prisma.refreshToken.delete({
      where: { token: refreshTokenInput },
    });
  } catch {
    // Abaikan jika token memang sudah tidak ada
  }
}

export async function compareOldAndNewMember(oldMember: Member[], newMember: Member[]): Promise<Member[]> {
  const newEmails = new Set(newMember.map(item => item.email));
  const oldEmails = new Set(oldMember.map(item => item.email));
  const addedMembers = newMember.filter(item => !oldEmails.has(item.email));
  const removedMembers = oldMember.filter(item => !newEmails.has(item.email));

  await Promise.all(
    removedMembers.map((remove) => removeMemberByEmail(remove.email))
  );

  return addedMembers;
}
