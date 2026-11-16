import { prisma } from "../lib/prisma";

export async function getTaskMemberByUserId(id: string, userId: string) {
    return await prisma.taskMember.findFirst({
        where: { taskId: id, userId },
    })
}

export async function removeMemberByEmail(email: string) {
    return await prisma.taskMember.deleteMany({
        where: { email },
    })
}