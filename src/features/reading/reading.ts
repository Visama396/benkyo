/**
 * Lectura graduada: textos, frases y tokens.
 *
 * Igual que en el resto del proyecto, la lógica de presentación vive aquí y el
 * acceso a datos se inyecta mediante `ReadingStore`. Un texto se compone de
 * frases y cada frase de tokens: así se puede pintar el furigana por palabra y
 * abrir el detalle de una palabra sin salir de la lectura.
 */

/** Un trozo de frase: una palabra, una partícula o un signo. */
export interface ReadingToken {
	id: string;
	/** Lo que se ve en la frase. Puede ser una forma conjugada. */
	surface: string;
	/** Lectura para el furigana. En las partículas, la lectura real (は → わ). */
	reading: string | null;
	/** Significado o explicación breve. */
	meaning: string | null;
	/** Elemento del diccionario detrás del token, si lo hay. */
	learningItemId: string | null;
}

/** Una frase del texto, con su traducción y sus tokens. */
export interface ReadingSentence {
	id: string;
	japanese: string;
	translation: string;
	reading: string | null;
	tokens: ReadingToken[];
}

/** Un texto en el índice de lectura. */
export interface ReadingTextSummary {
	id: string;
	slug: string;
	title: string;
	description: string | null;
	level: number | null;
}

/** Un texto con todas sus frases. */
export interface ReadingTextDetail {
	id: string;
	slug: string;
	title: string;
	description: string | null;
	level: number | null;
	sentences: ReadingSentence[];
}

/**
 * Puerto de acceso a datos. Lo implementa `src/lib/supabase/reading.ts` y lo
 * sustituyen las pruebas por un doble en memoria.
 */
export interface ReadingStore {
	listTexts(): Promise<ReadingTextSummary[]>;
	getText(slug: string): Promise<ReadingTextDetail | null>;
	/** Añade al estudio el elemento detrás de un token. Idempotente. */
	addToStudy(learningItemId: string): Promise<void>;
}

/** Ruta del índice de lectura. */
export const READING_HREF = '/reading';

/** Ruta de un texto concreto. */
export function readingHref(slug: string): string {
	return `${READING_HREF}/${slug}`;
}

/** Nombre visible del nivel JLPT. */
export function levelLabel(level: number | null): string | null {
	if (level === null) {
		return null;
	}

	return `N${level}`;
}

/** Un trozo de token con su lectura encima, si la lleva. */
export interface FuriganaSegment {
	text: string;
	/** Solo los kanji llevan lectura; el kana ya se lee solo. */
	reading: string | null;
}

const KANJI = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;
const KANJI_RUN = /^[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]+/;
const KANA_RUN = /^[^\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]+/;

interface TokenRun {
	text: string;
	isKanji: boolean;
}

function splitTokenRuns(surface: string): TokenRun[] {
	const runs: TokenRun[] = [];
	let rest = surface;

	while (rest !== '') {
		const isKanji = KANJI.test(rest[0]);
		const match = rest.match(isKanji ? KANJI_RUN : KANA_RUN);

		if (!match) {
			break;
		}

		runs.push({ text: match[0], isKanji });
		rest = rest.slice(match[0].length);
	}

	return runs;
}

/**
 * Reparte la lectura de un token entre sus kanji y su okurigana.
 *
 * El furigana se pinta solo sobre los kanji: en `朝ごはん` la lectura `あさ` va
 * encima de `朝`, y `ごはん` se queda sin anotación. El kana de la superficie
 * sirve de ancla para saber qué parte de la lectura corresponde a cada kanji;
 * así también se resolut con palabras como `買い物`.
 *
 * Devuelve `null` si no hay kanji que anotar o si la lectura no aporta nada.
 */
export function furiganaFor(token: ReadingToken): FuriganaSegment[] | null {
	const reading = token.reading?.trim();

	if (!reading || reading === token.surface || !KANJI.test(token.surface)) {
		return null;
	}

	const runs = splitTokenRuns(token.surface);
	const segments: FuriganaSegment[] = [];
	let cursor = 0;

	for (let index = 0; index < runs.length; index += 1) {
		const run = runs[index];

		if (!run.isKanji) {
			if (reading.startsWith(run.text, cursor)) {
				cursor += run.text.length;
			} else {
				const anchor = reading.indexOf(run.text, cursor);

				if (anchor >= cursor) {
					cursor = anchor + run.text.length;
				}
			}

			segments.push({ text: run.text, reading: null });
			continue;
		}

		const next = runs[index + 1];
		let end = reading.length;

		if (next && !next.isKanji) {
			const anchor = reading.indexOf(next.text, cursor);

			if (anchor >= cursor) {
				end = anchor;
			}
		}

		const kanjiReading = reading.slice(cursor, end);
		segments.push({
			text: run.text,
			reading: kanjiReading === '' ? null : kanjiReading,
		});
		cursor = end;
	}

	return segments.some((segment) => segment.reading !== null) ? segments : null;
}

/** Indica si al tocar el token hay algo que mostrar. */
export function tokenHasDetail(token: ReadingToken): boolean {
	return token.meaning !== null || token.learningItemId !== null;
}
