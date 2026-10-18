/**
 * Acceso a datos de los ejercicios de una lección.
 *
 * Es la implementación Supabase del puerto `ExerciseStore` de
 * `src/features/exercises/exercises.ts`. El contenido es compartido y de solo
 * lectura; las soluciones también llegan al cliente porque la corrección se hace
 * en el navegador (ver la migración de los ejercicios).
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import {
	isExerciseType,
	parseAcceptedAnswers,
} from '../../domain/exercises/exercises';
import { isLearningItemType } from '../../domain/learning/learning-items';
import type {
	Exercise,
	ExerciseOption,
	ExerciseStore,
} from '../../features/exercises/exercises';
import { getSupabaseBrowserClient } from './client';
import { firstOf } from './rows';

/** Ejercicios de una lección con sus opciones, en una sola consulta. */
const EXERCISE_SELECT = `
	id,
	exercise_type,
	prompt,
	answer_config,
	learning_items ( item_type ),
	exercise_options ( id, option_text, is_correct, sort_order )
`;

interface RawOption {
	id: string;
	option_text: string;
	is_correct: boolean;
	sort_order: number;
}

interface RawExerciseRow {
	id: string;
	exercise_type: string;
	prompt: string;
	answer_config: unknown;
	learning_items: { item_type: string } | { item_type: string }[] | null;
	exercise_options: RawOption[] | null;
}

function toExercise(row: RawExerciseRow): Exercise | null {
	if (!isExerciseType(row.exercise_type)) {
		return null;
	}

	const item = firstOf(row.learning_items);
	const itemType =
		item && isLearningItemType(item.item_type) ? item.item_type : null;

	const options: ExerciseOption[] = (row.exercise_options ?? [])
		.slice()
		.sort((a, b) => a.sort_order - b.sort_order)
		.map((option) => ({
			id: option.id,
			text: option.option_text,
			isCorrect: option.is_correct,
		}));

	return {
		id: row.id,
		exerciseType: row.exercise_type,
		prompt: row.prompt,
		itemType,
		options,
		acceptedAnswers: parseAcceptedAnswers(row.answer_config),
	};
}

function firstError(error: { message: string } | null): never | void {
	if (error) {
		throw new Error(error.message);
	}
}

/** Crea la implementación sobre un cliente concreto (por defecto, el del navegador). */
export function createSupabaseExerciseStore(
	client?: SupabaseClient,
): ExerciseStore {
	const supabase = client ?? getSupabaseBrowserClient();

	return {
		async listLessonExercises(lessonId) {
			const { data, error } = await supabase
				.from('exercises')
				.select(EXERCISE_SELECT)
				.eq('lesson_id', lessonId)
				.order('sort_order', { ascending: true });

			firstError(error);

			return ((data ?? []) as unknown as RawExerciseRow[])
				.map(toExercise)
				.filter((exercise): exercise is Exercise => exercise !== null);
		},
	};
}

let defaultStore: ExerciseStore | undefined;

/**
 * Implementación por defecto, sobre el cliente del navegador. Se crea al primer
 * uso, para poder importarse durante la renderización en servidor.
 */
export function getExerciseStore(): ExerciseStore {
	defaultStore ??= createSupabaseExerciseStore();
	return defaultStore;
}
