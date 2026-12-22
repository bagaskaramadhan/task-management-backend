import { Response, NextFunction } from "express";
import * as projectService from "../services/project.service";
import { NotFoundError, BadRequestError, UnauthorizedError } from "../utils/app-error";
import { AuthenticatedRequest } from "../middlewares/auth.middleware";
import { getUserProfile } from "../services/user.service";

export async function getProjects(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedError("User belum terautentikasi");
    }

    const emailMember = await getUserProfile(userId)

    const projects = await projectService.getAllProjects (userId, emailMember.email);
    res.status(200).json({
      success: true,
      message: "Berhasil mengambil data project",
      data: projects,
    });
  } catch (err) {
    next(err);
  }
}

export async function createProject(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
        const { projectName, description } = req.body;
        const userId = req.user?.userId;
        if (!userId) {
            throw new UnauthorizedError("User belum terautentikasi");
        }
        await projectService.createProject(projectName, description, userId);
        res.status(201).json({
            success: true,
            message: "Project berhasil dibuat",
        });
    } catch (err) {
        next(err);
    }
}