import { Router } from "express";
import { getProjects, createProject } from "../controllers/project.controller";
import { authenticate } from "../middlewares/auth.middleware";

const router = Router();

router.use(authenticate);

// PROJECT
router.get("/", getProjects);
// router.get("/:id", getTaskById);
router.post("/", createProject);
// router.put("/:id", updateTask);
// router.delete("/:id", deleteTaskById);

export default router;
