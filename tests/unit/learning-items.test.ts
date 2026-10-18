import { describe, expect, it } from 'vitest';

import {
	isLearningItemType,
	LEARNING_ITEM_LABELS,
	LEARNING_ITEM_TYPES,
} from '../../src/domain/learning/learning-items';

describe('isLearningItemType', () => {
	it('acepta cada tipo declarado', () => {
		for (const itemType of LEARNING_ITEM_TYPES) {
			expect(isLearningItemType(itemType)).toBe(true);
		}
	});

	it('incluye el tipo kana', () => {
		expect(isLearningItemType('kana')).toBe(true);
	});

	it('rechaza cadenas que no son tipos válidos', () => {
		expect(isLearningItemType('sentence')).toBe(false);
		expect(isLearningItemType('')).toBe(false);
		expect(isLearningItemType('VOCABULARY')).toBe(false);
	});

	it('rechaza valores que no son cadenas', () => {
		expect(isLearningItemType(null)).toBe(false);
		expect(isLearningItemType(undefined)).toBe(false);
		expect(isLearningItemType(1)).toBe(false);
		expect(isLearningItemType({ item_type: 'kanji' })).toBe(false);
	});
});

describe('LEARNING_ITEM_LABELS', () => {
	it('tiene una etiqueta para cada tipo', () => {
		for (const itemType of LEARNING_ITEM_TYPES) {
			expect(LEARNING_ITEM_LABELS[itemType]).toBeTruthy();
		}
	});
});
