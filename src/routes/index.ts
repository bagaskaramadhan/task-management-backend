import { Router } from "express";
import taskRoutes from "./task.routes";
import userRoutes from "./user.routes";

const router = Router();
const prefix = "/management";
router.use(`${prefix}/tasks`, taskRoutes);
router.use(`${prefix}/users`, userRoutes);

export default router;
