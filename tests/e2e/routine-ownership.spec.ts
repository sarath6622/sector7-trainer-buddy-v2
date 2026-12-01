import { test, expect } from './support/fixtures';
import { testDb } from './support/db';
import { USERS } from './support/env';

// ADR-056 — routine ownership, in the browser: a trainer can read a gym routine
// but not change it, duplicates it into a private copy they can edit, and
// never sees another trainer's private routine.

async function makeProgram(opts: {
  branchId: string;
  ownerId: string;
  name: string;
  isShared: boolean;
}) {
  return testDb().routineProgram.create({
    data: {
      branchId: opts.branchId,
      name: opts.name,
      isShared: opts.isShared,
      createdByUserId: opts.ownerId,
      routines: {
        create: [
          {
            name: 'Day A',
            orderIndex: 0,
            exercises: {
              create: [
                {
                  exerciseId: 'ex-curl',
                  orderIndex: 0,
                  sets: { create: [{ setNumber: 1, targetRepsMin: 12, targetRepsMax: 12 }] },
                },
              ],
            },
          },
        ],
      },
    },
    select: { id: true, name: true },
  });
}

async function otherTrainer(pair: { branchId: string; trainer: { userId: string } }) {
  return testDb().user.findFirstOrThrow({
    where: {
      roles: { has: 'TRAINER' },
      branchId: pair.branchId,
      id: { not: pair.trainer.userId },
    },
  });
}

test.describe('routine ownership (ADR-056)', () => {
  test('trainer sees a gym routine read-only and duplicates it into an editable copy', async ({
    trainerPage: page,
    pair,
  }) => {
    const db = testDb();
    const admin = await db.user.findFirstOrThrow({ where: { email: USERS.admin } });
    const gym = await makeProgram({
      branchId: pair.branchId,
      ownerId: admin.id,
      name: `E2E Gym ${Date.now().toString(36)}`,
      isShared: true,
    });
    try {
      await page.goto(`/trainer/routines/${gym.id}`);
      await expect(page.getByText(/Only they or an admin can change it/)).toBeVisible();
      await expect(page.getByRole('button', { name: 'Save program' })).toHaveCount(0);

      await page.getByRole('button', { name: 'Duplicate to my routines' }).click();
      await expect(page).not.toHaveURL(new RegExp(gym.id));
      await expect(page.getByRole('button', { name: 'Save program' })).toBeVisible();
      await expect(
        page.getByRole('checkbox', { name: /Share with all trainers/ }),
      ).not.toBeChecked();

      const copy = await db.routineProgram.findFirstOrThrow({ where: { sourceProgramId: gym.id } });
      expect(copy).toMatchObject({
        name: `${gym.name} (copy)`,
        isShared: false,
        createdByUserId: pair.trainer.userId,
        clientProfileId: null,
      });
    } finally {
      await db.routineProgram.deleteMany({
        where: { OR: [{ id: gym.id }, { sourceProgramId: gym.id }] },
      });
    }
  });

  test("another trainer's private routine is hidden from the list and the page", async ({
    trainerPage: page,
    pair,
    libraryProgram,
  }) => {
    const db = testDb();
    const secret = await makeProgram({
      branchId: pair.branchId,
      ownerId: (await otherTrainer(pair)).id,
      name: `E2E Private ${Date.now().toString(36)}`,
      isShared: false,
    });
    try {
      await page.goto('/trainer/routines');
      // The trainer's own private program is listed (proves the list has loaded)...
      const mine = page.locator('div.rounded-2xl', { hasText: libraryProgram.name });
      await expect(mine).toBeVisible();
      await expect(mine.getByText('Private', { exact: true })).toBeVisible();
      await expect(mine.getByText(/By you/)).toBeVisible();
      await expect(mine.getByRole('button', { name: 'Archive' })).toBeVisible();
      // ...and the colleague's private one is not.
      await expect(page.getByText(secret.name)).toHaveCount(0);

      await page.goto(`/trainer/routines/${secret.id}`);
      await expect(page.getByText('Program not found')).toBeVisible();
    } finally {
      await db.routineProgram.delete({ where: { id: secret.id } });
    }
  });

  test('owner shares their routine from the editor', async ({
    trainerPage: page,
    libraryProgram,
  }) => {
    await page.goto(`/trainer/routines/${libraryProgram.id}`);
    const share = page.getByRole('checkbox', { name: /Share with all trainers/ });
    await expect(share).not.toBeChecked();
    await expect(page.getByText(/Only they or an admin can change it/)).toHaveCount(0);
    await share.check();
    await page.getByRole('button', { name: 'Save program' }).click();
    await expect(page.getByText('All changes saved')).toBeVisible();
    const saved = await testDb().routineProgram.findUniqueOrThrow({
      where: { id: libraryProgram.id },
    });
    expect(saved.isShared).toBe(true);
  });

  test("session picker offers own + shared routines, never a colleague's private one", async ({
    trainerPage: page,
    pair,
    sessionId,
    clientWithoutProgram: _,
    libraryProgram,
  }) => {
    const db = testDb();
    const admin = await db.user.findFirstOrThrow({ where: { email: USERS.admin } });
    const stamp = Date.now().toString(36);
    const gym = await makeProgram({
      branchId: pair.branchId,
      ownerId: admin.id,
      name: `E2E Gym ${stamp}`,
      isShared: true,
    });
    const secret = await makeProgram({
      branchId: pair.branchId,
      ownerId: (await otherTrainer(pair)).id,
      name: `E2E Private ${stamp}`,
      isShared: false,
    });
    try {
      await page.goto(`/trainer/session/${sessionId}`);
      await expect(page.getByRole('heading', { name: 'Choose a program' })).toBeVisible();
      await expect(
        page.getByRole('button', { name: new RegExp(`^${libraryProgram.name}`) }),
      ).toBeVisible();
      await expect(page.getByRole('button', { name: new RegExp(`^${gym.name}`) })).toBeVisible();
      await expect(page.getByText(secret.name)).toHaveCount(0);
    } finally {
      await db.routineProgram.deleteMany({ where: { id: { in: [gym.id, secret.id] } } });
    }
  });

  test("admin sees trainers' private routines and can edit a gym routine", async ({
    adminPage: page,
    pair,
  }) => {
    const db = testDb();
    const admin = await db.user.findFirstOrThrow({ where: { email: USERS.admin } });
    const stamp = Date.now().toString(36);
    const gym = await makeProgram({
      branchId: pair.branchId,
      ownerId: admin.id,
      name: `E2E Gym ${stamp}`,
      isShared: true,
    });
    const secret = await makeProgram({
      branchId: pair.branchId,
      ownerId: (await otherTrainer(pair)).id,
      name: `E2E Private ${stamp}`,
      isShared: false,
    });
    try {
      await page.goto('/admin/routines');
      const card = page.locator('div.rounded-2xl', { hasText: secret.name });
      await expect(card).toBeVisible();
      await expect(card.getByText('Private', { exact: true })).toBeVisible();
      await expect(card.getByRole('button', { name: 'Archive' })).toBeVisible();

      await page.goto(`/admin/routines/${gym.id}`);
      await expect(page.getByText(/Only they or an admin can change it/)).toHaveCount(0);
      await page.getByPlaceholder('e.g. Push / Pull / Legs').fill(`${gym.name} v2`);
      await page.getByRole('button', { name: 'Save program' }).click();
      await expect(page.getByText('All changes saved')).toBeVisible();
      const saved = await db.routineProgram.findUniqueOrThrow({ where: { id: gym.id } });
      expect(saved).toMatchObject({ name: `${gym.name} v2`, updatedByUserId: admin.id });
    } finally {
      await db.routineProgram.deleteMany({ where: { id: { in: [gym.id, secret.id] } } });
    }
  });

  test("client's plan shows who set it up and who last changed it", async ({
    adminPage: page,
    pair,
    clientWithoutProgram: _,
  }) => {
    const db = testDb();
    const admin = await db.user.findFirstOrThrow({ where: { email: USERS.admin } });
    const trainer = await db.user.findUniqueOrThrow({ where: { id: pair.trainer.userId } });
    const plan = await makeProgram({
      branchId: pair.branchId,
      ownerId: admin.id,
      name: `E2E Plan ${Date.now().toString(36)}`,
      isShared: false,
    });
    await db.routineProgram.update({
      where: { id: plan.id },
      data: { clientProfileId: pair.client.id, isActive: true, updatedByUserId: trainer.id },
    });

    // The admin client page is keyed by the client's USER id.
    await page.goto(`/admin/clients/${pair.client.userId}`);
    await expect(page.getByText(plan.name)).toBeVisible();
    await expect(
      page.getByText(
        `Set up by ${admin.firstName} ${admin.lastName}. Last changed by ${trainer.firstName} ${trainer.lastName}`,
      ),
    ).toBeVisible();
    // clientWithoutProgram removes copies created during the test.
  });
});
