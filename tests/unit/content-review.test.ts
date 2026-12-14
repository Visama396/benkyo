import { describe, expect, it } from 'vitest';

import {
	type ReviewItem,
	countByStatus,
	filterByStatus,
	groupByKind,
	summarizeByKind,
	toReviewStatus,
} from '../../src/features/content-review/content-review';

function item(overrides: Partial<ReviewItem>): ReviewItem {
	return {
		id: overrides.id ?? 'id',
		kind: overrides.kind ?? 'vocabulary',
		label: overrides.label ?? '',
		reading: overrides.reading ?? null,
		meaning: overrides.meaning ?? null,
		extras: overrides.extras ?? [],
		status: overrides.status ?? 'draft',
	};
}

const items: ReviewItem[] = [
	item({ id: '1', kind: 'kana', status: 'draft' }),
	item({ id: '2', kind: 'kana', status: 'reviewed' }),
	item({ id: '3', kind: 'vocabulary', status: 'draft' }),
	item({ id: '4', kind: 'vocabulary', status: 'draft' }),
	item({ id: '5', kind: 'example', status: 'reviewed' }),
];

describe('countByStatus', () => {
	it('cuenta total, borradores y revisados', () => {
		expect(countByStatus(items)).toEqual({ total: 5, draft: 3, reviewed: 2 });
	});

	it('con una lista vacía devuelve ceros', () => {
		expect(countByStatus([])).toEqual({ total: 0, draft: 0, reviewed: 0 });
	});
});

describe('filterByStatus', () => {
	it('filtra los borradores', () => {
		expect(filterByStatus(items, 'draft').map((entry) => entry.id)).toEqual([
			'1',
			'3',
			'4',
		]);
	});

	it('filtra los revisados', () => {
		expect(filterByStatus(items, 'reviewed').map((entry) => entry.id)).toEqual([
			'2',
			'5',
		]);
	});

	it('con «all» no filtra y no comparte la lista original', () => {
		const all = filterByStatus(items, 'all');

		expect(all).toHaveLength(5);
		expect(all).not.toBe(items);
	});
});

describe('groupByKind', () => {
	it('agrupa en el orden de presentación y omite los grupos vacíos', () => {
		const groups = groupByKind(items);

		expect(groups.map((group) => group.kind)).toEqual([
			'kana',
			'vocabulary',
			'example',
		]);
		expect(groups[0].count).toEqual({ total: 2, draft: 1, reviewed: 1 });
		expect(groups[1].label).toBe('Vocabulario');
	});

	it('deja la lectura al final', () => {
		const groups = groupByKind([
			item({ id: 'reading', kind: 'reading' }),
			item({ id: 'vocabulary', kind: 'vocabulary' }),
		]);

		expect(groups.map((group) => group.kind)).toEqual([
			'vocabulary',
			'reading',
		]);
		expect(groups[1].label).toBe('Lectura');
	});
});

describe('summarizeByKind', () => {
	it('resume cada tipo con contenido', () => {
		const summary = summarizeByKind(items);

		expect(summary.map((entry) => entry.kind)).toEqual([
			'kana',
			'vocabulary',
			'example',
		]);
		expect(summary[1]).toMatchObject({ total: 2, draft: 2, reviewed: 0 });
	});
});

describe('toReviewStatus', () => {
	it('acepta solo «reviewed»; el resto es borrador', () => {
		expect(toReviewStatus('reviewed')).toBe('reviewed');
		expect(toReviewStatus('draft')).toBe('draft');
		expect(toReviewStatus(undefined)).toBe('draft');
		expect(toReviewStatus('otra-cosa')).toBe('draft');
	});
});
