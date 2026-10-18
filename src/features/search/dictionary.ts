/**
 * Diccionario: buscar y consultar el contenido.
 *
 * La búsqueda es lógica pura sobre el catálogo completo: el contenido es
 * pequeño y curado, así que se carga una vez y se filtra en memoria, sin ida y
 * vuelta por cada tecla. Así la coincidencia y el orden son comprobables con
 * datos fijos; el acceso a datos se inyecta mediante `DictionaryStore`.
 *
 * Un término coincide por la escritura (palabra, carácter o título), por
 * alguna lectura (kana, o el romaji de un kana), por el romaji convertido a
 * kana, o por el significado en español.
 */
import {
	LEARNING_ITEM_LABELS,
	type LearningItemType,
} from '../../domain/learning/learning-items';
import { romajiToHiragana } from '../../domain/search/romaji';

/** Una entrada del catálogo, con lo justo para buscarla y listarla. */
export interface DictionaryEntry {
	learningItemId: string;
	itemType: LearningItemType;
	/** Texto principal: la escritura, el carácter o el título. */
	label: string;
	/** Lectura principal para mostrar, si procede. */
	reading: string | null;
	/** Todas las lecturas, para poder buscar por cualquiera de ellas. */
	readings: string[];
	/** Significado, traducción o explicación breve. */
	meaning: string | null;
	/** Texto secundario buscable: el romaji de un kana o el patrón gramatical. */
	hint: string | null;
}

/** Una lectura de kanji con su tipo. */
export interface DictionaryReading {
	text: string;
	type: 'on' | 'kun' | null;
	primary: boolean;
}

/** Una frase de ejemplo con su lectura y su traducción. */
export interface DictionaryExample {
	japanese: string;
	reading: string | null;
	translation: string;
}

/** Un elemento relacionado: un kanji de una palabra, o una palabra con un kanji. */
export interface DictionaryRelation {
	learningItemId: string;
	itemType: LearningItemType;
	label: string;
	reading: string | null;
}

/** Una entrada con todo su detalle. */
export interface DictionaryDetail extends DictionaryEntry {
	partOfSpeech: string | null;
	jlptLevel: number | null;
	strokeCount: number | null;
	/** Silabario del kana, si es un kana. */
	script: 'hiragana' | 'katakana' | null;
	/** Fila del silabario del kana, si es un kana. */
	rowGroup: string | null;
	notes: string | null;
	/** Lecturas on del kanji, si es un kanji. */
	onReadings: string[];
	/** Lecturas kun del kanji, si es un kanji. */
	kunReadings: string[];
	examples: DictionaryExample[];
	/** Relaciones: kanji de una palabra, o palabras que usan un kanji. */
	relations: DictionaryRelation[];
	/** Si el usuario ya tiene una tarjeta de este elemento. */
	inStudy: boolean;
}

/**
 * Puerto de acceso a datos. Lo implementa `src/lib/supabase/dictionary.ts` y lo
 * sustituyen las pruebas por un doble en memoria.
 */
export interface DictionaryStore {
	/** Catálogo completo, para buscar en memoria. */
	listCatalog(): Promise<DictionaryEntry[]>;
	/** Detalle de un elemento, con lecturas, ejemplos y relaciones. */
	getEntry(learningItemId: string): Promise<DictionaryDetail | null>;
	/** Añade el elemento al estudio. Idempotente. */
	addToStudy(learningItemId: string): Promise<void>;
}

/** Campo por el que coincidió una entrada, de más a menos relevante. */
export type SearchField = 'label' | 'reading' | 'hint' | 'meaning';

/** Una entrada que coincide con la búsqueda. */
export interface SearchMatch {
	entry: DictionaryEntry;
	/** 0 coincidencia exacta, 1 al principio, 2 en medio. */
	score: number;
	field: SearchField;
}

/** Un grupo de resultados del mismo tipo, listo para mostrar. */
export interface SearchGroup {
	itemType: LearningItemType;
	label: string;
	matches: SearchMatch[];
}

/** Nombre visible de cada grupo de resultados (en plural). */
export const SEARCH_GROUP_LABELS: Record<LearningItemType, string> = {
	vocabulary: 'Palabras',
	kanji: 'Kanji',
	grammar: 'Gramática',
	kana: 'Kana',
};

/** Orden en el que se muestran los grupos. */
export const SEARCH_GROUP_ORDER: LearningItemType[] = [
	'vocabulary',
	'kanji',
	'grammar',
	'kana',
];

/** Cuántos resultados como mucho se devuelven en total. */
export const SEARCH_RESULT_LIMIT = 60;

/** Cuántos resultados como mucho se muestran por grupo. */
export const SEARCH_GROUP_LIMIT = 8;

/**
 * Normaliza un texto para compararlo: minúsculas, sin espacios sobrantes y sin
 * tildes (para que «japones» encuentre «japonés»). Los caracteres japoneses se
 * dejan intactos.
 */
export function normalizeTerm(value: string): string {
	return value
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/\s+/g, ' ')
		.trim();
}

/** Puntúa cómo de bien encaja `value` con `query`, o `null` si no encaja. */
function scoreField(value: string, query: string): number | null {
	const normalized = normalizeTerm(value);
	const needle = normalizeTerm(query);

	if (normalized === '' || needle === '') {
		return null;
	}

	if (normalized === needle) {
		return 0;
	}

	if (normalized.startsWith(needle)) {
		return 1;
	}

	if (normalized.includes(needle)) {
		return 2;
	}

	return null;
}

/** Valores que se prueban para una entrada, con el campo al que pertenecen. */
function candidates(entry: DictionaryEntry): Array<[SearchField, string]> {
	const values: Array<[SearchField, string]> = [['label', entry.label]];

	for (const reading of entry.readings) {
		values.push(['reading', reading]);
	}

	if (entry.hint) {
		values.push(['hint', entry.hint]);
	}

	if (entry.meaning) {
		values.push(['meaning', entry.meaning]);
	}

	return values;
}

/**
 * Devuelve la mejor coincidencia de una entrada con las formas de la consulta
 * (el texto normalizado y, si procede, su conversión de romaji a kana), o
 * `null` si no coincide.
 */
export function matchEntry(
	entry: DictionaryEntry,
	queries: readonly string[],
): SearchMatch | null {
	let best: SearchMatch | null = null;

	for (const [field, value] of candidates(entry)) {
		for (const query of queries) {
			const score = scoreField(value, query);

			if (score === null) {
				continue;
			}

			if (!best || score < best.score) {
				best = { entry, score, field };
			}
		}
	}

	return best;
}

/** Orden de los tipos cuando dos coincidencias empatan. */
const TYPE_PRIORITY: Record<LearningItemType, number> = {
	vocabulary: 0,
	kanji: 1,
	grammar: 2,
	kana: 3,
};

/**
 * Busca en el catálogo y devuelve las coincidencias ordenadas: primero las más
 * exactas, luego por tipo y, por último, por texto.
 */
export function searchCatalog(
	catalog: readonly DictionaryEntry[],
	rawQuery: string,
	limit: number = SEARCH_RESULT_LIMIT,
): SearchMatch[] {
	const query = normalizeTerm(rawQuery);

	if (query === '' || limit <= 0) {
		return [];
	}

	const queries = [query];
	const kana = romajiToHiragana(query);

	if (kana && kana !== query) {
		const normalizedKana = normalizeTerm(kana);

		if (normalizedKana !== query) {
			queries.push(normalizedKana);
		}
	}

	return catalog
		.map((entry) => matchEntry(entry, queries))
		.filter((match): match is SearchMatch => match !== null)
		.sort(
			(a, b) =>
				a.score - b.score ||
				TYPE_PRIORITY[a.entry.itemType] - TYPE_PRIORITY[b.entry.itemType] ||
				a.entry.label.localeCompare(b.entry.label, 'ja'),
		)
		.slice(0, limit);
}

/** Agrupa las coincidencias por tipo, en el orden de presentación. */
export function groupMatches(
	matches: readonly SearchMatch[],
	perGroupLimit: number = SEARCH_GROUP_LIMIT,
): SearchGroup[] {
	const groups: SearchGroup[] = [];

	for (const itemType of SEARCH_GROUP_ORDER) {
		const group = matches
			.filter((match) => match.entry.itemType === itemType)
			.slice(0, perGroupLimit);

		if (group.length === 0) {
			continue;
		}

		groups.push({
			itemType,
			label: SEARCH_GROUP_LABELS[itemType],
			matches: group,
		});
	}

	return groups;
}

/** Recorta un texto largo para listados. */
export function truncate(value: string, max: number): string {
	if (value.length <= max) {
		return value;
	}

	return `${value.slice(0, max - 1).trimEnd()}…`;
}

/** Etiqueta del tipo de elemento, para el detalle. */
export function itemTypeLabel(itemType: LearningItemType): string {
	return LEARNING_ITEM_LABELS[itemType];
}
