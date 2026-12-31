import { NextResponse } from 'next/server';
import { getServerSession, hasRole } from '@/lib/auth';
import { toErrorResponse } from '@/lib/errors';
import { updateProgressSchema } from '@/lib/validators';
import { assertTrainerCanEditProgressEntry } from '@/services/client-access.service';
import * as progressService from '@/services/progress.service';

/**
 * PUT /api/trainer/progress/[id] — Update a progress entry
 */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession();
    if (!session || !hasRole(session.user.roles, ['TRAINER', 'KICKBOXING_TRAINER'])) {
      return NextResponse.json({ error: 'Forbidden', code: 'FORBIDDEN' }, { status: 403 });
    }

    const { id: progressId } = await params;
    await assertTrainerCanEditProgressEntry({
      actor: session.user,
      progressId,
      branchId: session.user.branchId,
    });

    const body = await req.json();
    const input = updateProgressSchema.parse(body);

    const entry = await progressService.updateProgressEntry({
      progressId,
      actorId: session.user.id,
      branchId: session.user.branchId,
      ...input,
    });

    return NextResponse.json({ data: entry });
  } catch (error) {
    console.error('[PUT /api/trainer/progress/[id]] Error:', error);
    const { error: msg, code, status } = toErrorResponse(error);
    return NextResponse.json({ error: msg, code }, { status });
  }
}
