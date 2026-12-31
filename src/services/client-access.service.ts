import { prisma } from '@/lib/prisma';
import { isPackageExpired } from '@/lib/package-expiry';
import { AppError } from '@/lib/errors';
import { hasRole } from '@/lib/auth';

/**
 * ADR-057: once a trainer's PT package with a client ends, the trainer may still
 * look at everything but may not change anything until it is renewed.
 */
export interface TrainerClientAccess {
  readOnly: boolean;
  /** When the most recent package ended. Only set when `readOnly`. */
  packageEndedAt: string | null;
}

export interface AccessActor {
  roles: string[];
  trainerProfileId?: string | null;
}

interface AccessInput {
  actor: AccessActor;
  clientProfileId: string;
  branchId: string;
}

const FULL_ACCESS: TrainerClientAccess = { readOnly: false, packageEndedAt: null };

/**
 * Read-only applies only to a trainer whose own package with the client has
 * ended. Admins (a head coach included), trainers covering a session for this
 * client, and staff who never held a package (e.g. kickboxing) are unaffected.
 */
export async function getTrainerClientAccess({
  actor,
  clientProfileId,
  branchId,
}: AccessInput): Promise<TrainerClientAccess> {
  if (hasRole(actor.roles, ['SUPER_ADMIN', 'BRANCH_ADMIN'])) return FULL_ACCESS;
  const { trainerProfileId } = actor;
  if (!trainerProfileId) return FULL_ACCESS;

  const packages = await prisma.ptPackage.findMany({
    where: { branchId, clientProfileId, trainerProfileId },
    select: { isActive: true, endDate: true },
    orderBy: { endDate: 'desc' },
  });
  if (packages.length === 0) return FULL_ACCESS;

  // `isActive` is only cleared lazily, so the end date is checked as well.
  const now = new Date();
  if (packages.some((p) => p.isActive && !isPackageExpired(p.endDate, now))) return FULL_ACCESS;

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const cover = await prisma.sessionInstance.findFirst({
    where: {
      branchId,
      clientProfileId,
      trainerProfileId,
      status: { in: ['SCHEDULED', 'IN_PROGRESS'] },
      scheduledDate: { gte: today },
      trainerReassignment: { isNot: null },
    },
    select: { id: true },
  });
  if (cover) return FULL_ACCESS;

  const endedAt = packages.find((p) => p.endDate)?.endDate ?? null;
  return { readOnly: true, packageEndedAt: endedAt?.toISOString() ?? null };
}

export async function assertTrainerCanEditClient(input: AccessInput): Promise<void> {
  const { readOnly } = await getTrainerClientAccess(input);
  if (readOnly) {
    throw new AppError(
      'PACKAGE_EXPIRED',
      "This client's PT package has expired. You can view their data, but changes need a renewed package.",
      403,
    );
  }
}

/** Same guard for routes that only know the progress entry. */
export async function assertTrainerCanEditProgressEntry(input: {
  actor: AccessActor;
  progressId: string;
  branchId: string;
}): Promise<void> {
  const entry = await prisma.progressEntry.findFirst({
    where: { id: input.progressId, client: { branchId: input.branchId } },
    select: { clientProfileId: true },
  });
  if (!entry) throw new AppError('PROGRESS_NOT_FOUND', 'Progress entry not found', 404);
  await assertTrainerCanEditClient({
    actor: input.actor,
    clientProfileId: entry.clientProfileId,
    branchId: input.branchId,
  });
}
