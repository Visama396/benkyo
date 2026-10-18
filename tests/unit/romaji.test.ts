import { describe, expect, it } from 'vitest';

import { romajiToHiragana } from '../../src/domain/search/romaji';

describe('romajiToHiragana', () => {
	it('convierte sílabos básicos', () => {
		expect(romajiToHiragana('mizu')).toBe('みず');
		expect(romajiToHiragana('taberu')).toBe('たべる');
		expect(romajiToHiragana('nomu')).toBe('のむ');
		expect(romajiToHiragana('sushi')).toBe('すし');
		expect(romajiToHiragana('gakusei')).toBe('がくせい');
	});

	it('convierte combinaciones con ゃ・ゅ・ょ', () => {
		expect(romajiToHiragana('hyaku')).toBe('ひゃく');
		expect(romajiToHiragana('benkyou')).toBe('べんきょう');
		expect(romajiToHiragana('shashin')).toBe('しゃしん');
		expect(romajiToHiragana('ryokou')).toBe('りょこう');
	});

	it('convierte el sonido っ de las consonantes dobles', () => {
		expect(romajiToHiragana('gakkou')).toBe('がっこう');
		expect(romajiToHiragana('kitte')).toBe('きって');
		expect(romajiToHiragana('zasshi')).toBe('ざっし');
		expect(romajiToHiragana('matcha')).toBe('まっちゃ');
	});

	it('convierte ん', () => {
		expect(romajiToHiragana('sensei')).toBe('せんせい');
		expect(romajiToHiragana('onna')).toBe('おんな');
		expect(romajiToHiragana('shinbun')).toBe('しんぶん');
		expect(romajiToHiragana('hon')).toBe('ほん');
	});

	it('normaliza mayúsculas, espacios y apóstrofos', () => {
		expect(romajiToHiragana('  Mizu ')).toBe('みず');
		expect(romajiToHiragana('shi n bun')).toBe('しんぶん');
	});

	it('devuelve null si no es romaji convertible', () => {
		expect(romajiToHiragana('みず')).toBeNull();
		expect(romajiToHiragana('水')).toBeNull();
		expect(romajiToHiragana('')).toBeNull();
		expect(romajiToHiragana('libro')).toBeNull();
		expect(romajiToHiragana('xyz')).toBeNull();
	});
});
