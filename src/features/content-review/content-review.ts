/**
 * Revisión editorial del contenido.
 *
 * El contenido nace en `draft` y pasa a `reviewed` cuando se valida. Esta
 * pantalla no lo escribe: solo lo presenta agrupado y señala qué queda
 * pendiente, para revisarlo con comodidad desde la aplicación. El cambio de
 * estado se sigue haciendo en el SQL Editor (el cliente no escribe contenido).
 *
 * La agregación y el filtrado son lógica pura, para probarlos con datos fijos.
 */
import type { LearningItemType } from '../../domain/learning/learning-items';

/** Estado editorial de una fila de contenido. */
export type ReviewStatus = 'draft' | 'reviewed';

/**
 * Qué se revisa. Las frases de ejemplo y los textos de lectura no son
 * elementos de aprendizaje.
 */
export type ReviewKind = LearningItemType | 'example' | 'reading';

/** Nombre visible de cada grupo (en plural). */
export const REVIEW_KIND_LABELS: Record<ReviewKind, string> = {
	kana: 'Kana',
	kanji: 'Kanji',
	vocabulary: 'Vocabulario',
	grammar: 'Gramática',
	example: 'Frases de ejemplo',
	reading: 'Lectura',
};

/** Orden en el que se muestran los grupos. */
export const REVIEW_KIND_ORDER: ReviewKind[] = [
	'kana',
	'kanji',
	'vocabulary',
	'grammar',
	'example',
	'reading',
];

/** Una fila de contenido lista para revisar. */
export interface ReviewItem {
	id: string;
	kind: ReviewKind;
	/** Texto principal: el carácter, la palabra, el título o la frase. */
	label: string;
	/** Lectura, patrón o transcripción, si procede. */
	reading: string | null;
	/** Significado, explicación o traducción, si procede. */
	meaning: string | null;
	/** Datos adicionales que conviene comprobar. */
	extras: { label: string; value: string }[];
	status: ReviewStatus;
}

/**
 * Puerto de acceso a datos. Lo implementa `src/lib/supabase/content-review.ts`.
 */
export interface ContentReviewStore {
	listItems(): Promise<ReviewItem[]>;
}

/** Recuento por estado. */
export interface ReviewCount {
	total: number;
	draft: number;
	reviewed: number;
}

/** Recuento de un grupo. */
export interface ReviewKindCount extends ReviewCount {
	kind: ReviewKind;
	label: string;
}

/** Cuántos elementos hay en cada estado. */
export function countByStatus(items: readonly ReviewItem[]): ReviewCount {
	let draft = 0;

	for (const item of items) {
		if (item.status === 'draft') {
			draft += 1;
		}
	}

	return { total: items.length, draft, reviewed: items.length - draft };
}

/** Filtra por estado; `'all'` no filtra. */
export function filterByStatus(
	items: readonly ReviewItem[],
	status: ReviewStatus | 'all',
): ReviewItem[] {
	if (status === 'all') {
		return [...items];
	}

	return items.filter((item) => item.status === status);
}

/** Agrupa por tipo, en el orden de presentación, con su recuento. */
export function groupByKind(items: readonly ReviewItem[]): Array<{
	kind: ReviewKind;
	label: string;
	items: ReviewItem[];
	count: ReviewCount;
}> {
	const groups: Array<{
		kind: ReviewKind;
		label: string;
		items: ReviewItem[];
		count: ReviewCount;
	}> = [];

	for (const kind of REVIEW_KIND_ORDER) {
		const group = items.filter((item) => item.kind === kind);

		if (group.length === 0) {
			continue;
		}

		groups.push({
			kind,
			label: REVIEW_KIND_LABELS[kind],
			items: group,
			count: countByStatus(group),
		});
	}

	return groups;
}

/** Recuento por tipo, útil para el resumen de la cabecera. */
export function summarizeByKind(
	items: readonly ReviewItem[],
): ReviewKindCount[] {
	return REVIEW_KIND_ORDER.map((kind) => ({
		kind,
		label: REVIEW_KIND_LABELS[kind],
		...countByStatus(items.filter((item) => item.kind === kind)),
	})).filter((entry) => entry.total > 0);
}

/** Valida el estado que llega de la base de datos. */
export function toReviewStatus(value: unknown): ReviewStatus {
	return value === 'reviewed' ? 'reviewed' : 'draft';
}
