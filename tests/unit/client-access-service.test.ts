import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/prisma', () => ({
  prisma: {
    ptPackage: { findMany: vi.fn() },
    sessionInstance: { findFirst: vi.fn() },
    progressEntry: { findFirst: vi.fn() },
  },
}));

import { prisma } from '@/lib/prisma';
import {
  assertTrainerCanEditClient,
  assertTrainerCanEditProgressEntry,
  getTrainerClientAccess,
} from '@/services/client-access.service';

const packages = vi.mocked(prisma.ptPackage.findMany);
const cover = vi.mocked(prisma.sessionInstance.findFirst);
const entry = vi.mocked(prisma.progressEntry.findFirst);

const PAST = new Date(Date.now() - 3 * 86_400_000);
const FUTURE = new Date(Date.now() + 20 * 86_400_000);
const input = {
  actor: { roles: ['TRAINER'], trainerProfileId: 'tp-1' },
  clientProfileId: 'cp-1',
  branchId: 'b-1',
};
const setPackages = (rows: { isActive: boolean; endDate: Date | null }[]) =>
  packages.mockResolvedValue(rows as never);

beforeEach(() => {
  vi.clearAllMocks();
  cover.mockResolvedValue(null);
});

describe('getTrainerClientAccess', () => {
  it('is read-only once the package has ended', async () => {
    setPackages([{ isActive: false, endDate: PAST }]);
    expect(await getTrainerClientAccess(input)).toEqual({
      readOnly: true,
      packageEndedAt: PAST.toISOString(),
    });
    expect(packages.mock.calls[0]![0]!.where).toEqual({
      branchId: 'b-1',
      clientProfileId: 'cp-1',
      trainerProfileId: 'tp-1',
    });
  });

  it('is read-only when the end date passed but isActive was not cleared yet', async () => {
    setPackages([{ isActive: true, endDate: PAST }]);
    expect((await getTrainerClientAccess(input)).readOnly).toBe(true);
  });

  it.each([
    [
      'renewed',
      [
        { isActive: true, endDate: FUTURE },
        { isActive: false, endDate: PAST },
      ],
    ],
    ['open-ended', [{ isActive: true, endDate: null }]],
    ['never had a package', []],
  ])('allows edits: %s', async (_name, rows) => {
    setPackages(rows);
    expect((await getTrainerClientAccess(input)).readOnly).toBe(false);
  });

  it('allows edits while covering a session for the client', async () => {
    setPackages([{ isActive: false, endDate: PAST }]);
    cover.mockResolvedValue({ id: 's-1' } as never);
    expect((await getTrainerClientAccess(input)).readOnly).toBe(false);
  });

  it('never restricts an admin who is also a trainer', async () => {
    setPackages([{ isActive: false, endDate: PAST }]);
    const actor = { roles: ['TRAINER', 'BRANCH_ADMIN'], trainerProfileId: 'tp-1' };
    expect((await getTrainerClientAccess({ ...input, actor })).readOnly).toBe(false);
  });
});

describe('edit guards', () => {
  it('rejects with PACKAGE_EXPIRED', async () => {
    setPackages([{ isActive: false, endDate: PAST }]);
    await expect(assertTrainerCanEditClient(input)).rejects.toMatchObject({
      code: 'PACKAGE_EXPIRED',
      statusCode: 403,
    });
  });

  it('resolves the client from a progress entry, scoped to the branch', async () => {
    setPackages([{ isActive: false, endDate: PAST }]);
    entry.mockResolvedValue({ clientProfileId: 'cp-1' } as never);
    const args = { actor: input.actor, progressId: 'pe-1', branchId: 'b-1' };
    await expect(assertTrainerCanEditProgressEntry(args)).rejects.toMatchObject({
      code: 'PACKAGE_EXPIRED',
    });
    expect(entry.mock.calls[0]![0]!.where).toEqual({ id: 'pe-1', client: { branchId: 'b-1' } });

    entry.mockResolvedValue(null);
    await expect(assertTrainerCanEditProgressEntry(args)).rejects.toMatchObject({
      statusCode: 404,
    });
  });
});
