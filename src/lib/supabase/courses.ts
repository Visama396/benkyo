/**
 * Acceso a datos de cursos y lecciones.
 *
 * Es la implementación Supabase del puerto `CourseStore` de
 * `src/features/courses/courses.ts`. El contenido docente es compartido y de
 * solo lectura; el progreso es personal y se apoya en las políticas RLS.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import { isLearningItemType } from '../../domain/learning/learning-items';
import type {
	CourseStore,
	KanjiReading,
	LessonExample,
	LessonItem,
	LessonStatus,
	LessonSummary,
	PresentationType,
} from '../../features/courses/courses';
import { getSupabaseBrowserClient } from './client';

/** Elementos de una lección con su contenido, en una sola consulta. */
const LESSON_ITEM_SELECT = `
	id,
	learning_item_id,
	presentation_type,
	learning_items!inner (
		item_type,
		vocabulary (
			written_form,
			meaning_summary,
			vocabulary_readings ( reading, is_primary ),
			vocabulary_examples ( example_sentences ( japanese_text, reading_text, spanish_translation ) )
		),
		kana ( character, romaji ),
		kanji (
			character,
			meaning_summary,
			kanji_readings ( reading, reading_type, is_primary )
		),
		grammar_points (
			title,
			explanation,
			pattern,
			grammar_examples ( example_sentences ( japanese_text, reading_text, spanish_translation ) )
		)
	)
`;

interface RawReading {
	reading: string;
	is_primary: boolean;
	reading_type?: string | null;
}

interface RawExample {
	japanese_text: string;
	reading_text: string | null;
	spanish_translation: string;
}

interface RawExampleLink {
	example_sentences: RawExample | RawExample[] | null;
}

interface RawVocabulary {
	written_form: string;
	meaning_summary: string | null;
	vocabulary_readings: RawReading[] | null;
	vocabulary_examples: RawExampleLink[] | null;
}

interface RawKana {
	character: string;
	romaji: string | null;
}

interface RawKanji {
	character: string;
	meaning_summary: string | null;
	kanji_readings: RawReading[] | null;
}

interface RawGrammar {
	title: string;
	explanation: string | null;
	pattern: string | null;
	grammar_examples: RawExampleLink[] | null;
}

interface RawItem {
	item_type: string;
	vocabulary: RawVocabulary | RawVocabulary[] | null;
	kana: RawKana | RawKana[] | null;
	kanji: RawKanji | RawKanji[] | null;
	grammar_points: RawGrammar | RawGrammar[] | null;
}

interface RawLessonItemRow {
	id: string;
	learning_item_id: string;
	presentation_type: string;
	learning_items: RawItem | RawItem[] | null;
}

interface RawCourseRow {
	id: string;
	slug: string;
	title: string;
	description: string | null;
	level: string | null;
	sort_order: number;
}

interface RawLessonRow {
	id: string;
	course_id: string;
	slug: string;
	title: string;
	description: string | null;
	sort_order: number;
}

interface RawProgressRow {
	lesson_id: string;
	status: string;
}

interface RawLessonRefRow {
	id: string;
	slug: string;
	title: string;
	description: string | null;
	courses:
		{ slug: string; title: string } | { slug: string; title: string }[] | null;
}

/** PostgREST devuelve un objeto o un array según la relación; tomamos el primero. */
function firstOf<T>(value: T | T[] | null | undefined): T | null {
	if (Array.isArray(value)) {
		return value[0] ?? null;
	}

	return value ?? null;
}

function toStatus(value: string | null | undefined): LessonStatus {
	if (value === 'in_progress' || value === 'completed') {
		return value;
	}

	return 'not_started';
}

function toPresentationType(value: string): PresentationType {
	if (value === 'explanation' || value === 'review') {
		return value;
	}

	return 'vocabulary';
}

function toExamples(
	links: RawExampleLink[] | null | undefined,
): LessonExample[] {
	return (links ?? [])
		.map((link) => firstOf(link.example_sentences))
		.filter((example): example is RawExample => example !== null)
		.map((example) => ({
			japanese: example.japanese_text,
			reading: example.reading_text,
			translation: example.spanish_translation,
		}));
}

function toReadings(readings: RawReading[] | null | undefined): KanjiReading[] {
	return (readings ?? [])
		.filter(
			(reading) =>
				reading.reading_type === 'on' || reading.reading_type === 'kun',
		)
		.map((reading) => ({
			reading: reading.reading,
			type: reading.reading_type === 'on' ? 'on' : 'kun',
		}));
}

/** Construye el elemento de la lección según el tipo de contenido. */
function toLessonItem(row: RawLessonItemRow): LessonItem | null {
	const item = firstOf(row.learning_items);

	if (!item || !isLearningItemType(item.item_type)) {
		return null;
	}

	const base = {
		id: row.id,
		learningItemId: row.learning_item_id,
		itemType: item.item_type,
		presentationType: toPresentationType(row.presentation_type),
	};

	switch (item.item_type) {
		case 'vocabulary': {
			const vocabulary = firstOf(item.vocabulary);
			if (!vocabulary) {
				return null;
			}

			const readings = vocabulary.vocabulary_readings ?? [];
			const primary =
				readings.find((reading) => reading.is_primary) ?? readings[0];

			return {
				...base,
				prompt: vocabulary.written_form,
				reading: primary?.reading ?? null,
				answer: vocabulary.meaning_summary,
				extra: null,
				readings: [],
				examples: toExamples(vocabulary.vocabulary_examples),
			};
		}

		case 'kana': {
			const kana = firstOf(item.kana);
			if (!kana) {
				return null;
			}

			return {
				...base,
				prompt: kana.character,
				reading: null,
				answer: kana.romaji,
				extra: null,
				readings: [],
				examples: [],
			};
		}

		case 'kanji': {
			const kanji = firstOf(item.kanji);
			if (!kanji) {
				return null;
			}

			return {
				...base,
				prompt: kanji.character,
				reading: null,
				answer: kanji.meaning_summary,
				extra: null,
				readings: toReadings(kanji.kanji_readings),
				examples: [],
			};
		}

		case 'grammar': {
			const grammar = firstOf(item.grammar_points);
			if (!grammar) {
				return null;
			}

			return {
				...base,
				prompt: grammar.title,
				reading: null,
				answer: grammar.explanation,
				extra: grammar.pattern,
				readings: [],
				examples: toExamples(grammar.grammar_examples),
			};
		}
	}
}

function firstError(error: { message: string } | null): never | void {
	if (error) {
		throw new Error(error.message);
	}
}

/** Crea la implementación sobre un cliente concreto (por defecto, el del navegador). */
export function createSupabaseCourseStore(
	client?: SupabaseClient,
): CourseStore {
	const supabase = client ?? getSupabaseBrowserClient();

	return {
		async listCourses() {
			const [coursesResult, lessonsResult, progressResult, itemsResult] =
				await Promise.all([
					supabase
						.from('courses')
						.select('id, slug, title, description, level, sort_order')
						.eq('published', true)
						.order('sort_order', { ascending: true }),
					supabase
						.from('lessons')
						.select('id, course_id, slug, title, description, sort_order')
						.eq('published', true)
						.order('sort_order', { ascending: true }),
					supabase.from('lesson_progress').select('lesson_id, status'),
					supabase.from('lesson_items').select('lesson_id'),
				]);

			firstError(coursesResult.error);
			firstError(lessonsResult.error);
			firstError(progressResult.error);
			firstError(itemsResult.error);

			const statusByLesson = new Map<string, LessonStatus>();
			for (const row of (progressResult.data ?? []) as RawProgressRow[]) {
				statusByLesson.set(row.lesson_id, toStatus(row.status));
			}

			const countByLesson = new Map<string, number>();
			for (const row of (itemsResult.data ?? []) as { lesson_id: string }[]) {
				countByLesson.set(
					row.lesson_id,
					(countByLesson.get(row.lesson_id) ?? 0) + 1,
				);
			}

			const lessonsByCourse = new Map<string, LessonSummary[]>();
			for (const row of (lessonsResult.data ?? []) as RawLessonRow[]) {
				const list = lessonsByCourse.get(row.course_id) ?? [];

				list.push({
					id: row.id,
					slug: row.slug,
					title: row.title,
					description: row.description,
					status: statusByLesson.get(row.id) ?? 'not_started',
					itemCount: countByLesson.get(row.id) ?? 0,
				});

				lessonsByCourse.set(row.course_id, list);
			}

			return ((coursesResult.data ?? []) as RawCourseRow[]).map((course) => ({
				id: course.id,
				slug: course.slug,
				title: course.title,
				description: course.description,
				level: course.level,
				lessons: lessonsByCourse.get(course.id) ?? [],
			}));
		},

		async getLesson(courseSlug, lessonSlug) {
			const { data, error } = await supabase
				.from('lessons')
				.select('id, slug, title, description, courses!inner ( slug, title )')
				.eq('courses.slug', courseSlug)
				.eq('slug', lessonSlug)
				.maybeSingle();

			firstError(error);

			const lesson = data as unknown as RawLessonRefRow | null;

			if (!lesson) {
				return null;
			}

			const course = firstOf(lesson.courses);

			const [itemsResult, progressResult] = await Promise.all([
				supabase
					.from('lesson_items')
					.select(LESSON_ITEM_SELECT)
					.eq('lesson_id', lesson.id)
					.order('sort_order', { ascending: true }),
				supabase
					.from('lesson_progress')
					.select('status')
					.eq('lesson_id', lesson.id)
					.maybeSingle(),
			]);

			firstError(itemsResult.error);
			firstError(progressResult.error);

			const items = ((itemsResult.data ?? []) as unknown as RawLessonItemRow[])
				.map(toLessonItem)
				.filter((item): item is LessonItem => item !== null);

			return {
				id: lesson.id,
				slug: lesson.slug,
				title: lesson.title,
				description: lesson.description,
				status: toStatus(
					(progressResult.data as { status: string } | null)?.status,
				),
				course: {
					slug: course?.slug ?? courseSlug,
					title: course?.title ?? '',
				},
				items,
			};
		},

		async startLesson(lessonId) {
			const { error } = await supabase.rpc('benkyo_start_lesson', {
				p_lesson_id: lessonId,
			});

			firstError(error);
		},

		async completeLesson(lessonId) {
			const { data, error } = await supabase.rpc('benkyo_complete_lesson', {
				p_lesson_id: lessonId,
			});

			firstError(error);

			return typeof data === 'number' ? data : 0;
		},
	};
}

let defaultStore: CourseStore | undefined;

/**
 * Implementación por defecto, sobre el cliente del navegador.
 *
 * Se crea al primer uso y no al importar el módulo, para poder importarse
 * durante la renderización en servidor sin exigir variables de entorno.
 */
export function getCourseStore(): CourseStore {
	defaultStore ??= createSupabaseCourseStore();
	return defaultStore;
}
