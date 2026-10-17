/**
 * Acceso a datos del motor de repetición.
 *
 * Es la implementación Supabase del puerto `ReviewStore` de
 * `src/features/reviews/study-session.ts`. Aquí viven todas las consultas;
 * el algoritmo y los casos de uso no saben que existe PostgREST.
 *
 * Las tarjetas son personales: cada consulta se apoya en las políticas RLS
 * (`account_id = benkyo_current_account_id()`), así que nunca hace falta filtrar
 * por usuario a mano ni puede verse una tarjeta ajena.
 */
import { State } from 'ts-fsrs';
import type { SupabaseClient } from '@supabase/supabase-js';

import type { CardState } from '../../domain/scheduling/fsrs';
import { isLearningItemType } from '../../domain/learning/learning-items';
import type {
	ReviewHistoryEntry,
	ReviewStore,
	ReviewSubmission,
	StudyCard,
} from '../../features/reviews/study-session';
import { getSupabaseBrowserClient } from './client';

/** Campos de la tarjeta más el contenido lingüístico, en una sola consulta. */
const CARD_SELECT = `
	id,
	learning_item_id,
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
	learning_items!inner (
		item_type,
		vocabulary (
			written_form,
			meaning_summary,
			vocabulary_readings ( reading, is_primary )
		)
	)
`;

const HISTORY_SELECT = `
	id,
	rating,
	reviewed_at,
	next_due_at,
	review_cards!inner (
		learning_items!inner (
			vocabulary ( written_form )
		)
	)
`;

interface RawReading {
	reading: string;
	is_primary: boolean;
}

interface RawVocabulary {
	written_form: string;
	meaning_summary: string | null;
	vocabulary_readings: RawReading[] | null;
}

interface RawItem {
	item_type: string;
	vocabulary: RawVocabulary | RawVocabulary[] | null;
}

interface RawCardRow {
	id: string;
	learning_item_id: string;
	due_at: string;
	stability: number;
	difficulty: number;
	elapsed_days: number;
	scheduled_days: number;
	learning_steps: number;
	reps: number;
	lapses: number;
	state: number;
	last_review_at: string | null;
	learning_items: RawItem | RawItem[] | null;
}

interface RawHistoryRow {
	id: string;
	rating: number;
	reviewed_at: string;
	next_due_at: string | null;
	review_cards:
		| { learning_items: RawItem | RawItem[] | null }
		| { learning_items: RawItem | RawItem[] | null }[]
		| null;
}

/**
 * PostgREST devuelve un objeto o un array según cómo detecte la relación. Como
 * todas las que usamos son a lo sumo de uno, nos quedamos con el primer valor.
 */
function firstOf<T>(value: T | T[] | null | undefined): T | null {
	if (Array.isArray(value)) {
		return value[0] ?? null;
	}

	return value ?? null;
}

function toCardState(row: RawCardRow): CardState {
	return {
		due: new Date(row.due_at),
		stability: row.stability,
		difficulty: row.difficulty,
		elapsedDays: row.elapsed_days,
		scheduledDays: row.scheduled_days,
		learningSteps: row.learning_steps,
		reps: row.reps,
		lapses: row.lapses,
		state: row.state as State,
		lastReview: row.last_review_at ? new Date(row.last_review_at) : null,
	};
}

function toStudyCard(row: RawCardRow): StudyCard | null {
	const item = firstOf(row.learning_items);

	if (!item || !isLearningItemType(item.item_type)) {
		return null;
	}

	const vocabulary = firstOf(item.vocabulary);
	const readings = vocabulary?.vocabulary_readings ?? [];
	const primary = readings.find((reading) => reading.is_primary) ?? readings[0];

	return {
		id: row.id,
		learningItemId: row.learning_item_id,
		state: toCardState(row),
		content: {
			itemType: item.item_type,
			writtenForm: vocabulary?.written_form ?? null,
			meaning: vocabulary?.meaning_summary ?? null,
			reading: primary?.reading ?? null,
		},
	};
}

function firstError(error: { message: string } | null): never | void {
	if (error) {
		throw new Error(error.message);
	}
}

/** Crea la implementación sobre un cliente concreto (por defecto, el del navegador). */
export function createSupabaseReviewStore(
	client?: SupabaseClient,
): ReviewStore {
	const supabase = client ?? getSupabaseBrowserClient();

	return {
		async getDueCards(limit, now) {
			const { data, error } = await supabase
				.from('review_cards')
				.select(CARD_SELECT)
				.is('suspended_at', null)
				.lte('due_at', now.toISOString())
				.order('due_at', { ascending: true })
				.order('id', { ascending: true })
				.limit(limit);

			firstError(error);

			return ((data ?? []) as unknown as RawCardRow[])
				.map(toStudyCard)
				.filter((card): card is StudyCard => card !== null);
		},

		async createNewCards(limit) {
			const { data, error } = await supabase.rpc('benkyo_create_new_cards', {
				p_limit: limit,
			});

			firstError(error);

			return typeof data === 'number' ? data : 0;
		},

		async recordReview(submission: ReviewSubmission) {
			const { data, error } = await supabase.rpc('benkyo_record_review', {
				p_card_id: submission.cardId,
				p_rating: submission.rating,
				p_reviewed_at: submission.reviewedAt.toISOString(),
				p_next_due_at: submission.nextDueAt.toISOString(),
				p_state: submission.state.state,
				p_stability: submission.state.stability,
				p_difficulty: submission.state.difficulty,
				p_elapsed_days: submission.state.elapsedDays,
				p_scheduled_days: submission.state.scheduledDays,
				p_learning_steps: submission.state.learningSteps,
				p_reps: submission.state.reps,
				p_lapses: submission.state.lapses,
				p_last_review_at: submission.state.lastReview?.toISOString() ?? null,
				p_algorithm_version: submission.algorithmVersion,
				p_idempotency_key: submission.idempotencyKey,
			});

			firstError(error);

			const row = firstOf(data as unknown as RawCardRow | RawCardRow[]);

			if (!row) {
				throw new Error('La revisión no devolvió la tarjeta actualizada.');
			}

			return toCardState(row);
		},

		async suspendCard(cardId) {
			const { data, error } = await supabase
				.from('review_cards')
				.update({ suspended_at: new Date().toISOString() })
				.eq('id', cardId)
				.select('id');

			firstError(error);

			if (!data || data.length === 0) {
				throw new Error('No se encontró la tarjeta que se quería suspender.');
			}
		},

		async getRecentReviews(limit) {
			const { data, error } = await supabase
				.from('review_logs')
				.select(HISTORY_SELECT)
				.order('reviewed_at', { ascending: false })
				.limit(limit);

			firstError(error);

			return ((data ?? []) as unknown as RawHistoryRow[]).map((row) => {
				const card = firstOf(row.review_cards);
				const item = firstOf(card?.learning_items ?? null);
				const vocabulary = firstOf(item?.vocabulary ?? null);

				return {
					id: row.id,
					rating: row.rating as ReviewHistoryEntry['rating'],
					reviewedAt: new Date(row.reviewed_at),
					prompt: vocabulary?.written_form ?? '—',
					nextDueAt: row.next_due_at ? new Date(row.next_due_at) : null,
				};
			});
		},

		async getNextDueAt() {
			const { data, error } = await supabase
				.from('review_cards')
				.select('due_at')
				.is('suspended_at', null)
				.order('due_at', { ascending: true })
				.limit(1);

			firstError(error);

			const row = firstOf((data ?? []) as { due_at: string }[]);

			return row ? new Date(row.due_at) : null;
		},
	};
}

let defaultStore: ReviewStore | undefined;

/**
 * Implementación por defecto, sobre el cliente del navegador.
 *
 * Se crea al primer uso y no al importar el módulo: así este archivo puede
 * importarse durante la renderización en servidor sin exigir las variables de
 * entorno todavía.
 */
export function getReviewStore(): ReviewStore {
	defaultStore ??= createSupabaseReviewStore();
	return defaultStore;
}
