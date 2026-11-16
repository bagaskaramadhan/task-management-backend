import { prisma } from "../lib/prisma";
import { compareOldAndNewMember, findUserByEmail } from "./user.service";

interface TaskMemberRaw {
  id: string;
  userId: string | null;
  name: string | null;
  email: string;
  role: string;
}

interface TaskWithMembersRaw {
  id: string;
  title: string;
  description: string | null;
  status: string;
  deadline: Date | null;
  createdBy: string;
  members: TaskMemberRaw[];
}

export async function getAllTasks(createdBy: string) {
  const result = await prisma.$queryRaw<TaskWithMembersRaw[]>`
    SELECT
      t.id,
      t.title,
      t.description,
      t.status,
      t.deadline,
      t.created_by AS "createdBy",
      COALESCE(
        json_agg(
          json_build_object(
            'id', tm.id,
            'userId', tm.user_id,
            'name', u.name,
            'email', COALESCE(u.email, tm.email),
            'role', tm.role
          )
        ) FILTER (WHERE tm.id IS NOT NULL),
        '[]'::json
      ) AS members
    FROM task_management.tasks t
    LEFT JOIN task_management.task_members tm ON tm.task_id = t.id
    LEFT JOIN task_management.users u ON u.id = tm.user_id
    WHERE
      t.created_by = ${createdBy}
      OR EXISTS (
        SELECT 1
        FROM task_management.task_members tm2
        WHERE tm2.task_id = t.id
          AND tm2.user_id = ${createdBy}
      )
    GROUP BY t.id
    ORDER BY t.deadline ASC
  `;
  return result;
}

export async function getTaskById(id: string) {
  const result = await prisma.$queryRaw`
  SELECT
    t.id,
    t.title,
    t.description,
    t.status,
    t.deadline,
    t.created_by AS "createdBy",
    CASE
      WHEN creator.id IS NOT NULL THEN json_build_object(
        'name', creator.name,
        'email', creator.email
      )
      ELSE NULL
    END AS "user",
    COALESCE(
      json_agg(
        json_build_object(
          'id', tm.id,
          'userId', tm.user_id,
          'name', u.name,
          'email', COALESCE(u.email, tm.email),
          'role', tm.role
        )
      ) FILTER (WHERE tm.id IS NOT NULL),
      '[]'::json
    ) AS members
  FROM task_management.tasks t
  LEFT JOIN task_management.users creator ON creator.id = t.created_by
  LEFT JOIN task_management.task_members tm ON tm.task_id = t.id
  LEFT JOIN task_management.users u ON u.id = tm.user_id
  WHERE t.id = ${id}::uuid
  GROUP BY t.id, creator.id, creator.name, creator.email;
`;
  return result[0];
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
        if (user) {
          checkUser.push({ userId: user.id, email });
        } else {
          checkUser.push({ userId: null, email });
        }
      }
    }
  }

  checkUser.push({ userId: createdBy, email: null });

  const result = await prisma.$transaction(async (trx) => {
    const create = await prisma.task.create({
      data: {
        title,
        description,
        status,
        deadline: parsedDeadline,
        createdBy,
      },
    });
    if (members !== undefined) {
      if (checkUser.length > 0) {
        await trx.taskMember.createMany({
          data: checkUser.map((item) => ({
            taskId: create.id,
            userId: item.userId,
            email: item.email
          })),
        });
      }
    }
  });
  return result;
}

export async function updateTask(
  id: string,
  title: string,
  description: string | null | undefined,
  status: string,
  deadline?: string | Date | null,
  members?: Array<string> | null | undefined
) {
  const parsedDeadline = deadline ? new Date(deadline) : null;

  const getOldMembers = await getTaskById(id);
  let oldMember:string[] = [];
  for (const memberEmail of getOldMembers?.members){
    oldMember.push({userId: memberEmail.userId, email: memberEmail.email})
  }

  let checkUser: string[] = [];
  if (members && members.length > 0) {
    for (const email of members) {
      if (!email || typeof email !== "string") {
        throw new Error("Email anggota tidak valid");
      } else {
        const user = await findUserByEmail(email);
        if (user) {
          checkUser.push({ userId: user.id, email });
        } else {
          checkUser.push({ userId: null, email });
        }
      }
    }
  }

  const newMember = await compareOldAndNewMember(oldMember, checkUser)

  const result = await prisma.$transaction(async (trx) => {
    await trx.task.update({
      where: { id },
      data: {
        title,
        description,
        status,
        deadline: parsedDeadline,
      },
    });

    if (members !== undefined) {
      if (newMember.length > 0) {
        await trx.taskMember.createMany({
          data: newMember.map((item) => ({
            taskId: id,
            userId: item?.userId,
            email: item.email
          })),
        });
      }
    }
  });

  return result;
}

export async function deleteTaskById(id: string) {
  return await prisma.task.delete({
    where: { id },
  });
}