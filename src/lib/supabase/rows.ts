/**
 * Utilidades para interpretar las respuestas de PostgREST.
 *
 * Dos cosas se repiten en varias consultas: PostgREST devuelve un objeto o un
 * array según cómo detecte la relación, y el contenido de un elemento de
 * aprendizaje vive en una tabla u otra según su tipo. Ambas viven aquí.
 */

/** Toma el primer valor cuando una relación puede venir como objeto o array. */
export function firstOf<T>(value: T | T[] | null | undefined): T | null {
	if (Array.isArray(value)) {
		return value[0] ?? null;
	}

	return value ?? null;
}

/** Elemento de aprendizaje con lo mínimo para representarlo por texto. */
export interface RawLearningItem {
	item_type: string;
	vocabulary?: { written_form: string } | { written_form: string }[] | null;
	kana?: { character: string } | { character: string }[] | null;
	kanji?: { character: string } | { character: string }[] | null;
	grammar_points?: { title: string } | { title: string }[] | null;
}

/** Texto que representa un elemento en listas e historial, sea del tipo que sea. */
export function learningItemPrompt(item: RawLearningItem): string | null {
	const vocabulary = firstOf(item.vocabulary ?? null);
	if (vocabulary) {
		return vocabulary.written_form;
	}

	const kana = firstOf(item.kana ?? null);
	if (kana) {
		return kana.character;
	}

	const kanji = firstOf(item.kanji ?? null);
	if (kanji) {
		return kanji.character;
	}

	const grammar = firstOf(item.grammar_points ?? null);
	if (grammar) {
		return grammar.title;
	}

	return null;
}
