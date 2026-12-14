import { describe, expect, it } from 'vitest';

import {
	furiganaFor,
	levelLabel,
	READING_HREF,
	readingHref,
	tokenHasDetail,
	type ReadingToken,
} from '../../src/features/reading/reading';

function token(overrides: Partial<ReadingToken> = {}): ReadingToken {
	return {
		id: 'token-1',
		surface: '学校',
		reading: 'がっこう',
		meaning: 'escuela',
		learningItemId: 'item-1',
		...overrides,
	};
}

describe('rutas de lectura', () => {
	it('usa /reading como índice', () => {
		expect(READING_HREF).toBe('/reading');
	});

	it('compone la ruta de un texto', () => {
		expect(readingHref('mi-dia')).toBe('/reading/mi-dia');
	});
});

describe('levelLabel', () => {
	it('muestra el nivel JLPT', () => {
		expect(levelLabel(5)).toBe('N5');
		expect(levelLabel(1)).toBe('N1');
	});

	it('no inventa etiqueta si no hay nivel', () => {
		expect(levelLabel(null)).toBeNull();
	});
});

describe('furiganaFor', () => {
	it('pinta la lectura encima de un token de kanji', () => {
		expect(furiganaFor(token())).toEqual([
			{ text: '学校', reading: 'がっこう' },
		]);
	});

	it('separa el kanji del okurigana y no anota el kana', () => {
		expect(
			furiganaFor(token({ surface: '食べます', reading: 'たべます' })),
		).toEqual([
			{ text: '食', reading: 'た' },
			{ text: 'べます', reading: null },
		]);
	});

	it('alinea cada kanji de una palabra compuesta', () => {
		expect(
			furiganaFor(token({ surface: '朝ごはん', reading: 'あさごはん' })),
		).toEqual([
			{ text: '朝', reading: 'あさ' },
			{ text: 'ごはん', reading: null },
		]);
		expect(
			furiganaFor(token({ surface: '買い物', reading: 'かいもの' })),
		).toEqual([
			{ text: '買', reading: 'か' },
			{ text: 'い', reading: null },
			{ text: '物', reading: 'もの' },
		]);
	});

	it('no anota hiragana ni katakana', () => {
		expect(
			furiganaFor(token({ surface: 'たべます', reading: 'たべます' })),
		).toBeNull();
		expect(furiganaFor(token({ surface: 'パン', reading: 'ぱん' }))).toBeNull();
	});

	it('no pinta nada sin lectura o con espacios', () => {
		expect(furiganaFor(token({ reading: null }))).toBeNull();
		expect(furiganaFor(token({ reading: '   ' }))).toBeNull();
	});
});

describe('tokenHasDetail', () => {
	it('abre el detalle si hay significado o elemento', () => {
		expect(tokenHasDetail(token())).toBe(true);
		expect(
			tokenHasDetail(token({ meaning: 'partícula', learningItemId: null })),
		).toBe(true);
	});

	it('no abre nada en un token sin datos', () => {
		expect(tokenHasDetail(token({ meaning: null, learningItemId: null }))).toBe(
			false,
		);
	});
});
