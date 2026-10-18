/**
 * Reglas de los ejercicios: qué formas de responder existen y cómo se corrigen.
 *
 * Es lógica pura (sin React ni Supabase) para poder probarla con casos fijos.
 * La corrección se hace en el navegador porque el contenido es propio; antes de
 * publicarlo para otras personas habrá que moverla al servidor (ver la migración
 * `20261018100000_create_exercise_tables.sql`).
 */

/** Formas de responder un ejercicio. */
export const EXERCISE_TYPES = ['multiple_choice', 'text_input'] as const;

export type ExerciseType = (typeof EXERCISE_TYPES)[number];

/** Instrucción breve de cada forma de responder, para la interfaz. */
export const EXERCISE_TYPE_LABELS: Record<ExerciseType, string> = {
	multiple_choice: 'Elige la opción correcta',
	text_input: 'Escribe la respuesta',
};

/** Comprueba si un valor desconocido es una forma de responder válida. */
export function isExerciseType(value: unknown): value is ExerciseType {
	return (
		typeof value === 'string' &&
		(EXERCISE_TYPES as readonly string[]).includes(value)
	);
}

/**
 * Normaliza una respuesta escrita para compararla: quita los acentos, ignora
 * mayúsculas y unifica los espacios. Así «El  Libro» y «el libro» coinciden.
 */
export function normalizeAnswer(value: string): string {
	return value
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/\s+/g, ' ')
		.trim();
}

/**
 * Respuestas aceptadas de un ejercicio de escritura, a partir de su
 * `answer_config`. Tolera que la configuración falte o tenga otra forma.
 */
export function parseAcceptedAnswers(config: unknown): string[] {
	if (!config || typeof config !== 'object') {
		return [];
	}

	const accept = (config as { accept?: unknown }).accept;

	if (!Array.isArray(accept)) {
		return [];
	}

	return accept.filter(
		(value): value is string =>
			typeof value === 'string' && value.trim() !== '',
	);
}

/** ¿La respuesta escrita coincide con alguna de las aceptadas? */
export function isTextAnswerCorrect(
	answer: string,
	accepted: readonly string[],
): boolean {
	const normalized = normalizeAnswer(answer);

	if (normalized === '') {
		return false;
	}

	return accepted.some(
		(candidate) => normalizeAnswer(candidate) === normalized,
	);
}

/**
 * ¿La opción elegida es correcta? Solo cuenta si la opción pertenece al
 * ejercicio y está marcada como correcta.
 */
export function isChosenOptionCorrect(
	options: readonly { id: string; isCorrect: boolean }[],
	optionId: string,
): boolean {
	return options.some((option) => option.id === optionId && option.isCorrect);
}
