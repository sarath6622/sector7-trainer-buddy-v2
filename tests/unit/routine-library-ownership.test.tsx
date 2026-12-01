import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { RoutineLibraryView } from '@/components/routines/RoutineLibraryView';
import { ProgramEditorView } from '@/components/routines/ProgramEditorView';

// ADR-056 — trainers see who owns a routine, can duplicate anything they can
// see, and can only archive or edit their own (admins: everything).

const push = vi.fn();
const replace = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace, back: vi.fn() }),
}));
vi.mock('next-auth/react', () => ({
  useSession: () => ({ data: { user: { id: 'u-trainer' } } }),
}));
vi.mock('sonner', () => ({
  toast: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn() }),
}));

const summary = (id: string, name: string, extra: Record<string, unknown>) => ({
  id,
  name,
  notes: null,
  isArchived: false,
  updatedAt: '2026-11-28T00:00:00Z',
  routineCount: 1,
  exerciseCount: 1,
  routines: [{ id: `${id}-r`, name: 'Day A', exerciseCount: 1 }],
  ...extra,
});

function mockFetch(handler: (url: string, init?: RequestInit) => unknown) {
  global.fetch = vi.fn(async (url: string, init?: RequestInit) => {
    const body = handler(String(url), init);
    return { ok: true, status: 200, json: async () => ({ data: body }) } as Response;
  }) as unknown as typeof fetch;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('RoutineLibraryView ownership', () => {
  it('labels shared/private + owner, and offers Archive only where allowed', async () => {
    mockFetch(() => [
      summary('gym', 'Push / Pull / Legs', {
        isShared: true,
        canEdit: false,
        createdBy: { id: 'u-admin', name: 'Head Coach' },
      }),
      summary('mine', 'My Split', {
        isShared: false,
        canEdit: true,
        createdBy: { id: 'u-trainer', name: 'Ravi K' },
      }),
    ]);
    render(<RoutineLibraryView basePath="/trainer/routines" />);

    const gym = (await screen.findByText('Push / Pull / Legs')).closest(
      'div.rounded-2xl',
    ) as HTMLElement;
    const mine = screen.getByText('My Split').closest('div.rounded-2xl') as HTMLElement;
    expect(within(gym).getByText('Shared')).toBeTruthy();
    expect(within(gym).getByText(/By Head Coach/)).toBeTruthy();
    expect(within(gym).queryByRole('button', { name: /Archive/ })).toBeNull();
    expect(within(gym).getByRole('button', { name: /Duplicate/ })).toBeTruthy();
    expect(within(mine).getByText('Private')).toBeTruthy();
    expect(within(mine).getByText(/By you/)).toBeTruthy();
    expect(within(mine).getByRole('button', { name: /Archive/ })).toBeTruthy();
    // Trainer page never asks for other trainers' private routines.
    expect(vi.mocked(global.fetch).mock.calls[0]?.[0]).not.toContain('scope=all');
  });

  it('duplicate posts and opens the new copy', async () => {
    mockFetch((url, init) =>
      init?.method === 'POST'
        ? { id: 'dup-1' }
        : [summary('gym', 'PPL', { isShared: true, canEdit: false, createdBy: null })],
    );
    render(<RoutineLibraryView basePath="/trainer/routines" />);
    fireEvent.click(await screen.findByRole('button', { name: /Duplicate/ }));
    await waitFor(() => expect(push).toHaveBeenCalledWith('/trainer/routines/dup-1'));
    expect(vi.mocked(global.fetch)).toHaveBeenCalledWith('/api/routine-programs/gym/duplicate', {
      method: 'POST',
    });
  });

  it('admin page asks for every routine', async () => {
    mockFetch(() => []);
    render(<RoutineLibraryView basePath="/admin/routines" />);
    await waitFor(() => expect(vi.mocked(global.fetch).mock.calls[0]?.[0]).toContain('scope=all'));
  });
});

describe('ProgramEditorView read-only routine', () => {
  it("shows someone else's routine read-only with Duplicate instead of Save", async () => {
    mockFetch(() => ({
      id: 'gym',
      name: 'Push / Pull / Legs',
      notes: null,
      clientProfileId: null,
      sourceProgramId: null,
      isActive: true,
      isArchived: false,
      isShared: true,
      canEdit: false,
      createdBy: { id: 'u-admin', name: 'Head Coach' },
      updatedBy: null,
      updatedAt: '2026-11-28T00:00:00Z',
      routines: [{ id: 'r1', name: 'Push', notes: null, orderIndex: 0, exercises: [] }],
    }));
    render(<ProgramEditorView programId="gym" basePath="/trainer/routines" />);
    expect(
      await screen.findByText(/belongs to Head Coach\. Only they or an admin can change it/),
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Save program/ })).toBeNull();
    expect(screen.getByRole('button', { name: /Duplicate to my routines/ })).toBeTruthy();
  });
});
