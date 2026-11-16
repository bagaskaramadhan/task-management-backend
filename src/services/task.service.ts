import { prisma } from "../lib/prisma";
import { findUserByEmail } from "./user.service";

export async function getAllTasks(createdBy: string) {
  const result = await prisma.task.findMany({
  where: {
    OR: [
      { createdBy: createdBy },
      { members: {
        some: {
          userId: createdBy,
        },
      },
    },
  ],
},
  select: {
    id: true,
    title: true,
    description: true,
    status: true,
    deadline: true,
    createdBy: true,
    members: {
      select: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        }
      }
    }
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
      },
      members: {
        select: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            }
          }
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
  createdBy?: string,
  members?: Array<string> | null | undefined,
) {
  const parsedDeadline = deadline ? new Date(deadline) : null;

  let checkUser: any[] = [];
  if (members && members.length > 0) {
    for (const email of members) {
      if (!email || typeof email !== "string") {
        throw new Error("Email anggota tidak valid");
      } else {
        const user = await findUserByEmail(email);
        if (!user) {
          throw new Error(`User dengan email '${email}' tidak ditemukan`);
        }
        checkUser.push(user?.id);
      }
    }
  }

  const create = await prisma.task.create({
    data: {
      title,
      description,
      status,
      deadline: parsedDeadline,
      createdBy,
    },
  });

  checkUser.push(createdBy);

  await prisma.taskMember.createMany({
    data: checkUser?.map((id) => ({
      taskId: create.id,
      userId: id,
    })) || [],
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