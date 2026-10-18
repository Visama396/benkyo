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
	AnswerPoolEntry,
	CardContent,
	ReviewHistoryEntry,
	ReviewStore,
	ReviewSubmission,
	StudyCard,
} from '../../features/reviews/study-session';
import { getSupabaseBrowserClient } from './client';
import { firstOf, learningItemPrompt } from './rows';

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
		),
		kana ( character, romaji, row_group ),
		kanji (
			character,
			meaning_summary,
			kanji_readings ( reading, is_primary )
		),
		grammar_points ( title, explanation, pattern )
	)
`;

const HISTORY_SELECT = `
	id,
	rating,
	reviewed_at,
	next_due_at,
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

interface RawReading {
	reading: string;
	is_primary: boolean;
}

interface RawVocabulary {
	written_form: string;
	meaning_summary?: string | null;
	vocabulary_readings?: RawReading[] | null;
}

interface RawKana {
	character: string;
	romaji?: string | null;
	row_group?: string | null;
}

interface RawKanji {
	character: string;
	meaning_summary?: string | null;
	kanji_readings?: RawReading[] | null;
}

interface RawGrammar {
	title: string;
	explanation?: string | null;
	pattern?: string | null;
}

interface RawItem {
	item_type: string;
	vocabulary?: RawVocabulary | RawVocabulary[] | null;
	kana?: RawKana | RawKana[] | null;
	kanji?: RawKanji | RawKanji[] | null;
	grammar_points?: RawGrammar | RawGrammar[] | null;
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

/** Contenido de una tarjeta, según el tipo de elemento al que apunta. */
function toCardContent(item: RawItem): CardContent | null {
	if (!isLearningItemType(item.item_type)) {
		return null;
	}

	switch (item.item_type) {
		case 'vocabulary': {
			const vocabulary = firstOf(item.vocabulary ?? null);
			if (!vocabulary) {
				return null;
			}

			const readings = vocabulary.vocabulary_readings ?? [];
			const primary =
				readings.find((reading) => reading.is_primary) ?? readings[0];

			return {
				itemType: 'vocabulary',
				prompt: vocabulary.written_form,
				answer: vocabulary.meaning_summary ?? null,
				reading: primary?.reading ?? null,
				group: null,
			};
		}

		case 'kana': {
			const kana = firstOf(item.kana ?? null);
			if (!kana) {
				return null;
			}

			return {
				itemType: 'kana',
				prompt: kana.character,
				answer: kana.romaji ?? null,
				reading: null,
				group: kana.row_group ?? null,
			};
		}

		case 'kanji': {
			const kanji = firstOf(item.kanji ?? null);
			if (!kanji) {
				return null;
			}

			const readings = kanji.kanji_readings ?? [];
			const primary =
				readings.find((reading) => reading.is_primary) ?? readings[0];

			return {
				itemType: 'kanji',
				prompt: kanji.character,
				answer: kanji.meaning_summary ?? null,
				reading: primary?.reading ?? null,
				group: null,
			};
		}

		case 'grammar': {
			const grammar = firstOf(item.grammar_points ?? null);
			if (!grammar) {
				return null;
			}

			return {
				itemType: 'grammar',
				prompt: grammar.title,
				answer: grammar.explanation ?? null,
				reading: grammar.pattern ?? null,
				group: null,
			};
		}
	}
}

function toStudyCard(row: RawCardRow): StudyCard | null {
	const item = firstOf(row.learning_items);

	if (!item) {
		return null;
	}

	const content = toCardContent(item);

	if (!content) {
		return null;
	}

	return {
		id: row.id,
		learningItemId: row.learning_item_id,
		state: toCardState(row),
		content,
	};
}

/** Respuestas del catálogo, para los distractores del repaso con opciones. */
const POOL_SELECT = `
	item_type,
	kana ( romaji, row_group ),
	vocabulary ( meaning_summary ),
	kanji ( meaning_summary )
`;

interface RawMeaning {
	meaning_summary?: string | null;
}

interface RawPoolRow {
	item_type: string;
	kana?: RawKana | RawKana[] | null;
	vocabulary?: RawMeaning | RawMeaning[] | null;
	kanji?: RawMeaning | RawMeaning[] | null;
}

function toPoolEntry(row: RawPoolRow): AnswerPoolEntry | null {
	if (!isLearningItemType(row.item_type) || row.item_type === 'grammar') {
		return null;
	}

	if (row.item_type === 'kana') {
		const kana = firstOf(row.kana ?? null);

		return kana?.romaji
			? { itemType: 'kana', answer: kana.romaji, group: kana.row_group ?? null }
			: null;
	}

	const meaning = firstOf(row[row.item_type] ?? null)?.meaning_summary;

	return meaning
		? { itemType: row.item_type, answer: meaning, group: null }
		: null;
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

		async getAnswerPool() {
			const { data, error } = await supabase
				.from('learning_items')
				.select(POOL_SELECT);

			firstError(error);

			return ((data ?? []) as unknown as RawPoolRow[])
				.map(toPoolEntry)
				.filter((entry): entry is AnswerPoolEntry => entry !== null);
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

				return {
					id: row.id,
					rating: row.rating as ReviewHistoryEntry['rating'],
					reviewedAt: new Date(row.reviewed_at),
					prompt: (item ? learningItemPrompt(item) : null) ?? '—',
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

		async countDueCards(now) {
			const { count, error } = await supabase
				.from('review_cards')
				.select('id', { count: 'exact', head: true })
				.is('suspended_at', null)
				.lte('due_at', now.toISOString());

			firstError(error);

			return count ?? 0;
		},

		async countReviewsSince(since) {
			const { count, error } = await supabase
				.from('review_logs')
				.select('id', { count: 'exact', head: true })
				.gte('reviewed_at', since.toISOString());

			firstError(error);

			return count ?? 0;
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
