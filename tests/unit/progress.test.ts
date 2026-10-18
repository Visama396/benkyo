import { describe, expect, it } from 'vitest';
import { Rating, State } from 'ts-fsrs';

import type { LearningItemType } from '../../src/domain/learning/learning-items';
import type { Grade } from '../../src/domain/scheduling/fsrs';
import {
	activitySeries,
	buildProgressSummary,
	countSince,
	dayKey,
	frequentMistakes,
	progressByType,
	type CardRecord,
	type ReviewRecord,
} from '../../src/features/progress/progress';

function review(
	reviewedAt: Date,
	rating: Grade,
	prompt: string,
	itemType: LearningItemType = 'vocabulary',
): ReviewRecord {
	return { reviewedAt, rating, prompt, itemType };
}

function card(state: number, itemType: LearningItemType): CardRecord {
	return { state, itemType };
}

describe('dayKey', () => {
	it('usa la fecha local con dos dígitos', () => {
		expect(dayKey(new Date(2026, 9, 5, 23, 30))).toBe('2026-10-05');
	});
});

describe('activitySeries', () => {
	const now = new Date(2026, 9, 17, 18, 0);

	it('rellena con ceros los días sin repasos', () => {
		const reviews = [
			review(new Date(2026, 9, 17, 9, 0), Rating.Good, '本'),
			review(new Date(2026, 9, 17, 10, 0), Rating.Good, '水'),
			review(new Date(2026, 9, 15, 10, 0), Rating.Again, '人'),
		];

		expect(activitySeries(reviews, 3, now)).toEqual([
			{ key: '2026-10-15', count: 1 },
			{ key: '2026-10-16', count: 0 },
			{ key: '2026-10-17', count: 2 },
		]);
	});

	it('devuelve una serie vacía sin días', () => {
		expect(activitySeries([], 0, now)).toEqual([]);
	});
});

describe('countSince', () => {
	const reviews = [
		review(new Date(2026, 9, 17, 9, 0), Rating.Good, 'a'),
		review(new Date(2026, 9, 16, 9, 0), Rating.Good, 'b'),
	];

	it('cuenta solo los repasos desde la fecha', () => {
		expect(countSince(reviews, new Date(2026, 9, 17, 0, 0))).toBe(1);
		expect(countSince(reviews, new Date(2026, 9, 15, 0, 0))).toBe(2);
	});
});

describe('frequentMistakes', () => {
	it('solo cuenta los fallos y los ordena de más a menos', () => {
		const reviews = [
			review(new Date(2026, 9, 17), Rating.Again, '本'),
			review(new Date(2026, 9, 17), Rating.Again, '本'),
			review(new Date(2026, 9, 17), Rating.Again, '水'),
			review(new Date(2026, 9, 17), Rating.Good, '人'),
		];

		expect(frequentMistakes(reviews, 5)).toEqual([
			{ prompt: '本', itemType: 'vocabulary', count: 2 },
			{ prompt: '水', itemType: 'vocabulary', count: 1 },
		]);
	});

	it('respeta el límite', () => {
		const reviews = [
			review(new Date(2026, 9, 17), Rating.Again, 'a'),
			review(new Date(2026, 9, 17), Rating.Again, 'b'),
		];

		expect(frequentMistakes(reviews, 1)).toHaveLength(1);
		expect(frequentMistakes(reviews, 0)).toEqual([]);
	});
});

describe('progressByType', () => {
	it('separa las consolidadas de las que están en aprendizaje', () => {
		const result = progressByType([
			card(State.Review, 'vocabulary'),
			card(State.Learning, 'vocabulary'),
			card(State.New, 'kana'),
		]);

		expect(result).toEqual([
			{
				itemType: 'vocabulary',
				label: 'palabra',
				total: 2,
				mature: 1,
				learning: 1,
			},
			{ itemType: 'kana', label: 'kana', total: 1, mature: 0, learning: 1 },
		]);
	});

	it('devuelve una lista vacía sin tarjetas', () => {
		expect(progressByType([])).toEqual([]);
	});
});

describe('buildProgressSummary', () => {
	const now = new Date(2026, 9, 17, 18, 0);

	it('reúne actividad, totales, errores, tipos y lecciones', () => {
		const summary = buildProgressSummary({
			reviews: [
				review(new Date(2026, 9, 17, 9, 0), Rating.Again, '本'),
				review(new Date(2026, 9, 12, 9, 0), Rating.Good, '水'),
				review(new Date(2026, 9, 1, 9, 0), Rating.Good, '人'),
			],
			cards: [card(State.Review, 'vocabulary'), card(State.New, 'kana')],
			lessons: { completed: 2, total: 10 },
			now,
			mistakeLimit: 5,
			activityDays: 3,
		});

		expect(summary.todayCount).toBe(1);
		expect(summary.weekCount).toBe(2);
		expect(summary.reviewsInPeriod).toBe(3);
		expect(summary.totalCards).toBe(2);
		expect(summary.mistakes).toEqual([
			{ prompt: '本', itemType: 'vocabulary', count: 1 },
		]);
		expect(summary.byType).toHaveLength(2);
		expect(summary.lessons).toEqual({ completed: 2, total: 10 });
		expect(summary.activity).toEqual([
			{ key: '2026-10-15', count: 0 },
			{ key: '2026-10-16', count: 0 },
			{ key: '2026-10-17', count: 1 },
		]);
	});
});
