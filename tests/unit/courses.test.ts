import { describe, expect, it } from 'vitest';

import {
	courseProgress,
	findNextLesson,
	lessonHref,
	type CourseSummary,
	type LessonStatus,
	type LessonSummary,
} from '../../src/features/courses/courses';

function lesson(
	id: string,
	status: LessonStatus = 'not_started',
): LessonSummary {
	return {
		id,
		slug: id,
		title: `Lección ${id}`,
		description: null,
		status,
		itemCount: 0,
	};
}

function course(id: string, lessons: LessonSummary[]): CourseSummary {
	return {
		id,
		slug: id,
		title: `Curso ${id}`,
		description: null,
		level: 'N5',
		lessons,
	};
}

describe('courseProgress', () => {
	it('cuenta las lecciones completadas sobre el total', () => {
		const value = courseProgress(
			course('a', [
				lesson('1', 'completed'),
				lesson('2', 'in_progress'),
				lesson('3'),
			]),
		);

		expect(value).toEqual({ completed: 1, total: 3 });
	});

	it('devuelve cero de cero en un curso sin lecciones', () => {
		expect(courseProgress(course('a', []))).toEqual({
			completed: 0,
			total: 0,
		});
	});
});

describe('findNextLesson', () => {
	it('devuelve la primera lección sin empezar', () => {
		const first = lesson('1');
		const next = findNextLesson([course('a', [first, lesson('2')])]);

		expect(next?.lesson).toBe(first);
	});

	it('salta las lecciones completadas', () => {
		const target = lesson('2', 'in_progress');
		const courses = [
			course('a', [lesson('1', 'completed'), target, lesson('3')]),
		];

		expect(findNextLesson(courses)?.lesson).toBe(target);
	});

	it('continúa en el curso siguiente cuando el primero ha terminado', () => {
		const target = lesson('b1');
		const courses = [
			course('a', [lesson('a1', 'completed')]),
			course('b', [target]),
		];

		expect(findNextLesson(courses)?.course.slug).toBe('b');
		expect(findNextLesson(courses)?.lesson).toBe(target);
	});

	it('devuelve null cuando todo está completado', () => {
		const courses = [course('a', [lesson('1', 'completed')])];

		expect(findNextLesson(courses)).toBeNull();
	});

	it('devuelve null sin cursos', () => {
		expect(findNextLesson([])).toBeNull();
	});
});

describe('lessonHref', () => {
	it('compone la ruta de la lección', () => {
		expect(lessonHref('japones-desde-cero', 'hiragana-1')).toBe(
			'/courses/japones-desde-cero/hiragana-1',
		);
	});
});
