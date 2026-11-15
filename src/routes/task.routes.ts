import { Router } from "express";
import { getTasks, getTaskById, createTask, updateTask, deleteTaskById } from "../controllers/task.controller";
import { authenticate } from "../middlewares/auth.middleware";

const router = Router();

router.use(authenticate);

// TASK
router.get("/", getTasks);
router.get("/:id", getTaskById);
router.post("/", createTask);
router.put("/:id", updateTask);
router.delete("/:id", deleteTaskById);

export default router;
