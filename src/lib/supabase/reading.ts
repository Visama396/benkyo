/**
 * Acceso a datos de la lectura graduada.
 *
 * Es la implementación Supabase del puerto `ReadingStore` de
 * `src/features/reading/reading.ts`. Los textos son contenido compartido y de
 * solo lectura.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import type {
	ReadingSentence,
	ReadingStore,
	ReadingToken,
} from '../../features/reading/reading';
import { getSupabaseBrowserClient } from './client';

const TEXT_COLUMNS = 'id, slug, title, description, jlpt_level, sort_order';

const SENTENCE_SELECT = `
	id,
	japanese_text,
	spanish_translation,
	reading_text,
	sort_order,
	reading_tokens ( id, surface, reading, meaning, learning_item_id, sort_order )
`;

interface RawTextRow {
	id: string;
	slug: string;
	title: string;
	description: string | null;
	jlpt_level: number | null;
	sort_order: number;
}

interface RawTokenRow {
	id: string;
	surface: string;
	reading: string | null;
	meaning: string | null;
	learning_item_id: string | null;
	sort_order: number;
}

interface RawSentenceRow {
	id: string;
	japanese_text: string;
	spanish_translation: string;
	reading_text: string | null;
	sort_order: number;
	reading_tokens: RawTokenRow[] | null;
}

function firstError(error: { message: string } | null): never | void {
	if (error) {
		throw new Error(error.message);
	}
}

function toToken(row: RawTokenRow): ReadingToken {
	return {
		id: row.id,
		surface: row.surface,
		reading: row.reading,
		meaning: row.meaning,
		learningItemId: row.learning_item_id,
	};
}

function toSentence(row: RawSentenceRow): ReadingSentence {
	const tokens = [...(row.reading_tokens ?? [])]
		.sort((a, b) => a.sort_order - b.sort_order)
		.map(toToken);

	return {
		id: row.id,
		japanese: row.japanese_text,
		translation: row.spanish_translation,
		reading: row.reading_text,
		tokens,
	};
}

/** Crea la implementación sobre un cliente concreto (por defecto, el del navegador). */
export function createSupabaseReadingStore(
	client?: SupabaseClient,
): ReadingStore {
	const supabase = client ?? getSupabaseBrowserClient();

	return {
		async listTexts() {
			const { data, error } = await supabase
				.from('reading_texts')
				.select(TEXT_COLUMNS)
				.eq('published', true)
				.order('sort_order', { ascending: true });

			firstError(error);

			return ((data ?? []) as RawTextRow[]).map((text) => ({
				id: text.id,
				slug: text.slug,
				title: text.title,
				description: text.description,
				level: text.jlpt_level,
			}));
		},

		async getText(slug) {
			const { data, error } = await supabase
				.from('reading_texts')
				.select(TEXT_COLUMNS)
				.eq('slug', slug)
				.eq('published', true)
				.maybeSingle();

			firstError(error);

			const text = data as RawTextRow | null;

			if (!text) {
				return null;
			}

			const { data: sentencesData, error: sentencesError } = await supabase
				.from('reading_sentences')
				.select(SENTENCE_SELECT)
				.eq('reading_text_id', text.id)
				.order('sort_order', { ascending: true })
				.order('sort_order', {
					referencedTable: 'reading_tokens',
					ascending: true,
				});

			firstError(sentencesError);

			const rows = (sentencesData ?? []) as unknown as RawSentenceRow[];

			return {
				id: text.id,
				slug: text.slug,
				title: text.title,
				description: text.description,
				level: text.jlpt_level,
				sentences: rows.map(toSentence),
			};
		},

		async addToStudy(learningItemId) {
			const { error } = await supabase.rpc('benkyo_create_card', {
				p_learning_item_id: learningItemId,
			});

			firstError(error);
		},
	};
}

let defaultStore: ReadingStore | undefined;

/**
 * Implementación por defecto, sobre el cliente del navegador.
 *
 * Se crea al primer uso y no al importar el módulo, para poder importarse
 * durante la renderización en servidor sin exigir variables de entorno.
 */
export function getReadingStore(): ReadingStore {
	defaultStore ??= createSupabaseReadingStore();
	return defaultStore;
}
