-- AlterTable
ALTER TABLE "pulse_schema"."PulseAccountGrant" ADD COLUMN     "duties" JSONB;

-- AlterTable
ALTER TABLE "pulse_schema"."PulseInvitationGrant" ADD COLUMN     "duties" JSONB;

-- CreateTable
CREATE TABLE "pulse_schema"."PulseFinancialClose" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "fromDate" TEXT NOT NULL,
    "throughDate" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "controllerId" TEXT NOT NULL,
    "sourceRef" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "evidence" JSONB NOT NULL,
    "evidenceHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PulseFinancialClose_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pulse_schema"."PulseFinancialClaim" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "interventionId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "stage" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "detail" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PulseFinancialClaim_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PulseFinancialClose_organizationId_accountId_fromDate_throu_idx" ON "pulse_schema"."PulseFinancialClose"("organizationId", "accountId", "fromDate", "throughDate");

-- CreateIndex
CREATE UNIQUE INDEX "PulseFinancialClose_organizationId_accountId_fromDate_throu_key" ON "pulse_schema"."PulseFinancialClose"("organizationId", "accountId", "fromDate", "throughDate", "version");

-- CreateIndex
CREATE INDEX "PulseFinancialClaim_organizationId_accountId_interventionId_idx" ON "pulse_schema"."PulseFinancialClaim"("organizationId", "accountId", "interventionId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "PulseFinancialClaim_organizationId_accountId_interventionId_key" ON "pulse_schema"."PulseFinancialClaim"("organizationId", "accountId", "interventionId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "PulseIntervention_organizationId_accountId_id_key" ON "pulse_schema"."PulseIntervention"("organizationId", "accountId", "id");

-- AddForeignKey
ALTER TABLE "pulse_schema"."PulseFinancialClose" ADD CONSTRAINT "PulseFinancialClose_organizationId_accountId_fkey" FOREIGN KEY ("organizationId", "accountId") REFERENCES "pulse_schema"."ClientAccount"("organizationId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pulse_schema"."PulseFinancialClaim" ADD CONSTRAINT "PulseFinancialClaim_organizationId_accountId_fkey" FOREIGN KEY ("organizationId", "accountId") REFERENCES "pulse_schema"."ClientAccount"("organizationId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pulse_schema"."PulseFinancialClaim" ADD CONSTRAINT "PulseFinancialClaim_organizationId_accountId_interventionI_fkey" FOREIGN KEY ("organizationId", "accountId", "interventionId") REFERENCES "pulse_schema"."PulseIntervention"("organizationId", "accountId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
