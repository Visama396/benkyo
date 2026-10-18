import { describe, expect, it } from 'vitest';

import {
	isChosenOptionCorrect,
	isExerciseType,
	isTextAnswerCorrect,
	normalizeAnswer,
	parseAcceptedAnswers,
} from '../../src/domain/exercises/exercises';
import {
	correctOptionIds,
	gradeExercise,
	type Exercise,
	type ExerciseOption,
} from '../../src/features/exercises/exercises';

function options(): ExerciseOption[] {
	return [
		{ id: 'o1', text: 'libro', isCorrect: true },
		{ id: 'o2', text: 'agua', isCorrect: false },
	];
}

function choiceExercise(): Exercise {
	return {
		id: 'e1',
		exerciseType: 'multiple_choice',
		prompt: '¿Qué significa 本?',
		itemType: 'vocabulary',
		options: options(),
		acceptedAnswers: [],
	};
}

function textExercise(): Exercise {
	return {
		id: 'e2',
		exerciseType: 'text_input',
		prompt: 'Escribe el significado de 本.',
		itemType: 'vocabulary',
		options: [],
		acceptedAnswers: ['libro', 'el libro'],
	};
}

describe('isExerciseType', () => {
	it('acepta las formas conocidas', () => {
		expect(isExerciseType('multiple_choice')).toBe(true);
		expect(isExerciseType('text_input')).toBe(true);
	});

	it('rechaza cualquier otra cosa', () => {
		expect(isExerciseType('quiz')).toBe(false);
		expect(isExerciseType(null)).toBe(false);
	});
});

describe('normalizeAnswer', () => {
	it('ignora mayúsculas, acentos y espacios de sobra', () => {
		expect(normalizeAnswer('  El  LIBRO ')).toBe('el libro');
		expect(normalizeAnswer('díA')).toBe('dia');
	});

	it('deja intacto el japonés', () => {
		expect(normalizeAnswer('本')).toBe('本');
	});
});

describe('parseAcceptedAnswers', () => {
	it('lee la lista de respuestas aceptadas', () => {
		expect(parseAcceptedAnswers({ accept: ['libro', 'el libro'] })).toEqual([
			'libro',
			'el libro',
		]);
	});

	it('tolera configuraciones ausentes o mal formadas', () => {
		expect(parseAcceptedAnswers(null)).toEqual([]);
		expect(parseAcceptedAnswers({})).toEqual([]);
		expect(parseAcceptedAnswers({ accept: 'libro' })).toEqual([]);
		expect(parseAcceptedAnswers({ accept: ['libro', 3, '  '] })).toEqual([
			'libro',
		]);
	});
});

describe('isTextAnswerCorrect', () => {
	const accepted = ['libro', 'el libro'];

	it('acepta una coincidencia normalizada', () => {
		expect(isTextAnswerCorrect('  EL LIBRO ', accepted)).toBe(true);
		expect(isTextAnswerCorrect('Libro', accepted)).toBe(true);
	});

	it('rechaza respuestas vacías o distintas', () => {
		expect(isTextAnswerCorrect('', accepted)).toBe(false);
		expect(isTextAnswerCorrect('mesa', accepted)).toBe(false);
	});
});

describe('isChosenOptionCorrect', () => {
	it('solo acepta la opción correcta del ejercicio', () => {
		expect(isChosenOptionCorrect(options(), 'o1')).toBe(true);
		expect(isChosenOptionCorrect(options(), 'o2')).toBe(false);
		expect(isChosenOptionCorrect(options(), 'ajena')).toBe(false);
	});
});

describe('gradeExercise', () => {
	it('corrige una opción elegida', () => {
		expect(
			gradeExercise(choiceExercise(), { kind: 'choice', optionId: 'o1' }),
		).toBe(true);
		expect(
			gradeExercise(choiceExercise(), { kind: 'choice', optionId: 'o2' }),
		).toBe(false);
	});

	it('corrige una respuesta escrita', () => {
		expect(
			gradeExercise(textExercise(), { kind: 'text', text: 'el libro' }),
		).toBe(true);
		expect(gradeExercise(textExercise(), { kind: 'text', text: 'mesa' })).toBe(
			false,
		);
	});

	it('no cruza los tipos de respuesta', () => {
		expect(
			gradeExercise(choiceExercise(), { kind: 'text', text: 'libro' }),
		).toBe(false);
		expect(
			gradeExercise(textExercise(), { kind: 'choice', optionId: 'o1' }),
		).toBe(false);
	});
});

describe('correctOptionIds', () => {
	it('devuelve solo las opciones correctas', () => {
		expect(correctOptionIds(choiceExercise())).toEqual(['o1']);
	});
});
