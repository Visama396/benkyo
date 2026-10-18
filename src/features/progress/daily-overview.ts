/**
 * Resumen del día para la página «Hoy»: cuánto se ha repasado frente al
 * objetivo diario.
 *
 * Es lógica pura, para poder probarla sin base de datos.
 */

/** Objetivo diario por defecto, cuando el perfil todavía no existe. */
export const DEFAULT_DAILY_GOAL = 20;

export interface DailyProgress {
	reviewed: number;
	goal: number;
	remaining: number;
	/** Fracción completada, entre 0 y 1. */
	ratio: number;
	/** Si ya se ha alcanzado el objetivo. */
	achieved: boolean;
}

/** Medianoche local del día de `now`. */
export function startOfDay(now: Date): Date {
	const start = new Date(now);
	start.setHours(0, 0, 0, 0);
	return start;
}

function toCount(value: number): number {
	if (!Number.isFinite(value) || value < 0) {
		return 0;
	}

	return Math.floor(value);
}

/** Progreso del día: repasos hechos, objetivo y cuánto queda. */
export function dailyProgress(reviewed: number, goal: number): DailyProgress {
	const safeReviewed = toCount(reviewed);
	const safeGoal = toCount(goal);
	const achieved = safeReviewed >= safeGoal;

	return {
		reviewed: safeReviewed,
		goal: safeGoal,
		remaining: Math.max(0, safeGoal - safeReviewed),
		ratio: safeGoal === 0 ? 1 : Math.min(1, safeReviewed / safeGoal),
		achieved,
	};
}
