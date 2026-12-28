-- AlterTable
ALTER TABLE "task_management"."task_list" ADD COLUMN     "created_by" UUID,
ADD COLUMN     "priority" VARCHAR(20) DEFAULT 'medium',
ALTER COLUMN "status" SET DEFAULT '0';

-- CreateIndex
CREATE INDEX "idx_task_list_created_by" ON "task_management"."task_list"("created_by");

-- CreateIndex
CREATE INDEX "idx_task_list_priority" ON "task_management"."task_list"("priority");

-- AddForeignKey
ALTER TABLE "task_management"."task_list" ADD CONSTRAINT "task_list_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "task_management"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
