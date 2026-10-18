/**
 * Cuadrícula del gojūon.
 *
 * Los kana se agrupan por fila (`kana.row_group`: a, ka, sa…) y cada carácter
 * ocupa la columna de su vocal (a, i, u, e, o). Así la tabla queda como la del
 * silabario, con los huecos en su sitio (や, ゆ, よ no llenan las cinco
 * columnas), que es lo que ayuda a recordarlo.
 *
 * Es lógica pura y comprobable; la interfaz solo pinta el resultado.
 */

/** Vocales del gojūon, en el orden de las columnas. */
export const GOJUON_VOWELS = ['a', 'i', 'u', 'e', 'o'] as const;

export type GojuonVowel = (typeof GOJUON_VOWELS)[number];

/** Orden canónico de las filas del gojūon. */
export const GOJUON_ROW_ORDER: readonly string[] = [
	'a',
	'ka',
	'sa',
	'ta',
	'na',
	'ha',
	'ma',
	'ya',
	'ra',
	'wa',
	'n',
];

/** Un kana, tal como llega desde la lección. */
export interface GojuonEntry {
	/** El carácter. */
	prompt: string;
	/** Su lectura en romaji. */
	romaji: string;
	/** La fila del gojūon, si se conoce. */
	rowGroup: string | null;
}

/** Una fila de la cuadrícula. */
export interface GojuonRow {
	rowGroup: string;
	/** Etiqueta visible de la fila. */
	label: string;
	/** Una celda por vocal; `null` es un hueco del silabario. */
	cells: Array<GojuonEntry | null>;
}

/** Vocal final de un romaji, o `null` si no acaba en vocal (ん, «n»). */
export function kanaVowel(romaji: string): GojuonVowel | null {
	const last = romaji.trim().toLowerCase().slice(-1);

	return (GOJUON_VOWELS as readonly string[]).includes(last)
		? (last as GojuonVowel)
		: null;
}

/** Columna que ocupa un kana (0-4), o `null` si no tiene vocal. */
export function gojuonColumn(romaji: string): number | null {
	const vowel = kanaVowel(romaji);

	return vowel === null ? null : GOJUON_VOWELS.indexOf(vowel);
}

/** Posición de una fila en el orden de presentación; las desconocidas, al final. */
function rowRank(rowGroup: string): number {
	const index = GOJUON_ROW_ORDER.indexOf(rowGroup);

	return index === -1 ? GOJUON_ROW_ORDER.length : index;
}

/**
 * Reparte los kana en filas y columnas. Los caracteres sin vocal (ん) van al
 * primer hueco libre de su fila.
 */
export function buildGojuonRows(entries: readonly GojuonEntry[]): GojuonRow[] {
	const byRow = new Map<string, GojuonEntry[]>();

	for (const entry of entries) {
		const key = entry.rowGroup ?? '';
		const group = byRow.get(key);

		if (group) {
			group.push(entry);
		} else {
			byRow.set(key, [entry]);
		}
	}

	const rows: GojuonRow[] = [];

	for (const [rowGroup, group] of byRow) {
		const cells: Array<GojuonEntry | null> = GOJUON_VOWELS.map(() => null);
		const overflow: GojuonEntry[] = [];

		for (const entry of group) {
			const column = gojuonColumn(entry.romaji);

			if (column !== null && cells[column] === null) {
				cells[column] = entry;
			} else {
				overflow.push(entry);
			}
		}

		for (const entry of overflow) {
			const free = cells.findIndex((cell) => cell === null);

			if (free === -1) {
				cells.push(entry);
			} else {
				cells[free] = entry;
			}
		}

		rows.push({ rowGroup, label: rowGroup, cells });
	}

	return rows.sort(
		(a, b) =>
			rowRank(a.rowGroup) - rowRank(b.rowGroup) ||
			a.rowGroup.localeCompare(b.rowGroup),
	);
}
