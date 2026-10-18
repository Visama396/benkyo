import { describe, expect, it } from 'vitest';

import {
	type DictionaryEntry,
	groupMatches,
	normalizeTerm,
	searchCatalog,
	truncate,
} from '../../src/features/search/dictionary';

function entry(overrides: Partial<DictionaryEntry>): DictionaryEntry {
	return {
		learningItemId: overrides.learningItemId ?? 'item',
		itemType: overrides.itemType ?? 'vocabulary',
		label: overrides.label ?? '',
		reading: overrides.reading ?? null,
		readings: overrides.readings ?? [],
		meaning: overrides.meaning ?? null,
		hint: overrides.hint ?? null,
	};
}

const catalog: DictionaryEntry[] = [
	entry({
		learningItemId: 'v-mizu',
		label: '水',
		reading: 'みず',
		readings: ['みず'],
		meaning: 'agua',
	}),
	entry({
		learningItemId: 'v-gakkou',
		label: '学校',
		reading: 'がっこう',
		readings: ['がっこう'],
		meaning: 'escuela',
	}),
	entry({
		learningItemId: 'v-nihongo',
		label: '日本語',
		reading: 'にほんご',
		readings: ['にほんご'],
		meaning: 'japonés (idioma)',
	}),
	entry({
		learningItemId: 'k-mizu',
		itemType: 'kanji',
		label: '水',
		reading: 'みず',
		readings: ['みず', 'スイ'],
		meaning: 'agua',
	}),
	entry({
		learningItemId: 'k-gaku',
		itemType: 'kanji',
		label: '学',
		readings: ['ガク', 'まなぶ'],
		meaning: 'estudio, aprender',
	}),
	entry({
		learningItemId: 'g-teiru',
		itemType: 'grammar',
		label: 'forma て いる',
		readings: [],
		meaning: 'acción en curso',
		hint: 'Vて いる',
	}),
	entry({
		learningItemId: 'k-a',
		itemType: 'kana',
		label: 'あ',
		readings: [],
		meaning: null,
		hint: 'a',
	}),
];

function ids(rawQuery: string): string[] {
	return searchCatalog(catalog, rawQuery).map(
		(match) => match.entry.learningItemId,
	);
}

describe('normalizeTerm', () => {
	it('pasa a minúsculas, compacta espacios y quita tildes', () => {
		expect(normalizeTerm('  Japonés  ')).toBe('japones');
		expect(normalizeTerm('Gakkou')).toBe('gakkou');
	});

	it('deja intactos los caracteres japoneses', () => {
		expect(normalizeTerm('かな')).toBe('かな');
		expect(normalizeTerm('水')).toBe('水');
	});
});

describe('searchCatalog', () => {
	it('devuelve vacío sin consulta', () => {
		expect(searchCatalog(catalog, '')).toEqual([]);
		expect(searchCatalog(catalog, '   ')).toEqual([]);
	});

	it('encuentra por escritura', () => {
		expect(ids('学校')).toContain('v-gakkou');
	});

	it('encuentra por lectura en kana', () => {
		const match = searchCatalog(catalog, 'みず').find(
			(result) => result.entry.learningItemId === 'v-mizu',
		);

		expect(match?.field).toBe('reading');
		expect(match?.score).toBe(0);
	});

	it('encuentra por lectura en romaji', () => {
		expect(ids('mizu')).toContain('v-mizu');
		expect(ids('gakkou')).toContain('v-gakkou');
	});

	it('encuentra por kanji tanto el kanji como las palabras que lo usan', () => {
		expect(ids('水')).toContain('k-mizu');
		expect(ids('水')).toContain('v-mizu');
		expect(ids('学')).toContain('k-gaku');
		expect(ids('学')).toContain('v-gakkou');
	});

	it('encuentra por significado', () => {
		expect(ids('agua')).toContain('v-mizu');
		expect(ids('agua')).toContain('k-mizu');
	});

	it('ignora las tildes al buscar por significado', () => {
		expect(ids('japones')).toContain('v-nihongo');
	});

	it('encuentra un kana por su romaji', () => {
		const match = searchCatalog(catalog, 'a').find(
			(result) => result.entry.learningItemId === 'k-a',
		);

		expect(match?.score).toBe(0);
	});

	it('encuentra gramática por su patrón', () => {
		expect(ids('Vて')).toContain('g-teiru');
	});

	it('ordena primero las coincidencias exactas', () => {
		const results = searchCatalog(catalog, '水');

		expect(results[0].score).toBe(0);
		expect(results.every((result) => result.score <= 2)).toBe(true);
	});

	it('ante un empate, prioriza la palabra sobre el kanji', () => {
		const result = ids('水');

		expect(result.indexOf('v-mizu')).toBeLessThan(result.indexOf('k-mizu'));
	});

	it('respeta el límite', () => {
		expect(searchCatalog(catalog, '水', 1)).toHaveLength(1);
		expect(searchCatalog(catalog, 'agua', 0)).toEqual([]);
	});
});

describe('groupMatches', () => {
	it('agrupa por tipo en el orden de presentación', () => {
		const groups = groupMatches(searchCatalog(catalog, '水'));

		expect(groups.map((group) => group.itemType)).toEqual([
			'vocabulary',
			'kanji',
		]);
		expect(groups[0].label).toBe('Palabras');
	});

	it('respeta el límite por grupo', () => {
		const groups = groupMatches(searchCatalog(catalog, 'a'), 1);

		for (const group of groups) {
			expect(group.matches.length).toBeLessThanOrEqual(1);
		}
	});
});

describe('truncate', () => {
	it('recorta los textos largos', () => {
		expect(truncate('agua', 10)).toBe('agua');
		expect(truncate('abcdefghij', 5)).toBe('abcd…');
	});
});
