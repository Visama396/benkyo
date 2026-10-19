/**
 * Marcar el japonés dentro de una interfaz en español.
 *
 * El documento declara `lang="es"`. Sin marcar el texto japonés, los lectores de
 * pantalla lo leen con las reglas del español (y los traductores automáticos lo
 * intentan traducir). Aquí vive la regla que decide cuándo un texto —como el
 * que muestra una tarjeta— es japonés.
 *
 * La regla es conservadora: hace falta algún carácter japonés y ningún carácter
 * latino. Así, un texto mezclado («¿Qué romaji corresponde a あ?») o una
 * explicación de gramática con un ejemplo dentro («Verbo + ます») se quedan como
 * español, que es como deben leerse.
 */

/** Hiragana, katakana, katakana de ancho medio y kanji (incluida la extensión A). */
const JAPANESE_CHARACTERS =
	/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uff66-\uff9f]/;

const LATIN_LETTERS = /[a-zA-Z]/;

/** ¿El texto es japonés y debe leerse como tal? */
export function isJapanese(text: string): boolean {
	return JAPANESE_CHARACTERS.test(text) && !LATIN_LETTERS.test(text);
}

/**
 * Valor para el atributo `lang`, o `undefined` para dejarlo como el documento.
 * Se usa así: `<span lang={japaneseLang(texto)}>`.
 */
export function japaneseLang(text: string): 'ja' | undefined {
	return isJapanese(text) ? 'ja' : undefined;
}
