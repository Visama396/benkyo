/**
 * Descarga de la copia de seguridad personal.
 *
 * Lee solo las tablas propias del usuario; RLS limita cada consulta a su
 * `account_id`, así que no hace falta filtrar por cuenta a mano. PostgREST
 * devuelve como máximo 1000 filas por respuesta, así que el historial se pide
 * por páginas para no truncar la copia sin avisar.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import {
	buildBackup,
	type BackupData,
	type BackupLessonProgress,
	type BackupProfile,
	type BackupReviewCard,
	type BackupReviewLog,
} from '../../features/backup/backup';
import { getCurrentAccount } from './auth';
import { getSupabaseBrowserClient } from './client';

const PAGE_SIZE = 1000;

const PROFILE_COLUMNS =
	'interface_language, daily_goal, created_at, updated_at';

const CARD_COLUMNS = `
	id,
	learning_item_id,
	direction,
	card_type,
	due_at,
	stability,
	difficulty,
	elapsed_days,
	scheduled_days,
	learning_steps,
	reps,
	lapses,
	state,
	last_review_at,
	suspended_at,
	created_at,
	updated_at
`;

const LOG_COLUMNS = `
	id,
	review_card_id,
	reviewed_at,
	rating,
	response_time_ms,
	previous_due_at,
	next_due_at,
	algorithm_version,
	idempotency_key,
	created_at
`;

const LESSON_COLUMNS = `
	id,
	lesson_id,
	status,
	started_at,
	completed_at,
	updated_at
`;

interface PageResult<T> {
	data: T[] | null;
	error: { message: string } | null;
}

/** Recorre todas las páginas de una consulta hasta que llega una incompleta. */
async function fetchAll<T>(
	page: (from: number, to: number) => PromiseLike<PageResult<T>>,
): Promise<T[]> {
	const rows: T[] = [];
	let from = 0;

	for (;;) {
		const { data, error } = await page(from, from + PAGE_SIZE - 1);

		if (error) {
			throw new Error(error.message);
		}

		const current = data ?? [];
		rows.push(...current);

		if (current.length < PAGE_SIZE) {
			return rows;
		}

		from += PAGE_SIZE;
	}
}

/** Prepara la copia de seguridad del usuario con sesión. */
export async function exportBackup(
	client?: SupabaseClient,
): Promise<BackupData> {
	const supabase = client ?? getSupabaseBrowserClient();
	const account = await getCurrentAccount(supabase);

	if (!account) {
		throw new Error('Necesitas una cuenta para descargar la copia.');
	}

	const [profileResult, reviewCards, reviewLogs, lessonProgress] =
		await Promise.all([
			supabase.from('user_profiles').select(PROFILE_COLUMNS).maybeSingle(),
			fetchAll<BackupReviewCard>((from, to) =>
				supabase
					.from('review_cards')
					.select(CARD_COLUMNS)
					.order('created_at', { ascending: true })
					.order('id', { ascending: true })
					.range(from, to),
			),
			fetchAll<BackupReviewLog>((from, to) =>
				supabase
					.from('review_logs')
					.select(LOG_COLUMNS)
					.order('reviewed_at', { ascending: true })
					.order('id', { ascending: true })
					.range(from, to),
			),
			fetchAll<BackupLessonProgress>((from, to) =>
				supabase
					.from('lesson_progress')
					.select(LESSON_COLUMNS)
					.order('started_at', { ascending: true })
					.order('id', { ascending: true })
					.range(from, to),
			),
		]);

	if (profileResult.error) {
		throw new Error(profileResult.error.message);
	}

	return buildBackup({
		account: {
			username: account.username,
			display_name: account.display_name,
		},
		profile: (profileResult.data as BackupProfile | null) ?? null,
		reviewCards,
		reviewLogs,
		lessonProgress,
		now: new Date(),
	});
}
