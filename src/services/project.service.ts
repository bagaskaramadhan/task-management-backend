import { prisma } from "../lib/prisma";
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

export async function getAllProjects(createdBy: string, emailMember: string) {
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

export async function createProject(
  projectName: string,
  description: string | null | undefined,
  createdBy?: string,
) {
  const result = await prisma.$transaction(async (trx) => {
    await trx.project.create({
      data: {
        projectName,
        description,
        createdBy,
      },
    });
});
  return result;
}