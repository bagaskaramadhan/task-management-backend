import { Response, NextFunction } from "express";
import * as taskService from "../services/task.service";
import { NotFoundError, BadRequestError, UnauthorizedError } from "../utils/app-error";
import { AuthenticatedRequest } from "../middlewares/auth.middleware";
import { getTaskMemberByUserId } from "../services/taskMember.service";
import { getUserProfile } from "../services/user.service";

export async function getTasks(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedError("User belum terautentikasi");
    }

    const projectId = typeof req.query.projectId === "string" ? req.query.projectId : undefined;
    const emailMember = await getUserProfile(userId);

    const tasks = await taskService.getAllTasks(userId, emailMember.email, projectId);
    res.status(200).json({
      success: true,
      message: "Berhasil mengambil data task",
      data: tasks,
    });
  } catch (error) {
    next(error);
  }
}

export async function getTaskById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedError("User belum terautentikasi");
    }

    const task = await taskService.getTaskById(id);
    if (!task) {
      throw new NotFoundError(`Task dengan id '${id}' tidak ditemukan`);
    }

    const isProjectMember = await getTaskMemberByUserId(task.projectId, userId);
    const hasAccess =
      task.createdBy === userId ||
      task.project.createdBy === userId ||
      Boolean(isProjectMember);

    if (!hasAccess) {
      throw new UnauthorizedError("Akses ditolak. Anda tidak memiliki izin untuk mengakses task ini");
    }

    res.status(200).json({
      success: true,
      message: "Berhasil mengambil detail task",
      data: task,
    });
  } catch (error) {
    next(error);
  }
}

export async function createTask(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const {
      projectId,
      title,
      description,
      deadline,
      status = "0",
      priority = "medium",
      memberId,
    } = req.body;
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedError("User belum terautentikasi");
    }

    if (!projectId || typeof projectId !== "string" || !projectId.trim()) {
      throw new BadRequestError("projectId wajib diisi");
    }

    if (!title || typeof title !== "string" || !title.trim()) {
      throw new BadRequestError("Title wajib diisi");
    }

    if (deadline && isNaN(Date.parse(deadline))) {
      throw new BadRequestError("Format deadline tidak valid. Gunakan format YYYY-MM-DD");
    }

    const createdTask = await taskService.createTask(
      projectId.trim(),
      title.trim(),
      description,
      status,
      deadline,
      userId,
      priority,
      memberId
    );
    res.status(201).json({
      success: true,
      message: "Berhasil membuat task baru",
      data: createdTask,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateTask(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedError("User belum terautentikasi");
    }

    const existingTask = await taskService.getTaskById(id);

    if (!existingTask) {
      throw new NotFoundError(`Task dengan id '${id}' tidak ditemukan`);
    }

    if (existingTask.createdBy !== userId && existingTask.project.createdBy !== userId) {
      throw new UnauthorizedError("Akses ditolak. Anda tidak memiliki izin untuk mengedit task ini");
    }

    const { title, description, status, priority, deadline, memberId } = req.body;
    if (deadline && isNaN(Date.parse(deadline))) {
      throw new BadRequestError("Format deadline tidak valid. Gunakan format YYYY-MM-DD");
    }

    const updatedTask = await taskService.updateTask(id, {
      title: typeof title === "string" ? title.trim() : undefined,
      description,
      status,
      priority,
      deadline,
      memberId,
    });

    res.status(200).json({
      success: true,
      message: "Berhasil mengupdate task",
      data: updatedTask,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteTaskById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedError("User belum terautentikasi");
    }

    const existingTask = await taskService.getTaskById(id);

    if (!existingTask) {
      throw new NotFoundError(`Task dengan id '${id}' tidak ditemukan`);
    }

    if (existingTask.createdBy !== userId && existingTask.project.createdBy !== userId) {
      throw new UnauthorizedError("Akses ditolak. Anda tidak memiliki izin untuk menghapus task ini");
    }

    await taskService.deleteTaskById(id);
    res.status(200).json({
      success: true,
      message: "Berhasil menghapus task",
    });
  } catch (error) {
    next(error);
  }
}
