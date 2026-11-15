import { prisma } from "../lib/prisma";

export async function getAllTasks(userId: string) {
  const result = await prisma.task.findMany({
    where: {
      userId: userId
    },
    select: {
      title: true,
      description: true,
      status: true,
      deadline: true,
      userId: true,
    },
    orderBy: {
      deadline: "asc",
    },
  });
  return result;
}

export async function getTaskById(id: string) {
  const task = await prisma.task.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      description: true,
      status: true,
      deadline: true,
      userId: true,
    },
  });
  return task;
}

export async function createTask(
  title: string,
  description: string | null | undefined,
  status: string = "01",
  deadline?: string | Date | null,
  userId?: string
) {
  const parsedDeadline = deadline ? new Date(deadline) : null;

  const create = await prisma.task.create({
    data: {
      title,
      description,
      status,
      deadline: parsedDeadline,
      userId,
    },
  });
  return create;
}

export async function updateTask(id: string, title: string, description: string | null | undefined, status: string, deadline?: string | Date | null) {
  const parsedDeadline = deadline ? new Date(deadline) : null;

  const update = await prisma.task.update({
    where: { id },
    data: {
      title,
      description,
      status,
      deadline: parsedDeadline,
    },
  });
  return update;
}

export async function deleteTaskById(id: string) {
  return await prisma.task.delete({
    where: { id },
  });
}