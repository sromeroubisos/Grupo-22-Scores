import { NextRequest } from 'next/server';
import { z } from 'zod';

import { getAwardCategory } from '@/lib/awards/config';
import { castVote, castWriteInVote } from '@/lib/server/awards';
import {
    awardsErrorResponse,
    json,
    jsonError,
    requireVerifiedParticipant,
    resolveEdition,
    UUID,
} from '@/lib/server/awardsHttp';

export const dynamic = 'force-dynamic';

const Category = z.string().trim().min(1).max(64);
const VoteSchema = z.union([
    z.object({ category: Category, finalistId: z.string().trim().regex(UUID) }),
    z.object({
        category: Category,
        writeIn: z.object({ name: z.string().trim().min(3).max(80), club: z.string().trim().min(2).max(80) }),
    }),
]);

/**
 * POST /api/awards/:edition/vote { category, finalistId | writeIn: { name, club } } → { ok, finalistId? }
 * Con mail verificado. Un voto por persona y categoría: volver a votar lo cambia.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ edition: string }> }) {
    const config = await resolveEdition(params);
    if (!config) return jsonError('Esa edición no existe.', 404);

    const participant = await requireVerifiedParticipant();
    if (participant.ok === false) return participant.response;

    const parsed = VoteSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return jsonError('Elegí un candidato, o escribí nombre y club.', 400);

    const category = getAwardCategory(config, parsed.data.category);
    if (!category) return jsonError('Esa categoría no existe.', 400);

    try {
        if ('writeIn' in parsed.data) {
            const finalistId = await castWriteInVote(config, category, participant.userId, parsed.data.writeIn);
            return json({ ok: true, finalistId });
        }
        await castVote(config, category, participant.userId, parsed.data.finalistId);
        return json({ ok: true });
    } catch (error) {
        return awardsErrorResponse(error, 'No se pudo guardar tu voto.');
    }
}
