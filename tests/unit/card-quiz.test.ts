import { describe, expect, it } from 'vitest';

import { newCardState } from '../../src/domain/scheduling/fsrs';
import type { LearningItemType } from '../../src/domain/learning/learning-items';
import {
	buildCardQuiz,
	canQuizCard,
} from '../../src/features/reviews/card-quiz';
import type {
	AnswerPoolEntry,
	StudyCard,
} from '../../src/features/reviews/study-session';

const NOW = new Date('2026-10-18T12:00:00.000Z');

function card(
	itemType: LearningItemType,
	answer: string | null,
	group: string | null = null,
): StudyCard {
	return {
		id: 'card-1',
		learningItemId: 'item-1',
		state: newCardState(NOW),
		content: { itemType, prompt: 'pregunta', answer, reading: null, group },
	};
}

function entry(
	itemType: LearningItemType,
	answer: string,
	group: string | null = null,
): AnswerPoolEntry {
	return { itemType, answer, group };
}

describe('canQuizCard', () => {
	it('admite los tipos con respuesta corta', () => {
		expect(canQuizCard(card('kana', 'a'))).toBe(true);
		expect(canQuizCard(card('vocabulary', 'agua'))).toBe(true);
		expect(canQuizCard(card('kanji', 'agua'))).toBe(true);
	});

	it('deja fuera la gramática, cuya respuesta es una explicación', () => {
		expect(canQuizCard(card('grammar', 'partícula de objeto directo'))).toBe(
			false,
		);
	});
});

describe('buildCardQuiz', () => {
	it('ofrece cuatro opciones y la correcta entre ellas', () => {
		const quiz = buildCardQuiz(card('vocabulary', 'agua'), [
			entry('vocabulary', 'libro'),
			entry('vocabulary', 'persona'),
			entry('vocabulary', 'comida'),
			entry('vocabulary', 'agua'),
		]);

		expect(quiz).not.toBeNull();
		expect(quiz?.options).toHaveLength(4);
		expect(new Set(quiz?.options)).toHaveLength(4);
		expect(quiz?.options).toContain('agua');
		expect(quiz?.correct).toBe('agua');
	});

	it('no repite la respuesta correcta aunque venga en el catálogo', () => {
		const quiz = buildCardQuiz(card('kana', 'a'), [
			entry('kana', 'a'),
			entry('kana', 'a'),
			entry('kana', 'i'),
			entry('kana', 'u'),
			entry('kana', 'e'),
		]);

		expect(quiz?.options).toHaveLength(4);
		expect(new Set(quiz?.options)).toHaveLength(4);
	});

	it('prefiere los distractores de la misma fila del gojūon', () => {
		const quiz = buildCardQuiz(card('kana', 'a', 'a'), [
			entry('kana', 'i', 'a'),
			entry('kana', 'u', 'a'),
			entry('kana', 'e', 'a'),
			entry('kana', 'o', 'a'),
			entry('kana', 'ka', 'ka'),
			entry('kana', 'sa', 'sa'),
		]);

		expect(quiz?.options).toHaveLength(4);
		for (const option of quiz?.options ?? []) {
			expect(['a', 'i', 'u', 'e', 'o']).toContain(option);
		}
	});

	it('solo mezcla respuestas del mismo tipo de elemento', () => {
		const quiz = buildCardQuiz(card('vocabulary', 'agua'), [
			entry('kanji', 'montaña'),
			entry('kana', 'a'),
			entry('vocabulary', 'libro'),
			entry('vocabulary', 'persona'),
			entry('vocabulary', 'comida'),
		]);

		expect(quiz?.options).toEqual(
			expect.arrayContaining(['agua', 'libro', 'persona', 'comida']),
		);
		expect(quiz?.options).not.toContain('montaña');
		expect(quiz?.options).not.toContain('a');
	});

	it('sin tres distractores distintos no hay pregunta', () => {
		expect(
			buildCardQuiz(card('vocabulary', 'agua'), [
				entry('vocabulary', 'libro'),
				entry('vocabulary', 'persona'),
			]),
		).toBeNull();
	});

	it('sin respuesta (o en gramática) tampoco', () => {
		expect(
			buildCardQuiz(card('vocabulary', null), [
				entry('vocabulary', 'libro'),
				entry('vocabulary', 'persona'),
				entry('vocabulary', 'comida'),
			]),
		).toBeNull();

		expect(
			buildCardQuiz(card('grammar', 'partícula de objeto directo'), [
				entry('grammar', 'otra cosa'),
			]),
		).toBeNull();
	});

	it('con una fuente fija de azar, el resultado es estable', () => {
		const pool = [
			entry('vocabulary', 'libro'),
			entry('vocabulary', 'persona'),
			entry('vocabulary', 'comida'),
			entry('vocabulary', 'agua'),
		];

		const first = buildCardQuiz(card('vocabulary', 'agua'), pool, {
			random: () => 0,
		});
		const second = buildCardQuiz(card('vocabulary', 'agua'), pool, {
			random: () => 0,
		});

		expect(first?.options).toEqual(second?.options);
	});
});
