/**
 * Tipos de elemento de aprendizaje.
 *
 * Ver la sección «Modelo de datos» del documento de dirección: `learning_items.item_type`
 * es un valor controlado, y las tablas de detalle (`vocabulary`, `kanji`, `grammar_points`)
 * hacen referencia a `learning_items`.
 */
export const LEARNING_ITEM_TYPES = ['vocabulary', 'kanji', 'grammar'] as const;

export type LearningItemType = (typeof LEARNING_ITEM_TYPES)[number];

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
