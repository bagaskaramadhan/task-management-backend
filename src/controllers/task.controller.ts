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

    const emailMember = await getUserProfile(userId)

    const tasks = await taskService.getAllTasks(userId, emailMember.email);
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
    const userIdTask = await getTaskMemberByUserId(id, userId as string);
    const task = await taskService.getTaskById(id);
    if (!task) {
      throw new NotFoundError(`Task dengan id '${id}' tidak ditemukan`);
    }

    if (!userId) {
      throw new UnauthorizedError("User belum terautentikasi");
    }
    
    if (!userIdTask) {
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
    const { title, description, deadline, status = "01", members, taskList } = req.body;
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedError("User belum terautentikasi");
    }

    if (!title || typeof title !== "string" || !title.trim()) {
      throw new BadRequestError("Title wajib diisi");
    }

    if (deadline && isNaN(Date.parse(deadline))) {
      throw new BadRequestError("Format deadline tidak valid. Gunakan format YYYY-MM-DD");
    }

    await taskService.createTask(title.trim(), description, status, deadline, userId, members, taskList);
    res.status(201).json({
      success: true,
      message: "Berhasil membuat task baru",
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

    if (existingTask.createdBy !== userId) {
      throw new UnauthorizedError("Akses ditolak. Anda tidak memiliki izin untuk mengedit task ini");
    }

    const { title, description, status, deadline, members } = req.body;
    await taskService.updateTask(id, title, description, status, deadline, members);

    res.status(200).json({
      success: true,
      message: "Berhasil mengupdate task",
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

    if (existingTask.createdBy !== userId) {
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
