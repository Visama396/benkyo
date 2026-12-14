/**
 * Acceso a datos de la revisión editorial del contenido.
 *
 * Es la implementación Supabase del puerto `ContentReviewStore` de
 * `src/features/content-review/content-review.ts`. Solo lee: el contenido es de
 * solo lectura desde el cliente y el cambio de estado se hace en el SQL Editor.
 * Las consultas se apoyan en las políticas RLS del contenido compartido.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import type {
	ContentReviewStore,
	ReviewItem,
} from '../../features/content-review/content-review';
import { toReviewStatus } from '../../features/content-review/content-review';
import { getSupabaseBrowserClient } from './client';
import { firstOf } from './rows';

const KANA_SELECT = 'id, character, romaji, script, row_group, review_status';

const KANJI_SELECT = `
	id,
	character,
	meaning_summary,
	jlpt_level,
	stroke_count,
	notes,
	review_status,
	kanji_readings ( reading, reading_type )
`;

const VOCABULARY_SELECT = `
	id,
	written_form,
	meaning_summary,
	part_of_speech,
	jlpt_level,
	notes,
	review_status,
	vocabulary_readings ( reading, is_primary )
`;

const GRAMMAR_SELECT = `
	id,
	title,
	explanation,
	pattern,
	jlpt_level,
	notes,
	review_status,
	grammar_examples ( example_sentences ( japanese_text, spanish_translation ) )
`;

const EXAMPLE_SELECT =
	'id, japanese_text, reading_text, spanish_translation, review_status';

const READING_SELECT =
	'id, slug, title, description, jlpt_level, review_status';

interface RawReading {
	reading: string;
	is_primary?: boolean;
	reading_type?: string | null;
}

interface RawExampleLink {
	example_sentences:
		| { japanese_text: string; spanish_translation: string }
		| { japanese_text: string; spanish_translation: string }[]
		| null;
}

interface RawKanaRow {
	id: string;
	character: string;
	romaji: string | null;
	script: string | null;
	row_group: string | null;
	review_status: string;
}

interface RawKanjiRow {
	id: string;
	character: string;
	meaning_summary: string | null;
	jlpt_level: number | null;
	stroke_count: number | null;
	notes: string | null;
	review_status: string;
	kanji_readings: RawReading[] | null;
}

interface RawVocabularyRow {
	id: string;
	written_form: string;
	meaning_summary: string | null;
	part_of_speech: string | null;
	jlpt_level: number | null;
	notes: string | null;
	review_status: string;
	vocabulary_readings: RawReading[] | null;
}

interface RawGrammarRow {
	id: string;
	title: string;
	explanation: string | null;
	pattern: string | null;
	jlpt_level: number | null;
	notes: string | null;
	review_status: string;
	grammar_examples: RawExampleLink[] | null;
}

interface RawExampleRow {
	id: string;
	japanese_text: string;
	reading_text: string | null;
	spanish_translation: string;
	review_status: string;
}

interface RawReadingTextRow {
	id: string;
	slug: string;
	title: string;
	description: string | null;
	jlpt_level: number | null;
	review_status: string;
}

function firstError(error: { message: string } | null): never | void {
	if (error) {
		throw new Error(error.message);
	}
}

/** Añade un dato solo si tiene valor. */
function extra(
	extras: { label: string; value: string }[],
	label: string,
	value: string | null | undefined,
): void {
	if (value !== null && value !== undefined && value !== '') {
		extras.push({ label, value });
	}
}

function readingsOf(
	readings: RawReading[] | null | undefined,
	type?: 'on' | 'kun',
): string[] {
	return (readings ?? [])
		.filter((reading) => !type || reading.reading_type === type)
		.map((reading) => reading.reading);
}

function toKanaItem(row: RawKanaRow): ReviewItem {
	const extras: { label: string; value: string }[] = [];
	extra(extras, 'Silabario', row.script);
	extra(extras, 'Fila', row.row_group);

	return {
		id: row.id,
		kind: 'kana',
		label: row.character,
		reading: row.romaji,
		meaning: null,
		extras,
		status: toReviewStatus(row.review_status),
	};
}

function toKanjiItem(row: RawKanjiRow): ReviewItem {
	const on = readingsOf(row.kanji_readings, 'on');
	const kun = readingsOf(row.kanji_readings, 'kun');
	const extras: { label: string; value: string }[] = [];
	extra(extras, 'Lecturas on', on.join('、'));
	extra(extras, 'Lecturas kun', kun.join('、'));
	extra(extras, 'JLPT', row.jlpt_level ? `N${row.jlpt_level}` : null);
	extra(extras, 'Trazos', row.stroke_count ? String(row.stroke_count) : null);
	extra(extras, 'Notas', row.notes);

	return {
		id: row.id,
		kind: 'kanji',
		label: row.character,
		reading: null,
		meaning: row.meaning_summary,
		extras,
		status: toReviewStatus(row.review_status),
	};
}

function toVocabularyItem(row: RawVocabularyRow): ReviewItem {
	const readings = readingsOf(row.vocabulary_readings);
	const extras: { label: string; value: string }[] = [];
	extra(extras, 'Categoría', row.part_of_speech);
	extra(extras, 'JLPT', row.jlpt_level ? `N${row.jlpt_level}` : null);
	extra(extras, 'Notas', row.notes);

	return {
		id: row.id,
		kind: 'vocabulary',
		label: row.written_form,
		reading: readings.join('、') || null,
		meaning: row.meaning_summary,
		extras,
		status: toReviewStatus(row.review_status),
	};
}

function toGrammarItem(row: RawGrammarRow): ReviewItem {
	const examples = (row.grammar_examples ?? [])
		.map((link) => firstOf(link.example_sentences))
		.filter(
			(example): example is NonNullable<typeof example> => example !== null,
		)
		.map(
			(example) => `${example.japanese_text} — ${example.spanish_translation}`,
		);
	const extras: { label: string; value: string }[] = [];
	extra(extras, 'JLPT', row.jlpt_level ? `N${row.jlpt_level}` : null);
	extra(extras, 'Notas', row.notes);
	extra(extras, 'Ejemplos', examples.join(' · '));

	return {
		id: row.id,
		kind: 'grammar',
		label: row.title,
		reading: row.pattern,
		meaning: row.explanation,
		extras,
		status: toReviewStatus(row.review_status),
	};
}

function toExampleItem(row: RawExampleRow): ReviewItem {
	return {
		id: row.id,
		kind: 'example',
		label: row.japanese_text,
		reading: row.reading_text,
		meaning: row.spanish_translation,
		extras: [],
		status: toReviewStatus(row.review_status),
	};
}

function toReadingItem(row: RawReadingTextRow): ReviewItem {
	const extras: { label: string; value: string }[] = [];
	extra(extras, 'Slug', row.slug);
	extra(extras, 'JLPT', row.jlpt_level ? `N${row.jlpt_level}` : null);

	return {
		id: row.id,
		kind: 'reading',
		label: row.title,
		reading: null,
		meaning: row.description,
		extras,
		status: toReviewStatus(row.review_status),
	};
}

/** Crea la implementación sobre un cliente concreto (por defecto, el del navegador). */
export function createSupabaseContentReviewStore(
	client?: SupabaseClient,
): ContentReviewStore {
	const supabase = client ?? getSupabaseBrowserClient();

	return {
		async listItems() {
			const [kana, kanji, vocabulary, grammar, examples, reading] =
				await Promise.all([
					supabase.from('kana').select(KANA_SELECT),
					supabase.from('kanji').select(KANJI_SELECT),
					supabase.from('vocabulary').select(VOCABULARY_SELECT),
					supabase.from('grammar_points').select(GRAMMAR_SELECT),
					supabase.from('example_sentences').select(EXAMPLE_SELECT),
					supabase.from('reading_texts').select(READING_SELECT),
				]);

			firstError(kana.error);
			firstError(kanji.error);
			firstError(vocabulary.error);
			firstError(grammar.error);
			firstError(examples.error);
			firstError(reading.error);

			return [
				...((kana.data ?? []) as unknown as RawKanaRow[]).map(toKanaItem),
				...((kanji.data ?? []) as unknown as RawKanjiRow[]).map(toKanjiItem),
				...((vocabulary.data ?? []) as unknown as RawVocabularyRow[]).map(
					toVocabularyItem,
				),
				...((grammar.data ?? []) as unknown as RawGrammarRow[]).map(
					toGrammarItem,
				),
				...((examples.data ?? []) as unknown as RawExampleRow[]).map(
					toExampleItem,
				),
				...((reading.data ?? []) as unknown as RawReadingTextRow[]).map(
					toReadingItem,
				),
			];
		},
	};
}

let defaultStore: ContentReviewStore | undefined;

/**
 * Implementación por defecto, sobre el cliente del navegador. Se crea al primer
 * uso, para poder importarse durante la renderización en servidor.
 */
export function getContentReviewStore(): ContentReviewStore {
	defaultStore ??= createSupabaseContentReviewStore();
	return defaultStore;
}
