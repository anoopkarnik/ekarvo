-- CreateEnum
CREATE TYPE "pulse_schema"."PulseDuty" AS ENUM ('FINANCE_CONTROLLER', 'OUTCOME_REVIEWER');

-- CreateEnum
CREATE TYPE "pulse_schema"."PulseOperatingPolicyScope" AS ENUM ('queue', 'archetype', 'account', 'enterprise');

-- CreateTable
CREATE TABLE "pulse_schema"."PulseAccountDutyGrant" (
    "id" TEXT NOT NULL,
    "grantId" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "duty" "pulse_schema"."PulseDuty" NOT NULL,
    "effectiveFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "effectiveUntil" TIMESTAMP(3),
    "grantedBy" TEXT NOT NULL,
    "revokedBy" TEXT,
    "revokedAt" TIMESTAMP(3),
    "reason" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PulseAccountDutyGrant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pulse_schema"."PulseOperatingPolicyVersion" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "accountId" TEXT,
    "scope" "pulse_schema"."PulseOperatingPolicyScope" NOT NULL,
    "scopeKey" TEXT NOT NULL,
    "policyKind" TEXT NOT NULL DEFAULT 'deadline',
    "effectiveAt" TIMESTAMP(3) NOT NULL,
    "actorId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "policy" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PulseOperatingPolicyVersion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PulseAccountDutyGrant_grantId_duty_effectiveFrom_idx" ON "pulse_schema"."PulseAccountDutyGrant"("grantId", "duty", "effectiveFrom");

-- CreateIndex
CREATE INDEX "PulseAccountDutyGrant_organizationId_accountId_duty_idx" ON "pulse_schema"."PulseAccountDutyGrant"("organizationId", "accountId", "duty");

-- CreateIndex
CREATE INDEX "PulseOperatingPolicyVersion_organizationId_accountId_policyKi_idx" ON "pulse_schema"."PulseOperatingPolicyVersion"("organizationId", "accountId", "policyKind", "effectiveAt");

-- CreateIndex
CREATE UNIQUE INDEX "PulseOperatingPolicyVersion_organizationId_scope_scopeKey_p_key" ON "pulse_schema"."PulseOperatingPolicyVersion"("organizationId", "scope", "scopeKey", "policyKind", "effectiveAt");

-- AddForeignKey
ALTER TABLE "pulse_schema"."PulseAccountDutyGrant" ADD CONSTRAINT "PulseAccountDutyGrant_grantId_fkey" FOREIGN KEY ("grantId") REFERENCES "pulse_schema"."PulseAccountGrant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pulse_schema"."PulseOperatingPolicyVersion" ADD CONSTRAINT "PulseOperatingPolicyVersion_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "pulse_schema"."BpoProfile"("organizationId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pulse_schema"."PulseOperatingPolicyVersion" ADD CONSTRAINT "PulseOperatingPolicyVersion_organizationId_accountId_fkey" FOREIGN KEY ("organizationId", "accountId") REFERENCES "pulse_schema"."ClientAccount"("organizationId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill explicit non-null, single-duty JSON grants without elevating NULL legacy grants.
INSERT INTO "pulse_schema"."PulseAccountDutyGrant" (
    "id",
    "grantId",
    "organizationId",
    "accountId",
    "duty",
    "effectiveFrom",
    "grantedBy",
    "reason"
)
SELECT
    md5(g."id" || ':' || d."duty"),
    g."id",
    g."organizationId",
    g."accountId",
    d."duty"::"pulse_schema"."PulseDuty",
    CURRENT_TIMESTAMP,
    'migration:pul66-duty-backfill',
    'Backfilled from explicit PulseAccountGrant.duties array'
FROM "pulse_schema"."PulseAccountGrant" g
CROSS JOIN LATERAL jsonb_array_elements_text(
    CASE
        WHEN g."duties" IS NOT NULL
         AND jsonb_typeof(g."duties") = 'array'
         AND jsonb_array_length(g."duties") = 1
        THEN g."duties"
        ELSE '[]'::jsonb
    END
) AS d("duty")
WHERE g."role" = 'COO_EXECUTIVE'
  AND d."duty" IN ('FINANCE_CONTROLLER', 'OUTCOME_REVIEWER');
