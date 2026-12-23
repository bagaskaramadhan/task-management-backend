-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "task_management";

-- CreateTable
CREATE TABLE "task_management"."users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(100) NOT NULL,
    "email" VARCHAR(150) NOT NULL,
    "password" VARCHAR(255),
    "google_id" VARCHAR(255),
    "provider" VARCHAR(50) NOT NULL DEFAULT 'local',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "task_management"."refresh_tokens" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "token" TEXT NOT NULL,
    "user_id" UUID NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "task_management"."project" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "project_name" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "status" VARCHAR(10) DEFAULT 'pending',
    "deadline" DATE,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "created_by" UUID,

    CONSTRAINT "project_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "task_management"."project_member" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "project_id" UUID NOT NULL,
    "user_id" UUID,
    "email" TEXT,
    "role" VARCHAR(50) DEFAULT 'member',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "project_member_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "task_management"."task_list" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "project_id" UUID NOT NULL,
    "member_id" UUID,
    "title" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "status" VARCHAR(20) DEFAULT 'pending',
    "deadline" DATE,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "task_list_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "task_management"."users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_google_id_key" ON "task_management"."users"("google_id");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_key" ON "task_management"."refresh_tokens"("token");

-- CreateIndex
CREATE INDEX "idx_refresh_tokens_user_id" ON "task_management"."refresh_tokens"("user_id");

-- CreateIndex
CREATE INDEX "idx_project_status" ON "task_management"."project"("status");

-- CreateIndex
CREATE INDEX "idx_project_created_by" ON "task_management"."project"("created_by");

-- CreateIndex
CREATE UNIQUE INDEX "idx_project_member_project_user_unique" ON "task_management"."project_member"("project_id", "user_id");

-- CreateIndex
CREATE INDEX "idx_task_list_project_id" ON "task_management"."task_list"("project_id");

-- CreateIndex
CREATE INDEX "idx_task_list_member_id" ON "task_management"."task_list"("member_id");

-- CreateIndex
CREATE INDEX "idx_task_list_status" ON "task_management"."task_list"("status");

-- AddForeignKey
ALTER TABLE "task_management"."refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "task_management"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_management"."project" ADD CONSTRAINT "project_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "task_management"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_management"."project_member" ADD CONSTRAINT "project_member_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "task_management"."project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_management"."task_list" ADD CONSTRAINT "task_list_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "task_management"."project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_management"."task_list" ADD CONSTRAINT "task_list_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "task_management"."project_member"("id") ON DELETE SET NULL ON UPDATE CASCADE;
