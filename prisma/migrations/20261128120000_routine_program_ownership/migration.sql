-- ADR-056: routine library ownership. Additive only.
ALTER TABLE "routine_programs" ADD COLUMN "isShared" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "routine_programs" ADD COLUMN "updatedByUserId" TEXT;

-- Library programs created by an admin become shared gym routines (e.g. the
-- seeded Push / Pull / Legs). Trainer-created ones stay private to the trainer.
UPDATE "routine_programs" p
SET "isShared" = true
FROM "users" u
WHERE u."id" = p."createdByUserId"
  AND p."clientProfileId" IS NULL
  AND u."roles" && ARRAY['BRANCH_ADMIN', 'SUPER_ADMIN']::"UserRole"[];
