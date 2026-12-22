import { Router } from "express";
import {
  register,
  login,
  getProfile,
  refreshToken,
  logout,
  googleAuthRedirect,
  googleAuthCallback,
  googleLoginWithToken,
} from "../controllers/user.controller";
import { authenticate } from "../middlewares/auth.middleware";

const router = Router();

// Public routes
router.post("/register", register);
router.post("/login", login);
router.post("/refresh-token", refreshToken);
router.post("/logout", logout);

// Google OAuth routes
router.get("/auth/google", googleAuthRedirect);
router.get("/auth/google/callback", googleAuthCallback);
router.post("/auth/google", googleLoginWithToken);

// Protected routes (wajib token)
router.get("/me", authenticate, getProfile);

export default router;
