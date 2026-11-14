import { prisma } from "../lib/prisma";

export async function getAllTasks() {
  const result = await prisma.task.findMany({
    select: {
      title: true,
      description: true,
      status: true,
      deadline: true,
    },
    orderBy: {
      deadline: "desc",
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
    },
  });
  return task;
}
