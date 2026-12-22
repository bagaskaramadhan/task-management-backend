import { prisma } from "../lib/prisma";
import { compareOldAndNewMember, findUserByEmail } from "./user.service";


export async function createTaskList(projectId: string, members?: Array<string> | null | undefined) {
    console.log(projectId)
    console.log(members)
    return;
}