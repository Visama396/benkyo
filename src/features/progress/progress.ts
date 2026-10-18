/**
 * Resumen del progreso: actividad diaria, repasos, errores frecuentes, avance
 * por tipo de contenido y lecciones completadas.
 *
 * La agregación es lógica pura (para probarla con datos fijos); el acceso a
 * datos se inyecta mediante `ProgressStore`.
 */
import {
	LEARNING_ITEM_LABELS,
	type LearningItemType,
} from '../../domain/learning/learning-items';
import { Rating, State, type Grade } from '../../domain/scheduling/fsrs';
import { startOfDay } from './daily-overview';

/** Un repaso ya registrado, con lo justo para agregarlo. */
export interface ReviewRecord {
	reviewedAt: Date;
	rating: Grade;
	prompt: string;
	itemType: LearningItemType;
}

/** Una tarjeta del usuario y su estado FSRS. */
export interface CardRecord {
	itemType: LearningItemType;
	state: number;
}

/** Lecciones completadas sobre las publicadas. */
export interface LessonCounts {
	completed: number;
	total: number;
}

/**
 * Puerto de acceso a datos. Lo implementa `src/lib/supabase/progress.ts` y lo
 * sustituyen las pruebas por un doble en memoria.
 */
export interface ProgressStore {
	listReviewsSince(since: Date): Promise<ReviewRecord[]>;
	listCards(): Promise<CardRecord[]>;
	getLessonCounts(): Promise<LessonCounts>;
}

/** Un día de la serie de actividad. */
export interface ActivityDay {
	/** Clave local del día, `YYYY-MM-DD`. */
	key: string;
	count: number;
}

/** Un elemento que se falla a menudo. */
export interface MistakeEntry {
	prompt: string;
	itemType: LearningItemType;
	count: number;
}

/** Avance del usuario en un tipo de contenido. */
export interface TypeProgress {
	itemType: LearningItemType;
	label: string;
	total: number;
	/** Tarjetas consolidadas (estado Repaso). */
	mature: number;
	/** Tarjetas todavía en aprendizaje. */
	learning: number;
}

export interface ProgressSummary {
	activity: ActivityDay[];
	todayCount: number;
	weekCount: number;
	/** Repasos dentro del periodo consultado. */
	reviewsInPeriod: number;
	totalCards: number;
	mistakes: MistakeEntry[];
	byType: TypeProgress[];
	lessons: LessonCounts;
}

/** Días que se dibujan en la serie de actividad. */
export const DEFAULT_ACTIVITY_DAYS = 14;

/** Clave local del día, `YYYY-MM-DD`. */
export function dayKey(date: Date): string {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const day = String(date.getDate()).padStart(2, '0');

	return `${year}-${month}-${day}`;
}

/** Una tarjeta está consolidada cuando ha entrado en la fase de repaso. */
function isMature(state: number): boolean {
	return state === State.Review;
}

/**
 * Serie de los últimos `days` días, del más antiguo al más reciente, con los
 * días sin repasos a cero para que la gráfica no tenga huecos.
 */
export function activitySeries(
	reviews: readonly ReviewRecord[],
	days: number,
	now: Date,
): ActivityDay[] {
	if (days <= 0) {
		return [];
	}

	const counts = new Map<string, number>();

	for (const review of reviews) {
		const key = dayKey(review.reviewedAt);
		counts.set(key, (counts.get(key) ?? 0) + 1);
	}

	const series: ActivityDay[] = [];

	for (let offset = days - 1; offset >= 0; offset -= 1) {
		const date = new Date(now);
		date.setDate(date.getDate() - offset);
		const key = dayKey(date);
		series.push({ key, count: counts.get(key) ?? 0 });
	}

	return series;
}

/** Cuántos repasos hay desde una fecha. */
export function countSince(
	reviews: readonly ReviewRecord[],
	since: Date,
): number {
	const threshold = since.getTime();

	return reviews.filter((review) => review.reviewedAt.getTime() >= threshold)
		.length;
}

/** Los elementos que más veces se han fallado (calificación «otra vez»). */
export function frequentMistakes(
	reviews: readonly ReviewRecord[],
	limit: number,
): MistakeEntry[] {
	if (limit <= 0) {
		return [];
	}

	const entries = new Map<string, MistakeEntry>();

	for (const review of reviews) {
		if (review.rating !== Rating.Again) {
			continue;
		}

		const existing = entries.get(review.prompt);

		if (existing) {
			existing.count += 1;
		} else {
			entries.set(review.prompt, {
				prompt: review.prompt,
				itemType: review.itemType,
				count: 1,
			});
		}
	}

	return [...entries.values()]
		.sort((a, b) => b.count - a.count || a.prompt.localeCompare(b.prompt, 'es'))
		.slice(0, limit);
}

/** Avance por tipo de contenido, de más a menos tarjetas. */
export function progressByType(cards: readonly CardRecord[]): TypeProgress[] {
	const byType = new Map<LearningItemType, TypeProgress>();

	for (const card of cards) {
		const entry = byType.get(card.itemType) ?? {
			itemType: card.itemType,
			label: LEARNING_ITEM_LABELS[card.itemType],
			total: 0,
			mature: 0,
			learning: 0,
		};

		entry.total += 1;

		if (isMature(card.state)) {
			entry.mature += 1;
		} else {
			entry.learning += 1;
		}

		byType.set(card.itemType, entry);
	}

	return [...byType.values()].sort(
		(a, b) => b.total - a.total || a.label.localeCompare(b.label, 'es'),
	);
}

export interface BuildSummaryOptions {
	reviews: ReviewRecord[];
	cards: CardRecord[];
	lessons: LessonCounts;
	now: Date;
	/** Cuántos errores frecuentes se listan. */
	mistakeLimit: number;
	activityDays?: number;
}

/** Reúne el resumen que muestra la página de progreso. */
export function buildProgressSummary({
	reviews,
	cards,
	lessons,
	now,
	mistakeLimit,
	activityDays = DEFAULT_ACTIVITY_DAYS,
}: BuildSummaryOptions): ProgressSummary {
	const start = startOfDay(now);
	const weekStart = new Date(start);
	weekStart.setDate(weekStart.getDate() - 6);

	return {
		activity: activitySeries(reviews, activityDays, now),
		todayCount: countSince(reviews, start),
		weekCount: countSince(reviews, weekStart),
		reviewsInPeriod: reviews.length,
		totalCards: cards.length,
		mistakes: frequentMistakes(reviews, mistakeLimit),
		byType: progressByType(cards),
		lessons,
	};
}
