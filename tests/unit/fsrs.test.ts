import { describe, expect, it } from 'vitest';
import { Rating, State } from 'ts-fsrs';

import {
	ALGORITHM_VERSION,
	GRADE_LABELS,
	SUPPORTED_GRADES,
	formatInterval,
	isDue,
	newCardState,
	previewSchedule,
	scheduleCard,
} from '../../src/domain/scheduling/fsrs';

const NOW = new Date('2026-10-17T12:00:00.000Z');
const DAY = 24 * 60 * 60 * 1000;

describe('newCardState', () => {
	it('crea una tarjeta nueva que vence de inmediato', () => {
		const card = newCardState(NOW);

		expect(card.state).toBe(State.New);
		expect(card.reps).toBe(0);
		expect(card.lapses).toBe(0);
		expect(card.due.getTime()).toBe(NOW.getTime());
		expect(card.lastReview).toBeNull();
	});
});

describe('isDue', () => {
	it('considera vencida una tarjeta cuya fecha ya llegó', () => {
		const card = newCardState(NOW);

		expect(isDue(card, NOW)).toBe(true);
		expect(isDue(card, new Date(NOW.getTime() + 1))).toBe(true);
	});

	it('no considera vencida una tarjeta futura', () => {
		const card = { ...newCardState(NOW), due: new Date(NOW.getTime() + DAY) };

		expect(isDue(card, NOW)).toBe(false);
	});

	it('respeta el cambio de día sin depender de la zona horaria', () => {
		const beforeMidnight = new Date('2026-10-17T23:59:00.000Z');
		const afterMidnight = new Date('2026-10-18T00:01:00.000Z');
		const card = { ...newCardState(beforeMidnight), due: afterMidnight };

		expect(isDue(card, beforeMidnight)).toBe(false);
		expect(isDue(card, afterMidnight)).toBe(true);
	});
});

describe('scheduleCard', () => {
	it('calificar «otra vez» deja la tarjeta aprendiendo y vuelve pronto', () => {
		const card = scheduleCard(newCardState(NOW), Rating.Again, NOW);

		expect(card.state).toBe(State.Learning);
		expect(card.due.getTime()).toBeGreaterThan(NOW.getTime());
		expect(card.due.getTime()).toBeLessThan(NOW.getTime() + DAY);
		expect(card.reps).toBe(1);
		expect(card.lastReview?.getTime()).toBe(NOW.getTime());
	});

	it('calificar «fácil» pasa la tarjeta a repaso con un intervalo largo', () => {
		const card = scheduleCard(newCardState(NOW), Rating.Easy, NOW);

		expect(card.state).toBe(State.Review);
		expect(card.scheduledDays).toBeGreaterThan(1);
		expect(card.due.getTime()).toBeGreaterThan(NOW.getTime() + DAY);
	});

	it('cuanto mejor la calificación, más tarde vence', () => {
		const again = scheduleCard(newCardState(NOW), Rating.Again, NOW);
		const hard = scheduleCard(newCardState(NOW), Rating.Hard, NOW);
		const good = scheduleCard(newCardState(NOW), Rating.Good, NOW);
		const easy = scheduleCard(newCardState(NOW), Rating.Easy, NOW);

		expect(again.due.getTime()).toBeLessThan(hard.due.getTime());
		expect(hard.due.getTime()).toBeLessThan(good.due.getTime());
		expect(good.due.getTime()).toBeLessThan(easy.due.getTime());
	});

	it('conserva y amplía el intervalo de una tarjeta ya repasada', () => {
		const first = scheduleCard(newCardState(NOW), Rating.Good, NOW);
		const graduated = scheduleCard(first, Rating.Good, first.due);
		const later = scheduleCard(
			graduated,
			Rating.Good,
			new Date(graduated.due.getTime() + 10 * DAY),
		);

		expect(later.state).toBe(State.Review);
		expect(later.reps).toBe(3);
		expect(later.due.getTime()).toBeGreaterThan(graduated.due.getTime());
		expect(later.elapsedDays).toBeGreaterThanOrEqual(10);
	});

	it('no avanza dos veces el mismo estado si se vuelve a programar desde el original', () => {
		const original = newCardState(NOW);
		const a = scheduleCard(original, Rating.Good, NOW);
		const b = scheduleCard(original, Rating.Good, NOW);

		expect(a).toEqual(b);
	});
});

describe('previewSchedule', () => {
	it('coincide con programar cada calificación', () => {
		const card = newCardState(NOW);
		const preview = previewSchedule(card, NOW);

		for (const grade of SUPPORTED_GRADES) {
			expect(preview[grade]).toEqual(scheduleCard(card, grade, NOW));
		}
	});
});

describe('calificaciones', () => {
	it('ofrece las cuatro calificaciones con etiqueta en español', () => {
		expect(SUPPORTED_GRADES).toEqual([
			Rating.Again,
			Rating.Hard,
			Rating.Good,
			Rating.Easy,
		]);

		for (const grade of SUPPORTED_GRADES) {
			expect(GRADE_LABELS[grade]).toBeTruthy();
		}
	});

	it('identifica la versión del algoritmo', () => {
		expect(ALGORITHM_VERSION).toContain('ts-fsrs');
	});
});

describe('formatInterval', () => {
	it('describe minutos, horas, días, meses y años', () => {
		const base = NOW;

		expect(formatInterval(base, base)).toBe('ahora mismo');
		expect(
			formatInterval(base, new Date(base.getTime() + 10 * 60 * 1000)),
		).toBe('10 min');
		expect(
			formatInterval(base, new Date(base.getTime() + 3 * 60 * 60 * 1000)),
		).toBe('3 h');
		expect(formatInterval(base, new Date(base.getTime() + 1 * DAY))).toBe(
			'1 día',
		);
		expect(formatInterval(base, new Date(base.getTime() + 8 * DAY))).toBe(
			'8 días',
		);
		expect(formatInterval(base, new Date(base.getTime() + 60 * DAY))).toBe(
			'2 meses',
		);
		expect(formatInterval(base, new Date(base.getTime() + 400 * DAY))).toBe(
			'1 año',
		);
	});
});
