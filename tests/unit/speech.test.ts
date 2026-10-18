import { describe, expect, it } from 'vitest';

import {
	hasSpeechVoice,
	pickJapaneseVoice,
	speechText,
} from '../../src/lib/speech';

function voice(
	lang: string,
	{ localService = false, name = lang } = {},
): SpeechSynthesisVoice {
	return { lang, localService, name } as SpeechSynthesisVoice;
}

describe('pickJapaneseVoice', () => {
	it('sin voces no hay nada que elegir', () => {
		expect(pickJapaneseVoice([])).toBeNull();
	});

	it('ignora los idiomas que no son japonés', () => {
		expect(pickJapaneseVoice([voice('en-US'), voice('es-ES')])).toBeNull();
	});

	it('prefiere la voz de Japón', () => {
		const japanese = voice('ja', { name: 'ja' });
		const japan = voice('ja-JP', { name: 'ja-JP' });

		expect(pickJapaneseVoice([voice('en-US'), japanese, japan])?.name).toBe(
			'ja-JP',
		);
	});

	it('dentro de las de Japón, prefiere la que no necesita red', () => {
		const online = voice('ja-JP', { localService: false, name: 'online' });
		const local = voice('ja-JP', { localService: true, name: 'local' });

		expect(pickJapaneseVoice([online, local])?.name).toBe('local');
	});

	it('si solo hay una variante japonesa, la usa', () => {
		expect(pickJapaneseVoice([voice('ja')])?.name).toBe('ja');
	});
});

describe('hasSpeechVoice', () => {
	it('mientras no se sabe, se ofrece', () => {
		expect(hasSpeechVoice([])).toBe(true);
	});

	it('sin voz japonesa, no se ofrece', () => {
		expect(hasSpeechVoice([voice('en-US'), voice('es-ES')])).toBe(false);
	});

	it('con voz japonesa, se ofrece', () => {
		expect(hasSpeechVoice([voice('en-US'), voice('ja-JP')])).toBe(true);
	});
});

describe('speechText', () => {
	it('en un kana, se pronuncia el carácter', () => {
		expect(speechText('kana', 'あ', null)).toBe('あ');
	});

	it('en una palabra, se pronuncia la lectura', () => {
		expect(speechText('vocabulary', '水', 'みず')).toBe('みず');
	});

	it('sin lectura, se pronuncia lo escrito', () => {
		expect(speechText('vocabulary', '水', null)).toBe('水');
	});

	it('en gramática no se pronuncia nada', () => {
		expect(speechText('grammar', 'を: objeto directo', 'を')).toBeNull();
	});

	it('sin texto no hay nada que pronunciar', () => {
		expect(speechText('kana', null, null)).toBeNull();
		expect(speechText('kana', '   ', null)).toBeNull();
	});
});
