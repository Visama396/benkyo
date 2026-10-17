/**
 * Programación de repetición espaciada con FSRS.
 *
 * El algoritmo lo implementa `ts-fsrs` (MIT, de la propia organización
 * open-spaced-repetition); aquí solo se envuelve para:
 *
 * - Traducir entre su `Card` y el estado plano que se guarda en la base de datos.
 * - Fijar un único programador con los parámetros por defecto.
 * - Ofrecer las operaciones que necesita la aplicación: tarjeta vacía, ¿vence?,
 *   programar tras una calificación y previsualizar las cuatro salidas.
 *
 * Este módulo es puro: no toca React ni Supabase, así que se prueba con fechas
 * fijas.
 */
import {
	FSRSVersion,
	Rating,
	State,
	createEmptyCard,
	fsrs,
	type Card,
	type Grade,
} from 'ts-fsrs';

export { Rating, State };
export type { Grade };

/**
 * Identificación de la versión del algoritmo, para poder auditar con qué se
 * programó cada tarjeta. `FSRSVersion` viene de la propia librería, así que no
 * se queda obsoleta al actualizar la dependencia.
 */
export const ALGORITHM_VERSION = `ts-fsrs (${FSRSVersion})`;

/** Calificaciones admitidas, en el orden en que se muestran. */
export const SUPPORTED_GRADES: readonly Grade[] = [
	Rating.Again,
	Rating.Hard,
	Rating.Good,
	Rating.Easy,
];

/** Etiquetas en español de cada calificación. */
export const GRADE_LABELS: Record<Grade, string> = {
	[Rating.Again]: 'Otra vez',
	[Rating.Hard]: 'Difícil',
	[Rating.Good]: 'Bien',
	[Rating.Easy]: 'Fácil',
};

/**
 * Estado de una tarjeta tal y como se guarda en `review_cards`.
 * Es la traducción plana de `Card` de `ts-fsrs` (nombres en camelCase).
 */
export interface CardState {
	due: Date;
	stability: number;
	difficulty: number;
	elapsedDays: number;
	scheduledDays: number;
	learningSteps: number;
	reps: number;
	lapses: number;
	state: State;
	lastReview: Date | null;
}

/** Un solo programador: los parámetros por defecto (FSRS-6, retención 0,9). */
const scheduler = fsrs();

function toFsrsCard(card: CardState): Card {
	return {
		due: card.due,
		stability: card.stability,
		difficulty: card.difficulty,
		elapsed_days: card.elapsedDays,
		scheduled_days: card.scheduledDays,
		learning_steps: card.learningSteps,
		reps: card.reps,
		lapses: card.lapses,
		state: card.state,
		last_review: card.lastReview ?? undefined,
	};
}

function fromFsrsCard(card: Card): CardState {
	return {
		due: card.due,
		stability: card.stability,
		difficulty: card.difficulty,
		elapsedDays: card.elapsed_days,
		scheduledDays: card.scheduled_days,
		learningSteps: card.learning_steps,
		reps: card.reps,
		lapses: card.lapses,
		state: card.state,
		lastReview: card.last_review ?? null,
	};
}

/** Estado de una tarjeta que nunca se ha repasado. */
export function newCardState(now: Date): CardState {
	return fromFsrsCard(createEmptyCard(now));
}

/** Una tarjeta vence cuando su fecha de próximo repaso ya ha llegado. */
export function isDue(card: CardState, now: Date): boolean {
	return card.due.getTime() <= now.getTime();
}

/** Estado siguiente de la tarjeta tras calificar el recuerdo. */
export function scheduleCard(
	card: CardState,
	grade: Grade,
	now: Date,
): CardState {
	return fromFsrsCard(scheduler.next(toFsrsCard(card), now, grade).card);
}

/** Estado siguiente para cada una de las cuatro calificaciones. */
export function previewSchedule(
	card: CardState,
	now: Date,
): Record<Grade, CardState> {
	const preview = scheduler.repeat(toFsrsCard(card), now);

	return {
		[Rating.Again]: fromFsrsCard(preview[Rating.Again].card),
		[Rating.Hard]: fromFsrsCard(preview[Rating.Hard].card),
		[Rating.Good]: fromFsrsCard(preview[Rating.Good].card),
		[Rating.Easy]: fromFsrsCard(preview[Rating.Easy].card),
	};
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function plural(count: number, one: string, many: string): string {
	return count === 1 ? `1 ${one}` : `${count} ${many}`;
}

/**
 * Duración legible entre dos fechas («10 min», «8 días»). Se usa para
 * previsualizar el próximo repaso en los botones de calificación.
 */
export function formatInterval(from: Date, to: Date): string {
	const ms = to.getTime() - from.getTime();

	if (ms <= 0) {
		return 'ahora mismo';
	}

	if (ms < HOUR) {
		return plural(Math.max(1, Math.round(ms / MINUTE)), 'min', 'min');
	}

	if (ms < DAY) {
		return plural(Math.round(ms / HOUR), 'h', 'h');
	}

	const days = Math.round(ms / DAY);

	if (days < 30) {
		return plural(days, 'día', 'días');
	}

	const months = Math.round(days / 30);

	if (months < 12) {
		return plural(months, 'mes', 'meses');
	}

	return plural(Math.round(days / 365), 'año', 'años');
}
