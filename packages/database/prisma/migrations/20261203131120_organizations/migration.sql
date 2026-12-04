/*
  Warnings:

  - A unique constraint covering the columns `[organizationId,accountId,workerId]` on the table `PulseAccountGrant` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "pulse_schema"."PulsePlanStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- CreateEnum
CREATE TYPE "pulse_schema"."PulsePlanReviewStatus" AS ENUM ('ENDORSED', 'CHALLENGED');

-- CreateEnum
CREATE TYPE "pulse_schema"."PulseLaunchStatus" AS ENUM ('DRAFT', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "pulse_schema"."PulseLaunchRecurrence" AS ENUM ('WEEKLY', 'ONE_OFF');

-- CreateEnum
CREATE TYPE "pulse_schema"."PulseLaunchStaffing" AS ENUM ('EXISTING', 'OVERTIME', 'HIRE', 'TRANSFER');

-- AlterEnum
ALTER TYPE "pulse_schema"."PulseRole" ADD VALUE 'OPERATOR';

-- DropIndex
DROP INDEX "pulse_schema"."PulseScenario_organizationId_accountId_idx";

-- AlterTable
ALTER TABLE "pulse_schema"."BpoProfile" ADD COLUMN     "demoDataVersion" TEXT,
ADD COLUMN     "demoPreset" TEXT,
ADD COLUMN     "demoRun" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "demoScene" TEXT;

-- AlterTable
ALTER TABLE "pulse_schema"."ClientAccount" ADD COLUMN     "demoTier" TEXT;

-- AlterTable
ALTER TABLE "pulse_schema"."PulseAccountGrant" ADD COLUMN     "workerId" TEXT;

-- AlterTable
ALTER TABLE "pulse_schema"."PulseInvitationGrant" ADD COLUMN     "workerId" TEXT;

-- AlterTable
ALTER TABLE "pulse_schema"."PulseScenario" ADD COLUMN     "demoRun" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "pulse_schema"."PulseWorkType" ADD COLUMN     "archetype" TEXT;

-- CreateTable
CREATE TABLE "pulse_schema"."PulseFrontlineEntry" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "demoRun" INTEGER NOT NULL DEFAULT 0,
    "kind" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "operatingDate" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "workerId" TEXT,
    "workTypeId" TEXT,
    "sourceId" TEXT,
    "subject" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "dueAt" TIMESTAMP(3),
    "details" JSONB NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PulseFrontlineEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pulse_schema"."PulseCapacityPlan" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "queueId" TEXT NOT NULL,
    "runId" INTEGER NOT NULL DEFAULT 0,
    "week" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "status" "pulse_schema"."PulsePlanStatus" NOT NULL DEFAULT 'DRAFT',
    "arrivals" DOUBLE PRECISION NOT NULL,
    "openingBacklog" DOUBLE PRECISION NOT NULL,
    "rework" DOUBLE PRECISION NOT NULL,
    "unitsPerHour" DOUBLE PRECISION NOT NULL,
    "grossHours" DOUBLE PRECISION NOT NULL,
    "leaveHours" DOUBLE PRECISION NOT NULL,
    "supportHours" DOUBLE PRECISION NOT NULL,
    "launchUnitsAtSave" DOUBLE PRECISION NOT NULL,
    "source" TEXT NOT NULL,
    "createdBy" TEXT NOT NULL,
    "publishedBy" TEXT,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PulseCapacityPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pulse_schema"."PulseCapacityReview" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "queueId" TEXT NOT NULL,
    "runId" INTEGER NOT NULL DEFAULT 0,
    "planId" TEXT NOT NULL,
    "reviewedBy" TEXT NOT NULL,
    "status" "pulse_schema"."PulsePlanReviewStatus" NOT NULL,
    "evidence" TEXT NOT NULL,
    "proposedArrivals" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PulseCapacityReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pulse_schema"."PulseLaunch" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "queueId" TEXT NOT NULL,
    "runId" INTEGER NOT NULL DEFAULT 0,
    "reference" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "startDate" TEXT NOT NULL,
    "endDate" TEXT,
    "recurrence" "pulse_schema"."PulseLaunchRecurrence" NOT NULL,
    "units" DOUBLE PRECISION NOT NULL,
    "staffing" "pulse_schema"."PulseLaunchStaffing" NOT NULL,
    "staffingFte" DOUBLE PRECISION NOT NULL,
    "status" "pulse_schema"."PulseLaunchStatus" NOT NULL DEFAULT 'DRAFT',
    "revision" INTEGER NOT NULL DEFAULT 1,
    "createdBy" TEXT NOT NULL,
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PulseLaunch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pulse_schema"."PulsePricingStudy" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "runId" INTEGER NOT NULL DEFAULT 0,
    "requestId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "from" TEXT NOT NULL,
    "through" TEXT NOT NULL,
    "basis" TEXT NOT NULL,
    "basisRevenue" DOUBLE PRECISION NOT NULL,
    "basisCost" DOUBLE PRECISION NOT NULL,
    "discountPct" DOUBLE PRECISION NOT NULL,
    "marginFloor" DOUBLE PRECISION NOT NULL,
    "downsideCost" DOUBLE PRECISION NOT NULL,
    "savings" DOUBLE PRECISION NOT NULL,
    "gainsharePct" DOUBLE PRECISION NOT NULL,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PulsePricingStudy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pulse_schema"."PulseQueueTeam" (
    "organizationId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "workTypeId" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,

    CONSTRAINT "PulseQueueTeam_pkey" PRIMARY KEY ("organizationId","accountId","workTypeId","teamId")
);

-- CreateTable
CREATE TABLE "pulse_schema"."PulseAutomationStudy" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "demoRun" INTEGER NOT NULL DEFAULT 0,
    "authorId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "queueId" TEXT NOT NULL,
    "taskStep" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PROPOSED',
    "version" INTEGER NOT NULL DEFAULT 1,
    "assumptions" JSONB NOT NULL,
    "result" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PulseAutomationStudy_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PulseFrontlineEntry_organizationId_accountId_demoRun_operat_idx" ON "pulse_schema"."PulseFrontlineEntry"("organizationId", "accountId", "demoRun", "operatingDate");

-- CreateIndex
CREATE INDEX "PulseFrontlineEntry_organizationId_accountId_demoRun_worker_idx" ON "pulse_schema"."PulseFrontlineEntry"("organizationId", "accountId", "demoRun", "workerId", "kind", "status");

-- CreateIndex
CREATE INDEX "PulseFrontlineEntry_organizationId_accountId_demoRun_source_idx" ON "pulse_schema"."PulseFrontlineEntry"("organizationId", "accountId", "demoRun", "sourceId");

-- CreateIndex
CREATE INDEX "PulseCapacityPlan_organizationId_accountId_runId_week_statu_idx" ON "pulse_schema"."PulseCapacityPlan"("organizationId", "accountId", "runId", "week", "status");

-- CreateIndex
CREATE UNIQUE INDEX "PulseCapacityPlan_organizationId_accountId_queueId_runId_we_key" ON "pulse_schema"."PulseCapacityPlan"("organizationId", "accountId", "queueId", "runId", "week", "version");

-- CreateIndex
CREATE UNIQUE INDEX "PulseCapacityPlan_organizationId_accountId_queueId_runId_id_key" ON "pulse_schema"."PulseCapacityPlan"("organizationId", "accountId", "queueId", "runId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "PulseCapacityReview_planId_reviewedBy_key" ON "pulse_schema"."PulseCapacityReview"("planId", "reviewedBy");

-- CreateIndex
CREATE INDEX "PulseLaunch_organizationId_accountId_runId_status_startDate_idx" ON "pulse_schema"."PulseLaunch"("organizationId", "accountId", "runId", "status", "startDate");

-- CreateIndex
CREATE UNIQUE INDEX "PulseLaunch_organizationId_accountId_runId_reference_queueI_key" ON "pulse_schema"."PulseLaunch"("organizationId", "accountId", "runId", "reference", "queueId");

-- CreateIndex
CREATE INDEX "PulsePricingStudy_organizationId_accountId_runId_createdAt_idx" ON "pulse_schema"."PulsePricingStudy"("organizationId", "accountId", "runId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "PulsePricingStudy_organizationId_accountId_runId_requestId_key" ON "pulse_schema"."PulsePricingStudy"("organizationId", "accountId", "runId", "requestId");

-- CreateIndex
CREATE INDEX "PulseQueueTeam_organizationId_accountId_teamId_idx" ON "pulse_schema"."PulseQueueTeam"("organizationId", "accountId", "teamId");

-- CreateIndex
CREATE INDEX "PulseAutomationStudy_organizationId_accountId_demoRun_idx" ON "pulse_schema"."PulseAutomationStudy"("organizationId", "accountId", "demoRun");

-- CreateIndex
CREATE UNIQUE INDEX "PulseAccountGrant_organizationId_accountId_workerId_key" ON "pulse_schema"."PulseAccountGrant"("organizationId", "accountId", "workerId");

-- CreateIndex
CREATE INDEX "PulseScenario_organizationId_accountId_demoRun_idx" ON "pulse_schema"."PulseScenario"("organizationId", "accountId", "demoRun");

-- AddForeignKey
ALTER TABLE "pulse_schema"."PulseFrontlineEntry" ADD CONSTRAINT "PulseFrontlineEntry_organizationId_accountId_fkey" FOREIGN KEY ("organizationId", "accountId") REFERENCES "pulse_schema"."ClientAccount"("organizationId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pulse_schema"."PulseCapacityPlan" ADD CONSTRAINT "PulseCapacityPlan_organizationId_accountId_fkey" FOREIGN KEY ("organizationId", "accountId") REFERENCES "pulse_schema"."ClientAccount"("organizationId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pulse_schema"."PulseCapacityPlan" ADD CONSTRAINT "PulseCapacityPlan_organizationId_accountId_queueId_fkey" FOREIGN KEY ("organizationId", "accountId", "queueId") REFERENCES "pulse_schema"."PulseWorkType"("organizationId", "accountId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pulse_schema"."PulseCapacityReview" ADD CONSTRAINT "PulseCapacityReview_organizationId_accountId_fkey" FOREIGN KEY ("organizationId", "accountId") REFERENCES "pulse_schema"."ClientAccount"("organizationId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pulse_schema"."PulseCapacityReview" ADD CONSTRAINT "PulseCapacityReview_organizationId_accountId_queueId_fkey" FOREIGN KEY ("organizationId", "accountId", "queueId") REFERENCES "pulse_schema"."PulseWorkType"("organizationId", "accountId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pulse_schema"."PulseCapacityReview" ADD CONSTRAINT "PulseCapacityReview_organizationId_accountId_queueId_runId_fkey" FOREIGN KEY ("organizationId", "accountId", "queueId", "runId", "planId") REFERENCES "pulse_schema"."PulseCapacityPlan"("organizationId", "accountId", "queueId", "runId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pulse_schema"."PulseLaunch" ADD CONSTRAINT "PulseLaunch_organizationId_accountId_fkey" FOREIGN KEY ("organizationId", "accountId") REFERENCES "pulse_schema"."ClientAccount"("organizationId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pulse_schema"."PulseLaunch" ADD CONSTRAINT "PulseLaunch_organizationId_accountId_queueId_fkey" FOREIGN KEY ("organizationId", "accountId", "queueId") REFERENCES "pulse_schema"."PulseWorkType"("organizationId", "accountId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pulse_schema"."PulsePricingStudy" ADD CONSTRAINT "PulsePricingStudy_organizationId_accountId_fkey" FOREIGN KEY ("organizationId", "accountId") REFERENCES "pulse_schema"."ClientAccount"("organizationId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pulse_schema"."PulseAccountGrant" ADD CONSTRAINT "PulseAccountGrant_organizationId_accountId_workerId_fkey" FOREIGN KEY ("organizationId", "accountId", "workerId") REFERENCES "pulse_schema"."PulseWorker"("organizationId", "accountId", "id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pulse_schema"."PulseInvitationGrant" ADD CONSTRAINT "PulseInvitationGrant_organizationId_accountId_workerId_fkey" FOREIGN KEY ("organizationId", "accountId", "workerId") REFERENCES "pulse_schema"."PulseWorker"("organizationId", "accountId", "id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pulse_schema"."PulseQueueTeam" ADD CONSTRAINT "PulseQueueTeam_organizationId_accountId_fkey" FOREIGN KEY ("organizationId", "accountId") REFERENCES "pulse_schema"."ClientAccount"("organizationId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pulse_schema"."PulseQueueTeam" ADD CONSTRAINT "PulseQueueTeam_organizationId_accountId_workTypeId_fkey" FOREIGN KEY ("organizationId", "accountId", "workTypeId") REFERENCES "pulse_schema"."PulseWorkType"("organizationId", "accountId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pulse_schema"."PulseQueueTeam" ADD CONSTRAINT "PulseQueueTeam_organizationId_accountId_teamId_fkey" FOREIGN KEY ("organizationId", "accountId", "teamId") REFERENCES "pulse_schema"."PulseTeam"("organizationId", "accountId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pulse_schema"."PulseAutomationStudy" ADD CONSTRAINT "PulseAutomationStudy_organizationId_accountId_fkey" FOREIGN KEY ("organizationId", "accountId") REFERENCES "pulse_schema"."ClientAccount"("organizationId", "id") ON DELETE CASCADE ON UPDATE CASCADE;
