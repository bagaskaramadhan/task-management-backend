import { Router } from "express";
import taskRoutes from "./task.routes";
import userRoutes from "./user.routes";
import projectRoutes from "./project.routes";

const router = Router();
const prefix = "/management";
router.use(`${prefix}/tasks`, taskRoutes);
router.use(`${prefix}/users`, userRoutes);
router.use(`${prefix}/projects`, projectRoutes);

export default router;
