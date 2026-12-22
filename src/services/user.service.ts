import { prisma } from "../lib/prisma";
import { hashPassword, comparePassword } from "../utils/password";
import {
  ConflictError,
  UnauthorizedError,
  NotFoundError,
  BadRequestError,
} from "../utils/app-error";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from "../utils/jwt";
import { env } from "../config/env";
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

async function issueAuthTokens(user: { id: string; name: string; email: string }) {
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

export async function loginUser(email: string, rawPassword: string) {
  const user = await findUserByEmail(email);
  if (!user) {
    throw new UnauthorizedError("Email atau password salah");
  }

  if (!user.password) {
    throw new UnauthorizedError("Akun ini terdaftar menggunakan Google. Silakan login dengan Google");
  }

  const isPasswordValid = await comparePassword(rawPassword, user.password);
  if (!isPasswordValid) {
    throw new UnauthorizedError("Email atau password salah");
  }

  return await issueAuthTokens(user);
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

function ensureGoogleOAuthConfig() {
  if (!env.google.clientId || !env.google.clientSecret) {
    throw new BadRequestError(
      "Konfigurasi Google OAuth belum lengkap (GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET wajib diisi)"
    );
  }
}

export function getGoogleAuthUrl(): string {
  ensureGoogleOAuthConfig();

  const params = new URLSearchParams({
    client_id: env.google.clientId,
    redirect_uri: env.google.redirectUri,
    response_type: "code",
    scope: "openid email profile",
    access_type: "offline",
    prompt: "consent",
  });

  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

async function findOrCreateGoogleUser(profile: {
  googleId: string;
  email: string;
  name: string;
}) {
  const normalizedEmail = profile.email.trim().toLowerCase();

  let user = await prisma.user.findFirst({
    where: {
      OR: [{ googleId: profile.googleId }, { email: normalizedEmail }],
    },
  });

  if (!user) {
    user = await prisma.user.create({
      data: {
        name: profile.name || normalizedEmail.split("@")[0],
        email: normalizedEmail,
        googleId: profile.googleId,
        provider: "google",
      },
    });
  } else if (!user.googleId) {
    user = await prisma.user.update({
      where: { id: user.id },
      data: {
        googleId: profile.googleId,
      },
    });
  }

  return await issueAuthTokens(user);
}

export async function loginWithGoogleCode(code: string) {
  ensureGoogleOAuthConfig();

  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.google.clientId,
      client_secret: env.google.clientSecret,
      redirect_uri: env.google.redirectUri,
      grant_type: "authorization_code",
    }),
  });

  if (!tokenResponse.ok) {
    throw new UnauthorizedError("Gagal menukar authorization code dengan token Google");
  }

  const tokenData = (await tokenResponse.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    throw new UnauthorizedError("Access token Google tidak ditemukan");
  }

  const userInfoResponse = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });

  if (!userInfoResponse.ok) {
    throw new UnauthorizedError("Gagal mengambil profil user dari Google");
  }

  const googleUser = (await userInfoResponse.json()) as {
    sub?: string;
    email?: string;
    name?: string;
  };

  if (!googleUser.sub || !googleUser.email) {
    throw new UnauthorizedError("Data profil Google tidak lengkap");
  }

  return await findOrCreateGoogleUser({
    googleId: googleUser.sub,
    email: googleUser.email,
    name: googleUser.name || googleUser.email.split("@")[0],
  });
}

export async function loginWithGoogleIdToken(idToken: string) {
  if (!env.google.clientId) {
    throw new BadRequestError("GOOGLE_CLIENT_ID belum dikonfigurasi");
  }

  const response = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
  );

  if (!response.ok) {
    throw new UnauthorizedError("Google ID token tidak valid atau telah kedaluwarsa");
  }

  const payload = (await response.json()) as {
    aud?: string;
    sub?: string;
    email?: string;
    name?: string;
  };

  if (payload.aud !== env.google.clientId) {
    throw new UnauthorizedError("Google ID token tidak sesuai dengan client ID aplikasi");
  }

  if (!payload.sub || !payload.email) {
    throw new UnauthorizedError("Data profil pada Google ID token tidak lengkap");
  }

  return await findOrCreateGoogleUser({
    googleId: payload.sub,
    email: payload.email,
    name: payload.name || payload.email.split("@")[0],
  });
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
