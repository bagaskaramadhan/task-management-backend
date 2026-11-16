import { prisma } from "../lib/prisma";

export async function getAllTasks(createdBy: string) {
  const result = await prisma.task.findMany({
  where: {
    createdBy: createdBy,
  },
  select: {
    id: true,
    title: true,
    description: true,
    status: true,
    deadline: true,
    createdBy: true,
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
      title: true,
      description: true,
      status: true,
      deadline: true,
      createdBy: true,
      user: {
        select: {
          name: true,
          email: true,
        }
      }
    }
  });
  return task;
}

export async function createTask(
  title: string,
  description: string | null | undefined,
  status: string = "01",
  deadline?: string | Date | null,
  createdBy?: string
) {
  const parsedDeadline = deadline ? new Date(deadline) : null;

  const create = await prisma.task.create({
    data: {
      title,
      description,
      status,
      deadline: parsedDeadline,
      createdBy,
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