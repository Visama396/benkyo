/**
 * Acceso a datos del diccionario.
 *
 * Es la implementación Supabase del puerto `DictionaryStore` de
 * `src/features/search/dictionary.ts`. El catálogo es contenido compartido y de
 * solo lectura; la tarjeta es personal y se crea con una función que respeta
 * las políticas RLS.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import { isLearningItemType } from '../../domain/learning/learning-items';
import type {
	DictionaryDetail,
	DictionaryEntry,
	DictionaryExample,
	DictionaryRelation,
	DictionaryStore,
} from '../../features/search/dictionary';
import { getSupabaseBrowserClient } from './client';
import { firstOf } from './rows';

/** El catálogo se pide por tipo, cada uno con lo que hace falta para buscarlo. */
const VOCABULARY_CATALOG_SELECT = `
	id,
	learning_item_id,
	written_form,
	meaning_summary,
	vocabulary_readings ( reading, is_primary )
`;

const KANJI_CATALOG_SELECT = `
	id,
	learning_item_id,
	character,
	meaning_summary,
	kanji_readings ( reading, reading_type, is_primary )
`;

const KANA_CATALOG_SELECT = `
	id,
	learning_item_id,
	character,
	romaji
`;

const GRAMMAR_CATALOG_SELECT = `
	id,
	learning_item_id,
	title,
	explanation,
	pattern
`;

/** El detalle de un elemento, con lecturas, ejemplos y relaciones. */
const ENTRY_SELECT = `
	id,
	item_type,
	vocabulary (
		written_form,
		meaning_summary,
		part_of_speech,
		jlpt_level,
		notes,
		vocabulary_readings ( reading, is_primary ),
		vocabulary_examples ( example_sentences ( japanese_text, reading_text, spanish_translation ) ),
		vocabulary_kanji (
			kanji (
				learning_item_id,
				character,
				meaning_summary,
				kanji_readings ( reading, is_primary )
			)
		)
	),
	kana ( character, romaji, script, row_group ),
	kanji (
		character,
		meaning_summary,
		jlpt_level,
		stroke_count,
		notes,
		kanji_readings ( reading, reading_type, is_primary ),
		vocabulary_kanji (
			vocabulary (
				learning_item_id,
				written_form,
				vocabulary_readings ( reading, is_primary )
			)
		)
	),
	grammar_points (
		title,
		explanation,
		pattern,
		jlpt_level,
		notes,
		grammar_examples ( example_sentences ( japanese_text, reading_text, spanish_translation ) )
	)
`;

interface RawReading {
	reading: string;
	is_primary: boolean;
	reading_type?: string | null;
}

interface RawExample {
	japanese_text: string;
	reading_text: string | null;
	spanish_translation: string;
}

interface RawExampleLink {
	example_sentences: RawExample | RawExample[] | null;
}

interface RawVocabularyRef {
	learning_item_id: string;
	written_form: string;
	vocabulary_readings: RawReading[] | null;
}

interface RawKanjiRef {
	learning_item_id: string;
	character: string;
	meaning_summary: string | null;
	kanji_readings: RawReading[] | null;
}

interface RawVocabulary {
	written_form: string;
	meaning_summary: string | null;
	part_of_speech: string | null;
	jlpt_level: number | null;
	notes: string | null;
	vocabulary_readings: RawReading[] | null;
	vocabulary_examples: RawExampleLink[] | null;
	vocabulary_kanji: { kanji: RawKanjiRef | RawKanjiRef[] | null }[] | null;
}

interface RawKana {
	character: string;
	romaji: string | null;
	script: string | null;
	row_group: string | null;
}

interface RawKanji {
	character: string;
	meaning_summary: string | null;
	jlpt_level: number | null;
	stroke_count: number | null;
	notes: string | null;
	kanji_readings: RawReading[] | null;
	vocabulary_kanji:
		{ vocabulary: RawVocabularyRef | RawVocabularyRef[] | null }[] | null;
}

interface RawGrammar {
	title: string;
	explanation: string | null;
	pattern: string | null;
	jlpt_level: number | null;
	notes: string | null;
	grammar_examples: RawExampleLink[] | null;
}

interface RawEntryRow {
	id: string;
	item_type: string;
	vocabulary: RawVocabulary | RawVocabulary[] | null;
	kana: RawKana | RawKana[] | null;
	kanji: RawKanji | RawKanji[] | null;
	grammar_points: RawGrammar | RawGrammar[] | null;
}

interface RawVocabularyRow {
	id: string;
	learning_item_id: string;
	written_form: string;
	meaning_summary: string | null;
	vocabulary_readings: RawReading[] | null;
}

interface RawKanjiRow {
	id: string;
	learning_item_id: string;
	character: string;
	meaning_summary: string | null;
	kanji_readings: RawReading[] | null;
}

interface RawKanaRow {
	id: string;
	learning_item_id: string;
	character: string;
	romaji: string | null;
}

interface RawGrammarRow {
	id: string;
	learning_item_id: string;
	title: string;
	explanation: string | null;
	pattern: string | null;
}

function firstError(error: { message: string } | null): never | void {
	if (error) {
		throw new Error(error.message);
	}
}

/** Lecturas ordenadas: primero la principal. */
function sortReadings(readings: RawReading[] | null | undefined): RawReading[] {
	return [...(readings ?? [])].sort(
		(a, b) => Number(b.is_primary) - Number(a.is_primary),
	);
}

function primaryReading(
	readings: RawReading[] | null | undefined,
): string | null {
	const sorted = sortReadings(readings);

	return sorted[0]?.reading ?? null;
}

function readingTexts(readings: RawReading[] | null | undefined): string[] {
	return sortReadings(readings).map((reading) => reading.reading);
}

function toExamples(
	links: RawExampleLink[] | null | undefined,
): DictionaryExample[] {
	return (links ?? [])
		.map((link) => firstOf(link.example_sentences))
		.filter((example): example is RawExample => example !== null)
		.map((example) => ({
			japanese: example.japanese_text,
			reading: example.reading_text,
			translation: example.spanish_translation,
		}));
}

function kanjiToRelation(kanji: RawKanjiRef): DictionaryRelation {
	return {
		learningItemId: kanji.learning_item_id,
		itemType: 'kanji',
		label: kanji.character,
		reading: primaryReading(kanji.kanji_readings),
	};
}

function vocabularyToRelation(
	vocabulary: RawVocabularyRef,
): DictionaryRelation {
	return {
		learningItemId: vocabulary.learning_item_id,
		itemType: 'vocabulary',
		label: vocabulary.written_form,
		reading: primaryReading(vocabulary.vocabulary_readings),
	};
}

/** Elemento escrito como objeto o array según la relación que detecte PostgREST. */
function toList<T>(value: T | T[] | null | undefined): T[] {
	if (value === null || value === undefined) {
		return [];
	}

	return Array.isArray(value) ? value : [value];
}

/** Entrada del catálogo a partir de una fila, según su tipo. */
function toEntry(row: RawEntryRow): DictionaryEntry | null {
	if (!isLearningItemType(row.item_type)) {
		return null;
	}

	if (row.item_type === 'vocabulary') {
		const vocabulary = firstOf(row.vocabulary);
		if (!vocabulary) {
			return null;
		}

		return {
			learningItemId: row.id,
			itemType: 'vocabulary',
			label: vocabulary.written_form,
			reading: primaryReading(vocabulary.vocabulary_readings),
			readings: readingTexts(vocabulary.vocabulary_readings),
			meaning: vocabulary.meaning_summary,
			hint: null,
		};
	}

	if (row.item_type === 'kanji') {
		const kanji = firstOf(row.kanji);
		if (!kanji) {
			return null;
		}

		return {
			learningItemId: row.id,
			itemType: 'kanji',
			label: kanji.character,
			reading: primaryReading(kanji.kanji_readings),
			readings: readingTexts(kanji.kanji_readings),
			meaning: kanji.meaning_summary,
			hint: null,
		};
	}

	if (row.item_type === 'kana') {
		const kana = firstOf(row.kana);
		if (!kana) {
			return null;
		}

		return {
			learningItemId: row.id,
			itemType: 'kana',
			label: kana.character,
			reading: null,
			readings: [],
			meaning: null,
			hint: kana.romaji,
		};
	}

	const grammar = firstOf(row.grammar_points);
	if (!grammar) {
		return null;
	}

	return {
		learningItemId: row.id,
		itemType: 'grammar',
		label: grammar.title,
		reading: null,
		readings: [],
		meaning: grammar.explanation,
		hint: grammar.pattern,
	};
}

/** Detalle de una fila de `learning_items`, según su tipo. */
function toDetail(row: RawEntryRow, inStudy: boolean): DictionaryDetail | null {
	const base = toEntry(row);

	if (!base) {
		return null;
	}

	const common = {
		...base,
		partOfSpeech: null as string | null,
		jlptLevel: null as number | null,
		strokeCount: null as number | null,
		script: null as 'hiragana' | 'katakana' | null,
		rowGroup: null as string | null,
		notes: null as string | null,
		onReadings: [] as string[],
		kunReadings: [] as string[],
		examples: [] as DictionaryExample[],
		relations: [] as DictionaryRelation[],
		inStudy,
	};

	if (row.item_type === 'vocabulary') {
		const vocabulary = firstOf(row.vocabulary);
		if (!vocabulary) {
			return null;
		}

		return {
			...common,
			partOfSpeech: vocabulary.part_of_speech,
			jlptLevel: vocabulary.jlpt_level,
			notes: vocabulary.notes,
			examples: toExamples(vocabulary.vocabulary_examples),
			relations: toList(vocabulary.vocabulary_kanji)
				.map((link) => firstOf(link.kanji))
				.filter((kanji): kanji is RawKanjiRef => kanji !== null)
				.map(kanjiToRelation),
		};
	}

	if (row.item_type === 'kanji') {
		const kanji = firstOf(row.kanji);
		if (!kanji) {
			return null;
		}

		const readings = kanji.kanji_readings ?? [];

		return {
			...common,
			jlptLevel: kanji.jlpt_level,
			strokeCount: kanji.stroke_count,
			notes: kanji.notes,
			onReadings: readings
				.filter((reading) => reading.reading_type === 'on')
				.map((reading) => reading.reading),
			kunReadings: readings
				.filter((reading) => reading.reading_type === 'kun')
				.map((reading) => reading.reading),
			relations: toList(kanji.vocabulary_kanji)
				.map((link) => firstOf(link.vocabulary))
				.filter(
					(vocabulary): vocabulary is RawVocabularyRef => vocabulary !== null,
				)
				.map(vocabularyToRelation),
		};
	}

	if (row.item_type === 'grammar') {
		const grammar = firstOf(row.grammar_points);
		if (!grammar) {
			return null;
		}

		return {
			...common,
			jlptLevel: grammar.jlpt_level,
			notes: grammar.notes,
			examples: toExamples(grammar.grammar_examples),
		};
	}

	if (row.item_type === 'kana') {
		const kana = firstOf(row.kana);
		if (!kana) {
			return null;
		}

		return {
			...common,
			script:
				kana.script === 'hiragana' || kana.script === 'katakana'
					? kana.script
					: null,
			rowGroup: kana.row_group,
		};
	}

	return common;
}

/** Crea la implementación sobre un cliente concreto (por defecto, el del navegador). */
export function createSupabaseDictionaryStore(
	client?: SupabaseClient,
): DictionaryStore {
	const supabase = client ?? getSupabaseBrowserClient();

	return {
		async listCatalog() {
			const [vocabularyResult, kanjiResult, kanaResult, grammarResult] =
				await Promise.all([
					supabase.from('vocabulary').select(VOCABULARY_CATALOG_SELECT),
					supabase.from('kanji').select(KANJI_CATALOG_SELECT),
					supabase.from('kana').select(KANA_CATALOG_SELECT),
					supabase.from('grammar_points').select(GRAMMAR_CATALOG_SELECT),
				]);

			firstError(vocabularyResult.error);
			firstError(kanjiResult.error);
			firstError(kanaResult.error);
			firstError(grammarResult.error);

			const entries: DictionaryEntry[] = [];

			for (const row of (vocabularyResult.data ?? []) as RawVocabularyRow[]) {
				entries.push({
					learningItemId: row.learning_item_id,
					itemType: 'vocabulary',
					label: row.written_form,
					reading: primaryReading(row.vocabulary_readings),
					readings: readingTexts(row.vocabulary_readings),
					meaning: row.meaning_summary,
					hint: null,
				});
			}

			for (const row of (kanjiResult.data ?? []) as RawKanjiRow[]) {
				entries.push({
					learningItemId: row.learning_item_id,
					itemType: 'kanji',
					label: row.character,
					reading: primaryReading(row.kanji_readings),
					readings: readingTexts(row.kanji_readings),
					meaning: row.meaning_summary,
					hint: null,
				});
			}

			for (const row of (kanaResult.data ?? []) as RawKanaRow[]) {
				entries.push({
					learningItemId: row.learning_item_id,
					itemType: 'kana',
					label: row.character,
					reading: null,
					readings: [],
					meaning: null,
					hint: row.romaji,
				});
			}

			for (const row of (grammarResult.data ?? []) as RawGrammarRow[]) {
				entries.push({
					learningItemId: row.learning_item_id,
					itemType: 'grammar',
					label: row.title,
					reading: null,
					readings: [],
					meaning: row.explanation,
					hint: row.pattern,
				});
			}

			return entries;
		},

		async getEntry(learningItemId) {
			const [entryResult, cardResult] = await Promise.all([
				supabase
					.from('learning_items')
					.select(ENTRY_SELECT)
					.eq('id', learningItemId)
					.maybeSingle(),
				supabase
					.from('review_cards')
					.select('id', { count: 'exact', head: true })
					.eq('learning_item_id', learningItemId),
			]);

			firstError(entryResult.error);
			firstError(cardResult.error);

			const row = entryResult.data as unknown as RawEntryRow | null;

			if (!row) {
				return null;
			}

			return toDetail(row, (cardResult.count ?? 0) > 0);
		},

		async addToStudy(learningItemId) {
			const { error } = await supabase.rpc('benkyo_create_card', {
				p_learning_item_id: learningItemId,
			});

			firstError(error);
		},
	};
}

let defaultStore: DictionaryStore | undefined;

/**
 * Implementación por defecto, sobre el cliente del navegador. Se crea al primer
 * uso, para poder importarse durante la renderización en servidor.
 */
export function getDictionaryStore(): DictionaryStore {
	defaultStore ??= createSupabaseDictionaryStore();
	return defaultStore;
}
