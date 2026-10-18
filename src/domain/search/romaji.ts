/**
 * Conversión de romaji a hiragana.
 *
 * La aplicación no depende de un teclado japonés físico: el diccionario acepta
 * la lectura escrita en romaji («mizu») y la busca igual que si se escribiera
 * en kana («みず»). Aquí vive esa conversión, pura y comprobable.
 *
 * Es una transliteración hepburn básica: cubre los sílabos habituales y las
 * combinaciones con ゃ・ゅ・ょ, el sonido っ (consonante doble) y ん. Si la
 * entrada no es romaji convertible (contiene kana, kanji o letras sueltas que no
 * forman un sílabo), devuelve `null` para que no se use como alternativa.
 */

/** Sílabs y combinaciones, de más largas a más cortas (`chi` antes que `ch`). */
const SYLLABLES: Record<string, string> = {
	// Vocales.
	a: 'あ',
	i: 'い',
	u: 'う',
	e: 'え',
	o: 'お',
	// K.
	ka: 'か',
	ki: 'き',
	ku: 'く',
	ke: 'け',
	ko: 'こ',
	kya: 'きゃ',
	kyu: 'きゅ',
	kyo: 'きょ',
	// G.
	ga: 'が',
	gi: 'ぎ',
	gu: 'ぐ',
	ge: 'げ',
	go: 'ご',
	gya: 'ぎゃ',
	gyu: 'ぎゅ',
	gyo: 'ぎょ',
	// S.
	sa: 'さ',
	shi: 'し',
	su: 'す',
	se: 'せ',
	so: 'そ',
	sha: 'しゃ',
	shu: 'しゅ',
	she: 'しぇ',
	sho: 'しょ',
	sya: 'しゃ',
	syu: 'しゅ',
	syo: 'しょ',
	// Z.
	za: 'ざ',
	ji: 'じ',
	zu: 'ず',
	ze: 'ぜ',
	zo: 'ぞ',
	ja: 'じゃ',
	ju: 'じゅ',
	je: 'じぇ',
	jo: 'じょ',
	jya: 'じゃ',
	jyu: 'じゅ',
	jyo: 'じょ',
	// T.
	ta: 'た',
	chi: 'ち',
	tsu: 'つ',
	te: 'て',
	to: 'と',
	cha: 'ちゃ',
	chu: 'ちゅ',
	che: 'ちぇ',
	cho: 'ちょ',
	tya: 'ちゃ',
	tyu: 'ちゅ',
	tyo: 'ちょ',
	// D.
	da: 'だ',
	di: 'ぢ',
	du: 'づ',
	de: 'で',
	do: 'ど',
	// N (la `n` suelta se trata aparte).
	na: 'な',
	ni: 'に',
	nu: 'ぬ',
	ne: 'ね',
	no: 'の',
	nya: 'にゃ',
	nyu: 'にゅ',
	nyo: 'にょ',
	// H.
	ha: 'は',
	hi: 'ひ',
	fu: 'ふ',
	he: 'へ',
	ho: 'ほ',
	hya: 'ひゃ',
	hyu: 'ひゅ',
	hyo: 'ひょ',
	// B.
	ba: 'ば',
	bi: 'び',
	bu: 'ぶ',
	be: 'べ',
	bo: 'ぼ',
	bya: 'びゃ',
	byu: 'びゅ',
	byo: 'びょ',
	// P.
	pa: 'ぱ',
	pi: 'ぴ',
	pu: 'ぷ',
	pe: 'ぺ',
	po: 'ぽ',
	pya: 'ぴゃ',
	pyu: 'ぴゅ',
	pyo: 'ぴょ',
	// M.
	ma: 'ま',
	mi: 'み',
	mu: 'む',
	me: 'め',
	mo: 'も',
	mya: 'みゃ',
	myu: 'みゅ',
	myo: 'みょ',
	// Y.
	ya: 'や',
	yu: 'ゆ',
	yo: 'よ',
	// R.
	ra: 'ら',
	ri: 'り',
	ru: 'る',
	re: 'れ',
	ro: 'ろ',
	rya: 'りゃ',
	ryu: 'りゅ',
	ryo: 'りょ',
	// W.
	wa: 'わ',
	wi: 'うぃ',
	we: 'うぇ',
	wo: 'を',
	// F.
	fa: 'ふぁ',
	fi: 'ふぃ',
	fe: 'ふぇ',
	fo: 'ふぉ',
};

/** Longitudes a probar, de la combinación más larga a la más corta. */
const MATCH_LENGTHS = [3, 2, 1] as const;

const CONSONANTS = 'bcdfghjklmnpqrstvwxyz';

function isConsonant(char: string | undefined): boolean {
	return char !== undefined && CONSONANTS.includes(char);
}

/**
 * Convierte `input` de romaji a hiragana. Devuelve `null` si no es romaji
 * convertible; en ese caso, quien llama no debe usar el resultado.
 */
export function romajiToHiragana(input: string): string | null {
	// Se normaliza: minúsculas, sin espacios ni apóstrofos (transcripciones como
	// «shin'you» o «gakko u»).
	const source = input
		.trim()
		.toLowerCase()
		.replace(/[\s'’]/g, '');

	if (source === '') {
		return null;
	}

	let result = '';
	let index = 0;

	while (index < source.length) {
		const rest = source.slice(index);
		let matched = false;

		for (const length of MATCH_LENGTHS) {
			const chunk = rest.slice(0, length);
			const kana = SYLLABLES[chunk];

			if (kana) {
				result += kana;
				index += length;
				matched = true;
				break;
			}
		}

		if (matched) {
			continue;
		}

		const current = source[index];
		const next = source[index + 1];

		// «n» ante consonante o al final es ん. Ante vocal o «y» ya se ha
		// resuelto arriba como sílabo (na, ni, nya…), así que «nn» da ん + な.
		if (current === 'n') {
			result += 'ん';
			index += 1;
			continue;
		}

		// Consonante doble (o «t» antes de «ch»): sonido っ.
		if (isConsonant(current) && isConsonant(next)) {
			result += 'っ';
			index += 1;
			continue;
		}

		// Queda algo que no es romaji convertible.
		return null;
	}

	return result;
}
