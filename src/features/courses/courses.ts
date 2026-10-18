/**
 * Cursos y lecciones: qué se puede estudiar, en qué orden y por dónde va el
 * usuario.
 *
 * Como en el resto del proyecto, la lógica de presentación vive aquí (pura y
 * comprobable) y el acceso a datos se inyecta mediante `CourseStore`.
 */
import type { LearningItemType } from '../../domain/learning/learning-items';

/** Estado de una lección para el usuario. */
export type LessonStatus = 'not_started' | 'in_progress' | 'completed';

/** Cómo se presenta un elemento dentro de una lección. */
export type PresentationType = 'explanation' | 'vocabulary' | 'review';

/** Una lección dentro del índice del curso. */
export interface LessonSummary {
	id: string;
	slug: string;
	title: string;
	description: string | null;
	status: LessonStatus;
	/** Cuántos elementos enseña la lección. */
	itemCount: number;
}

/** Un curso con sus lecciones, listo para mostrar. */
export interface CourseSummary {
	id: string;
	slug: string;
	title: string;
	description: string | null;
	level: string | null;
	lessons: LessonSummary[];
}

/** Una frase de ejemplo con su lectura y su traducción. */
export interface LessonExample {
	japanese: string;
	reading: string | null;
	translation: string;
}

/** Una lectura de kanji con su tipo. */
export interface KanjiReading {
	reading: string;
	type: 'on' | 'kun';
}

/** Un elemento de aprendizaje presentado dentro de una lección. */
export interface LessonItem {
	id: string;
	learningItemId: string;
	itemType: LearningItemType;
	presentationType: PresentationType;
	/** Forma principal: el carácter, la palabra o el título. */
	prompt: string;
	/** Lectura o patrón, si procede. */
	reading: string | null;
	/** Significado, traducción o explicación. */
	answer: string | null;
	/** Dato adicional: el patrón de una estructura gramatical, por ejemplo. */
	extra: string | null;
	/** Fila del gojūon, si es un kana (a, ka, sa…). Sirve para la cuadrícula. */
	rowGroup: string | null;
	/** Lecturas del kanji, si es un kanji. */
	readings: KanjiReading[];
	examples: LessonExample[];
}

/** Una lección con todo su contenido. */
export interface LessonDetail {
	id: string;
	slug: string;
	title: string;
	description: string | null;
	status: LessonStatus;
	course: { slug: string; title: string };
	items: LessonItem[];
}

/**
 * Puerto de acceso a datos. Lo implementa `src/lib/supabase/courses.ts` y lo
 * sustituyen las pruebas por un doble en memoria.
 */
export interface CourseStore {
	listCourses(): Promise<CourseSummary[]>;
	getLesson(
		courseSlug: string,
		lessonSlug: string,
	): Promise<LessonDetail | null>;
	/** Marca la lección como empezada. Idempotente. */
	startLesson(lessonId: string): Promise<void>;
	/** Completa la lección y devuelve cuántas tarjetas nuevas creó. */
	completeLesson(lessonId: string): Promise<number>;
}

/** Cuántas lecciones del curso están completadas. */
export function courseProgress(course: CourseSummary): {
	completed: number;
	total: number;
} {
	return {
		completed: course.lessons.filter((lesson) => lesson.status === 'completed')
			.length,
		total: course.lessons.length,
	};
}

/**
 * La siguiente lección por la que continuar: la primera que no esté completada,
 * recorriendo los cursos y sus lecciones en orden.
 *
 * Si no se ha empezado nada, es la primera lección del primer curso; si todo
 * está completado, no hay ninguna.
 */
export function findNextLesson(
	courses: CourseSummary[],
): { course: CourseSummary; lesson: LessonSummary } | null {
	for (const course of courses) {
		for (const lesson of course.lessons) {
			if (lesson.status !== 'completed') {
				return { course, lesson };
			}
		}
	}

	return null;
}

/** Ruta del índice de cursos. */
export const COURSES_HREF = '/courses';

/** Ruta de una lección concreta. */
export function lessonHref(courseSlug: string, lessonSlug: string): string {
	return `${COURSES_HREF}/${courseSlug}/${lessonSlug}`;
}
