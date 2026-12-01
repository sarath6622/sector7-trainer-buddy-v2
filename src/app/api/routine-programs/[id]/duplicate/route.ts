import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { toErrorResponse } from '@/lib/errors';
import * as routineService from '@/services/routine.service';

/**
 * POST /api/routine-programs/[id]/duplicate — copy a library program the actor
 * can see into a new private one they own (ADR-056). How a trainer customises a
 * routine they can't edit. Trainers + admins.
 */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized', code: 'UNAUTHORIZED' }, { status: 401 });
    }
    const { id } = await params;
    const data = await routineService.duplicateLibraryProgram({
      programId: id,
      branchId: session.user.branchId,
      actor: routineService.toRoutineActor(session.user),
    });
    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    console.error('[POST /api/routine-programs/[id]/duplicate] Error:', error);
    const { error: msg, code, status } = toErrorResponse(error);
    return NextResponse.json({ error: msg, code }, { status });
  }
}
