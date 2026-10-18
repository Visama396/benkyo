/**
 * Pronunciación con la voz del navegador.
 *
 * No hay archivos de audio: se usa la Web Speech API, que aprovecha la voz que
 * ya trae el sistema. Es gratis, no tiene licencias ni añade peso a la página. A
 * cambio, depende de que el navegador tenga una voz japonesa; si no la hay, el
 * botón de escuchar no se muestra.
 *
 * La elección de voz, la disponibilidad y el texto que se pronuncia son lógica
 * pura y se prueban aparte; aquí solo se envuelve la API del navegador.
 */
import type { LearningItemType } from '../domain/learning/learning-items';

/** Idioma que se pide a la voz. */
export const JAPANESE_LANG = 'ja-JP';

/** ¿Este navegador puede hablar? */
export function isSpeechSupported(): boolean {
	return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/** La mejor voz japonesa disponible, o `null` si no hay ninguna. */
export function pickJapaneseVoice(
	voices: readonly SpeechSynthesisVoice[],
): SpeechSynthesisVoice | null {
	const japanese = voices.filter((voice) =>
		(voice.lang ?? '').toLowerCase().startsWith('ja'),
	);

	if (japanese.length === 0) {
		return null;
	}

	const exact = japanese.filter(
		(voice) => voice.lang.toLowerCase() === JAPANESE_LANG.toLowerCase(),
	);

	// Se prefiere la voz de Japón y, dentro de ellas, la que no necesita red.
	return exact.find((voice) => voice.localService) ?? exact[0] ?? japanese[0];
}

/**
 * ¿Merece la pena ofrecer el botón? Si el navegador todavía no ha publicado
 * ninguna voz, se asume que sí: la lista se rellena más tarde y entonces la
 * pronunciación se pide solo con el idioma.
 */
export function hasSpeechVoice(
	voices: readonly SpeechSynthesisVoice[],
): boolean {
	return voices.length === 0 || pickJapaneseVoice(voices) !== null;
}

/**
 * Qué texto se pronuncia de un elemento: su lectura si la hay y, si no, lo que
 * se escribe. La gramática se queda fuera, porque su texto es una explicación y
 * no algo que se lea en japonés.
 */
export function speechText(
	itemType: LearningItemType,
	prompt: string | null,
	reading: string | null,
): string | null {
	if (itemType === 'grammar') {
		return null;
	}

	return reading?.trim() || prompt?.trim() || null;
}

/** Pronuncia un texto en japonés. Devuelve `false` si no se puede. */
export function speakJapanese(text: string): boolean {
	if (!isSpeechSupported() || text.trim() === '') {
		return false;
	}

	const synth = window.speechSynthesis;

	// Corta lo que estuviera sonando: en una sesión de estudio se pulsa mucho.
	synth.cancel();

	const utterance = new SpeechSynthesisUtterance(text);
	utterance.lang = JAPANESE_LANG;
	utterance.rate = 0.9;

	const voice = pickJapaneseVoice(synth.getVoices());

	if (voice) {
		utterance.voice = voice;
	}

	synth.speak(utterance);

	return true;
}
