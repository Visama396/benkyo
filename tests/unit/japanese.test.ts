import { describe, expect, it } from 'vitest';

import { isJapanese, japaneseLang } from '../../src/lib/japanese';

describe('isJapanese', () => {
	it('reconoce kana, katakana y kanji', () => {
		expect(isJapanese('あ')).toBe(true);
		expect(isJapanese('ア')).toBe(true);
		expect(isJapanese('みず')).toBe(true);
		expect(isJapanese('水')).toBe(true);
		expect(isJapanese('がっこう')).toBe(true);
		expect(isJapanese('コーヒー')).toBe(true);
	});

	it('deja fuera el romaji', () => {
		expect(isJapanese('mizu')).toBe(false);
		expect(isJapanese('koohii')).toBe(false);
	});

	it('deja fuera el español', () => {
		expect(isJapanese('agua')).toBe(false);
		expect(isJapanese('')).toBe(false);
	});

	it('deja fuera lo mezclado, que debe leerse como español', () => {
		expect(isJapanese('¿Qué romaji corresponde a あ?')).toBe(false);
		expect(isJapanese('ます: presente cortés de los verbos')).toBe(false);
		expect(isJapanese('Verbo + ます')).toBe(false);
	});

	it('acepta una frase solo en japonés', () => {
		expect(isJapanese('これは本です。')).toBe(true);
	});
});

describe('japaneseLang', () => {
	it('marca el japonés', () => {
		expect(japaneseLang('水')).toBe('ja');
	});

	it('no marca el resto, para que herede el idioma del documento', () => {
		expect(japaneseLang('agua')).toBeUndefined();
		expect(japaneseLang('¿Qué romaji corresponde a あ?')).toBeUndefined();
	});
});
