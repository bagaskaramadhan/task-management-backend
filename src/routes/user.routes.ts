import { Router } from "express";
import {
  register,
  login,
  getProfile,
  refreshToken,
  logout,
} from "../controllers/user.controller";
import { authenticate } from "../middlewares/auth.middleware";

const router = Router();

// Public routes
router.post("/register", register);
router.post("/login", login);
router.post("/refresh-token", refreshToken);
router.post("/logout", logout);

// Protected routes (wajib token)
router.get("/me", authenticate, getProfile);

export default router;
