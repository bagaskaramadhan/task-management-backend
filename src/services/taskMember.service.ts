import { prisma } from "../lib/prisma";

export async function getTaskMemberByUserId(id: string, userId: string) {
    return await prisma.projectMember.findFirst({
        where: { projectId: id, userId },
    })
}

export async function removeMemberByEmail(email: string) {
    return await prisma.projectMember.deleteMany({
        where: { email },
    })
}