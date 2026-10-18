/**
 * Tipos de elemento de aprendizaje.
 *
 * Ver la sección «Modelo de datos» del documento de dirección: `learning_items.item_type`
 * es un valor controlado, y las tablas de detalle (`vocabulary`, `kanji`, `grammar_points`)
 * hacen referencia a `learning_items`.
 */
export const LEARNING_ITEM_TYPES = [
	'kana',
	'vocabulary',
	'kanji',
	'grammar',
] as const;

export type LearningItemType = (typeof LEARNING_ITEM_TYPES)[number];

/** Nombre visible de cada tipo, para la interfaz (en español). */
export const LEARNING_ITEM_LABELS: Record<LearningItemType, string> = {
	kana: 'kana',
	vocabulary: 'palabra',
	kanji: 'kanji',
	grammar: 'gramática',
};

/**
 * Comprueba si un valor desconocido es un tipo de elemento de aprendizaje válido.
 * Se usa en los límites de la aplicación, donde los datos no están tipados todavía.
 */
export function isLearningItemType(value: unknown): value is LearningItemType {
	return (
		typeof value === 'string' &&
		(LEARNING_ITEM_TYPES as readonly string[]).includes(value)
	);
}
