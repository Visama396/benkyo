/**
 * Acceso a datos del progreso: repasos, tarjetas y lecciones.
 *
 * Es la implementación Supabase del puerto `ProgressStore` de
 * `src/features/progress/progress.ts`. Todas las consultas son personales y se
 * apoyan en las políticas RLS, así que nunca hace falta filtrar por usuario a
 * mano ni puede verse progreso ajeno.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import { isLearningItemType } from '../../domain/learning/learning-items';
import type { Grade } from '../../domain/scheduling/fsrs';
import type {
	CardRecord,
	LessonCounts,
	ProgressStore,
	ReviewRecord,
} from '../../features/progress/progress';
import { getSupabaseBrowserClient } from './client';
import { firstOf, learningItemPrompt, type RawLearningItem } from './rows';

/** Repasos con el elemento al que apuntan, para poder agregarlos. */
const REVIEW_SELECT = `
	reviewed_at,
	rating,
	review_cards!inner (
		learning_items!inner (
			item_type,
			vocabulary ( written_form ),
			kana ( character ),
			kanji ( character ),
			grammar_points ( title )
		)
	)
`;

interface RawCardRef {
	learning_items: RawLearningItem | RawLearningItem[] | null;
}

interface RawReviewRow {
	reviewed_at: string;
	rating: number;
	review_cards: RawCardRef | RawCardRef[] | null;
}

interface RawCardRow {
	state: number;
	learning_items: RawLearningItem | RawLearningItem[] | null;
}

function toReviewRecord(row: RawReviewRow): ReviewRecord | null {
	const card = firstOf(row.review_cards);
	const item = firstOf(card?.learning_items ?? null);

	if (!item || !isLearningItemType(item.item_type)) {
		return null;
	}

	return {
		reviewedAt: new Date(row.reviewed_at),
		rating: row.rating as Grade,
		prompt: learningItemPrompt(item) ?? '—',
		itemType: item.item_type,
	};
}

function toCardRecord(row: RawCardRow): CardRecord | null {
	const item = firstOf(row.learning_items);

	if (!item || !isLearningItemType(item.item_type)) {
		return null;
	}

	return { itemType: item.item_type, state: row.state };
}

function firstError(error: { message: string } | null): never | void {
	if (error) {
		throw new Error(error.message);
	}
}

/** Crea la implementación sobre un cliente concreto (por defecto, el del navegador). */
export function createSupabaseProgressStore(
	client?: SupabaseClient,
): ProgressStore {
	const supabase = client ?? getSupabaseBrowserClient();

	return {
		async listReviewsSince(since) {
			const { data, error } = await supabase
				.from('review_logs')
				.select(REVIEW_SELECT)
				.gte('reviewed_at', since.toISOString())
				.order('reviewed_at', { ascending: false });

			firstError(error);

			return ((data ?? []) as unknown as RawReviewRow[])
				.map(toReviewRecord)
				.filter((record): record is ReviewRecord => record !== null);
		},

		async listCards() {
			const { data, error } = await supabase
				.from('review_cards')
				.select('state, learning_items!inner ( item_type )');

			firstError(error);

			return ((data ?? []) as unknown as RawCardRow[])
				.map(toCardRecord)
				.filter((record): record is CardRecord => record !== null);
		},

		async getLessonCounts() {
			const [lessonsResult, completedResult] = await Promise.all([
				supabase
					.from('lessons')
					.select('id', { count: 'exact', head: true })
					.eq('published', true),
				supabase
					.from('lesson_progress')
					.select('id', { count: 'exact', head: true })
					.eq('status', 'completed'),
			]);

			firstError(lessonsResult.error);
			firstError(completedResult.error);

			const counts: LessonCounts = {
				total: lessonsResult.count ?? 0,
				completed: completedResult.count ?? 0,
			};

			return counts;
		},
	};
}

let defaultStore: ProgressStore | undefined;

/**
 * Implementación por defecto, sobre el cliente del navegador. Se crea al primer
 * uso, para poder importarse durante la renderización en servidor.
 */
export function getProgressStore(): ProgressStore {
	defaultStore ??= createSupabaseProgressStore();
	return defaultStore;
}
