import { prisma } from "../lib/prisma";
import { NotFoundError, UnauthorizedError } from "../utils/app-error";

export async function getAllTasks(
  userId: string,
  emailMember: string,
  projectId?: string
) {
  return await prisma.taskList.findMany({
    where: {
      ...(projectId ? { projectId } : {}),
      OR: [
        { createdBy: userId },
        { project: { createdBy: userId } },
        {
          project: {
            members: {
              some: {
                OR: [{ userId }, { email: emailMember }],
              },
            },
          },
        },
      ],
    },
    include: {
      project: {
        select: {
          id: true,
          projectName: true,
          createdBy: true,
        },
      },
      member: {
        select: {
          id: true,
          userId: true,
          email: true,
          role: true,
        },
      },
    },
    orderBy: [{ deadline: "asc" }, { createdAt: "desc" }],
  });
}

export async function getTaskById(id: string) {
  return await prisma.taskList.findUnique({
    where: { id },
    include: {
      project: {
        select: {
          id: true,
          projectName: true,
          createdBy: true,
        },
      },
      member: {
        select: {
          id: true,
          userId: true,
          email: true,
          role: true,
        },
      },
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });
}

export async function createTask(
  projectId: string,
  title: string,
  description: string | null | undefined,
  status: string = "0",
  deadline?: string | Date | null,
  createdBy?: string,
  priority: string = "medium",
  memberId?: string | null
) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      members: {
        select: { userId: true },
      },
    },
  });

  if (!project) {
    throw new NotFoundError(`Project dengan id '${projectId}' tidak ditemukan`);
  }

  if (createdBy) {
    const isCreator = project.createdBy === createdBy;
    const isMember = project.members.some((m) => m.userId === createdBy);
    if (!isCreator && !isMember) {
      throw new UnauthorizedError(
        "Akses ditolak. Anda bukan anggota dari project ini"
      );
    }
  }

  const parsedDeadline = deadline ? new Date(deadline) : null;

  return await prisma.taskList.create({
    data: {
      projectId,
      title,
      description: description ?? null,
      status,
      priority,
      deadline: parsedDeadline,
      createdBy: createdBy ?? null,
      memberId: memberId ?? null,
    },
  });
}

export async function updateTask(
  id: string,
  data: {
    title?: string;
    description?: string | null;
    status?: string;
    priority?: string;
    deadline?: string | Date | null;
    memberId?: string | null;
  }
) {
  const parsedDeadline =
    data.deadline === undefined
      ? undefined
      : data.deadline
      ? new Date(data.deadline)
      : null;

  return await prisma.taskList.update({
    where: { id },
    data: {
      ...(data.title !== undefined && { title: data.title }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.status !== undefined && { status: data.status }),
      ...(data.priority !== undefined && { priority: data.priority }),
      ...(parsedDeadline !== undefined && { deadline: parsedDeadline }),
      ...(data.memberId !== undefined && { memberId: data.memberId }),
    },
  });
}

export async function deleteTaskById(id: string) {
  return await prisma.taskList.delete({
    where: { id },
  });
}
