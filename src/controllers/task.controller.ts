import { Request, Response, NextFunction } from "express";
import * as taskService from "../services/task.service";
import { NotFoundError, BadRequestError } from "../utils/app-error";

export async function getTasks(req: Request, res: Response, next: NextFunction) {
  try {
    const tasks = await taskService.getAllTasks();
    res.status(200).json({
      success: true,
      message: "Berhasil mengambil data task",
      data: tasks,
    });
  } catch (error) {
    next(error);
  }
}

export async function getTaskById(req: Request<{ id: string }>, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;

    const task = await taskService.getTaskById(id);

    if (!task) {
      throw new NotFoundError(`Task dengan id '${id}' tidak ditemukan`);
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

export async function createTask(req: Request, res: Response, next: NextFunction) {
  try {
    const { title, description, deadline, status = "01" } = req.body;

    if (!title || typeof title !== "string" || !title.trim()) {
      throw new BadRequestError("Title wajib diisi");
    }

    if (deadline && isNaN(Date.parse(deadline))) {
      throw new BadRequestError("Format deadline tidak valid. Gunakan format YYYY-MM-DD");
    }

    await taskService.createTask(title.trim(), description, status, deadline);
    res.status(201).json({
      success: true,
      message: "Berhasil membuat task baru",
    });
  } catch (error) {
    next(error);
  }
}

export async function updateTask(req: Request<{ id: string }>, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const existingTask = await taskService.getTaskById(id);
    const { title, description, status, deadline } = req.body;

    if (!existingTask) {
      throw new NotFoundError(`Task dengan id '${id}' tidak ditemukan`);
    }

    await taskService.updateTask(id, title, description, status, deadline);
    res.status(200).json({
      success: true,
      message: "Berhasil mengupdate task",
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteTaskById(req: Request<{ id: string }>, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const existingTask = await taskService.getTaskById(id);

    if (!existingTask) {
      throw new NotFoundError(`Task dengan id '${id}' tidak ditemukan`);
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