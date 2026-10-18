import { describe, expect, it } from 'vitest';

import {
	dailyProgress,
	startOfDay,
} from '../../src/features/progress/daily-overview';

describe('startOfDay', () => {
	it('devuelve la medianoche local del mismo día', () => {
		const start = startOfDay(new Date(2026, 9, 17, 18, 30, 15));

		expect(start.getFullYear()).toBe(2026);
		expect(start.getMonth()).toBe(9);
		expect(start.getDate()).toBe(17);
		expect(start.getHours()).toBe(0);
		expect(start.getMinutes()).toBe(0);
		expect(start.getSeconds()).toBe(0);
		expect(start.getMilliseconds()).toBe(0);
	});

	it('no modifica la fecha original', () => {
		const original = new Date(2026, 9, 17, 18, 30);

		startOfDay(original);

		expect(original.getHours()).toBe(18);
	});
});

describe('dailyProgress', () => {
	it('calcula lo que queda por hacer', () => {
		const progress = dailyProgress(8, 20);

		expect(progress).toEqual({
			reviewed: 8,
			goal: 20,
			remaining: 12,
			ratio: 0.4,
			achieved: false,
		});
	});

	it('marca el objetivo como cumplido al alcanzarlo', () => {
		const progress = dailyProgress(20, 20);

		expect(progress.remaining).toBe(0);
		expect(progress.ratio).toBe(1);
		expect(progress.achieved).toBe(true);
	});

	it('no pasa del 100 % aunque se repase de más', () => {
		const progress = dailyProgress(35, 20);

		expect(progress.ratio).toBe(1);
		expect(progress.remaining).toBe(0);
		expect(progress.achieved).toBe(true);
	});

	it('considera cumplido un objetivo de cero', () => {
		const progress = dailyProgress(0, 0);

		expect(progress.ratio).toBe(1);
		expect(progress.achieved).toBe(true);
	});

	it('sanea valores negativos o no numéricos', () => {
		const progress = dailyProgress(Number.NaN, -5);

		expect(progress.reviewed).toBe(0);
		expect(progress.goal).toBe(0);
		expect(progress.achieved).toBe(true);
	});
});
