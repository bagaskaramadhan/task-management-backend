import { Request, Response, NextFunction } from "express";
import * as taskService from "../services/task.service";

export async function getTasks(req: Request, res: Response, next: NextFunction) {
  try {
    const tasks = await taskService.getAllTasks();
    res.status(200).json({
      success: true,
      message: "Berhasil mengambil data task",
      data: tasks,
    });
  } catch (error) {
    console.log(error);
    next(error);
  }
}

export async function getTaskById(req: Request<{ id: string }>, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;

    const task = await taskService.getTaskById(id);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: `Task dengan id '${id}' tidak ditemukan`,
      });
    }

    res.status(200).json({
      success: true,
      message: "Berhasil mengambil detail task",
      data: task,
    });
  } catch (error) {
    console.log(error);
    next(error);
  }
}
