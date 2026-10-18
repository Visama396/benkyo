/**
 * Ejercicios de una lección: qué preguntas hay y cómo se responde.
 *
 * Como en el resto del proyecto, la lógica vive aquí (pura y comprobable) y el
 * acceso a datos se inyecta mediante `ExerciseStore`.
 */
import type { LearningItemType } from '../../domain/learning/learning-items';
import {
	isChosenOptionCorrect,
	isTextAnswerCorrect,
	type ExerciseType,
} from '../../domain/exercises/exercises';

/** Una opción de un ejercicio de opción múltiple. */
export interface ExerciseOption {
	id: string;
	text: string;
	isCorrect: boolean;
}

/** Un ejercicio listo para responder. */
export interface Exercise {
	id: string;
	exerciseType: ExerciseType;
	prompt: string;
	/** Tipo del elemento que practica, si apunta a uno. */
	itemType: LearningItemType | null;
	/** Opciones; vacío en los ejercicios de escritura. */
	options: ExerciseOption[];
	/** Respuestas aceptadas; vacío en los de opción múltiple. */
	acceptedAnswers: string[];
}

/** Respuesta dada por el usuario. */
export type ExerciseAnswer =
	{ kind: 'choice'; optionId: string } | { kind: 'text'; text: string };

/**
 * Puerto de acceso a datos. Lo implementa `src/lib/supabase/exercises.ts` y lo
 * sustituyen las pruebas por un doble en memoria.
 */
export interface ExerciseStore {
	listLessonExercises(lessonId: string): Promise<Exercise[]>;
}

/** Corrige una respuesta contra su ejercicio. */
export function gradeExercise(
	exercise: Exercise,
	answer: ExerciseAnswer,
): boolean {
	if (exercise.exerciseType === 'multiple_choice') {
		return (
			answer.kind === 'choice' &&
			isChosenOptionCorrect(exercise.options, answer.optionId)
		);
	}

	return (
		answer.kind === 'text' &&
		isTextAnswerCorrect(answer.text, exercise.acceptedAnswers)
	);
}

/** Identificadores de las opciones correctas, para poder señalarlas al corregir. */
export function correctOptionIds(exercise: Exercise): string[] {
	return exercise.options
		.filter((option) => option.isCorrect)
		.map((option) => option.id);
}
