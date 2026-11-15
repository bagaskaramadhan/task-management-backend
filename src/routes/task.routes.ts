import { Router } from "express";
import { getTasks, getTaskById, createTask, updateTask, deleteTaskById } from "../controllers/task.controller";

const router = Router();

// TASK
router.get("/", getTasks);
router.get("/:id", getTaskById);
router.post("/", createTask);
router.put("/:id", updateTask);
router.delete("/:id", deleteTaskById)

export default router;
