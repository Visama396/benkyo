import { useEffect, useState } from 'react';

import {
	hasSpeechVoice,
	isSpeechSupported,
	speakJapanese,
} from '../../lib/speech';

export interface JapaneseSpeech {
	/** Hay voz japonesa (o todavía no se sabe), así que se puede ofrecer. */
	available: boolean;
	/** Pronuncia un texto; devuelve `false` si no se pudo. */
	speak: (text: string) => boolean;
}

/**
 * Disponibilidad de la voz japonesa del navegador.
 *
 * La lista de voces puede llegar vacía y llenarse después, así que se escucha
 * el evento `voiceschanged`; sin esto, el botón no aparecería en el primer
 * render. En algunos navegadores, las voces tardan en cargarse.
 */
export function useJapaneseSpeech(): JapaneseSpeech {
	const [available, setAvailable] = useState(false);

	useEffect(() => {
		if (!isSpeechSupported()) {
			return;
		}

		const synth = window.speechSynthesis;
		const update = () => setAvailable(hasSpeechVoice(synth.getVoices()));

		// Llama varias veces por si la primera llega vacía (no depende de
		// voiceschanged).
		update();
		if (!available) {
			const timer = window.setTimeout(update, 500);
			const timer2 = window.setTimeout(update, 1000);
			synth.addEventListener('voiceschanged', update);
			return () => {
				window.clearTimeout(timer);
				window.clearTimeout(timer2);
				synth.removeEventListener('voiceschanged', update);
			};
		}

		synth.addEventListener('voiceschanged', update);
		return () => synth.removeEventListener('voiceschanged', update);
	}, []);

	return { available, speak: speakJapanese };
}
