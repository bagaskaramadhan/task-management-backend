import { prisma } from "../lib/prisma";
import { createTaskList } from "./taskList.service";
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

export async function getAllTasks(createdBy: string, emailMember: string) {
  const result = await prisma.$queryRaw<TaskWithMembersRaw[]>`
    SELECT
      p.id,
      p.project_name AS "projectName",
      p.description,
      p.status,
      p.deadline,
      p.created_by AS "createdBy",
      COALESCE(
        json_agg(
          json_build_object(
            'id', pm.id,
            'userId', pm.user_id,
            'name', u.name,
            'email', COALESCE(u.email, pm.email),
            'role', pm.role
          )
        ) FILTER (WHERE pm.id IS NOT NULL),
        '[]'::json
      ) AS members
    FROM task_management.project p
    LEFT JOIN task_management.project_member pm ON pm.project_id  = p.id
    LEFT JOIN task_management.users u ON u.id = pm.user_id
    WHERE
      p.created_by = ${createdBy}
      OR EXISTS (
        SELECT 1
        FROM task_management.project_member pm2
        WHERE pm2.project_id = p.id
          AND pm2.user_id = ${createdBy}
          OR pm2.email = ${emailMember}
      )
    GROUP BY p.id
    ORDER BY p.deadline asc
  `;
  return result;
}

export async function getTaskById(id: string) {
  const result = await prisma.$queryRaw`
  SELECT
    p.id,
    p.project_name AS "projectName",
    p.description,
    p.status,
    p.deadline,
    p.created_by AS "createdBy",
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
          'id', pm.id,
          'userId', pm.user_id,
          'name', u.name,
          'email', COALESCE(u.email, pm.email),
          'role', pm.role
        )
      ) FILTER (WHERE pm.id IS NOT NULL),
      '[]'::json
    ) AS members
  FROM task_management.project p
  LEFT JOIN task_management.users creator ON creator.id = p.created_by
  LEFT JOIN task_management.project_member pm ON pm.project_id = p.id
  LEFT JOIN task_management.users u ON u.id = pm.user_id
  WHERE p.id = ${id}::uuid
  GROUP BY p.id, creator.id, creator.name, creator.email;
`;
  return (result as any[])[0];
}

export async function createTask(
  title: string,
  description: string | null | undefined,
  status: string = "01",
  deadline?: string | Date | null,
  createdBy?: string,
  members?: Array<string> | null | undefined,
  taskList?: Array<string> | null | undefined,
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
    const create = await trx.project.create({
      data: {
        projectName: title,
        description,
        status,
        deadline: parsedDeadline,
        createdBy,
      },
    });

    if (taskList && taskList.length > 0) {
      await createTaskList(create.id, taskList);
    }

    console.log(taskList);
    // if (members !== undefined) {
    //   if (checkUser.length > 0) {
    //     await trx.projectMember.createMany({
    //       data: checkUser.map((item) => ({
    //         projectId: create.id,
    //         userId: item.userId,
    //         email: item.email
    //       })),
    //     });
    //     await createTaskList(create.id, )
    //   }
    // } else {
    //   await trx.projectMember.create({
    //     data: {
    //       projectId: create.id,
    //       userId: createdBy,
    //     },
    //   })
    // }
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
  let oldMember: any[] = [];
  for (const memberEmail of getOldMembers?.members || []) {
    oldMember.push({ userId: memberEmail.userId, email: memberEmail.email });
  }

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

  const newMember = await compareOldAndNewMember(oldMember, checkUser);

  const result = await prisma.$transaction(async (trx) => {
    await trx.project.update({
      where: { id },
      data: {
        projectName: title,
        description,
        status,
        deadline: parsedDeadline,
      },
    });

    if (members !== undefined) {
      if (newMember.length > 0) {
        await trx.projectMember.createMany({
          data: newMember.map((item: any) => ({
            projectId: id,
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
  return await prisma.project.delete({
    where: { id },
  });
}