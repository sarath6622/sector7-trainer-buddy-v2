import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { ClientProgramCard } from '@/components/routines/ClientProgramCard';

const PROGRAM = {
  id: 'p-1',
  name: 'Push Pull Legs',
  notes: null,
  routines: [],
  nextRoutineId: null,
};

function renderCard(program: unknown, readOnly: boolean) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify({ data: program }), { status: 200 })),
  );
  render(
    <ClientProgramCard
      clientProfileId="cp-1"
      editBasePath="/trainer/routines"
      readOnly={readOnly}
    />,
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('ClientProgramCard readOnly', () => {
  it('shows the program without edit controls', async () => {
    renderCard(PROGRAM, true);
    await screen.findByText('Push Pull Legs');
    expect(screen.queryByText('Edit')).toBeNull();
    expect(screen.queryByText('Change')).toBeNull();
    expect(screen.queryByLabelText('Remove program')).toBeNull();
  });

  it('hides Assign when there is no program', async () => {
    renderCard(null, true);
    await screen.findByText('No program assigned.');
    expect(screen.queryByText('Assign')).toBeNull();
  });

  it('keeps the controls otherwise', async () => {
    renderCard(PROGRAM, false);
    await screen.findByText('Push Pull Legs');
    expect(screen.getByText('Change')).toBeTruthy();
  });
});
