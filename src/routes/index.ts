import { Router } from "express";
import taskRoutes from "./task.routes";

const router = Router();
const prefix = "/management";
router.use(`${prefix}/tasks`, taskRoutes);

export default router;
