import { describe, expect, it } from 'vitest';

import {
	type GojuonEntry,
	buildGojuonRows,
	gojuonColumn,
	kanaVowel,
} from '../../src/domain/learning/kana';

function entry(
	prompt: string,
	romaji: string,
	rowGroup: string | null,
): GojuonEntry {
	return { prompt, romaji, rowGroup };
}

describe('kanaVowel', () => {
	it('devuelve la vocal final', () => {
		expect(kanaVowel('a')).toBe('a');
		expect(kanaVowel('ka')).toBe('a');
		expect(kanaVowel('shi')).toBe('i');
		expect(kanaVowel('tsu')).toBe('u');
		expect(kanaVowel('fu')).toBe('u');
		expect(kanaVowel('wo')).toBe('o');
	});

	it('no confunde la «n» con una vocal', () => {
		expect(kanaVowel('n')).toBeNull();
	});

	it('no distingue mayúsculas y espacios', () => {
		expect(kanaVowel(' KA ')).toBe('a');
	});

	it('con texto vacío no tiene vocal', () => {
		expect(kanaVowel('')).toBeNull();
	});
});

describe('gojuonColumn', () => {
	it('sitúa cada kana en su columna', () => {
		expect(gojuonColumn('a')).toBe(0);
		expect(gojuonColumn('i')).toBe(1);
		expect(gojuonColumn('u')).toBe(2);
		expect(gojuonColumn('e')).toBe(3);
		expect(gojuonColumn('o')).toBe(4);
		expect(gojuonColumn('ka')).toBe(0);
		expect(gojuonColumn('ko')).toBe(4);
		expect(gojuonColumn('shi')).toBe(1);
	});

	it('sin vocal no ocupa columna', () => {
		expect(gojuonColumn('n')).toBeNull();
	});
});

describe('buildGojuonRows', () => {
	it('coloca cada carácter en la columna de su vocal', () => {
		const rows = buildGojuonRows([
			entry('あ', 'a', 'a'),
			entry('い', 'i', 'a'),
			entry('う', 'u', 'a'),
			entry('え', 'e', 'a'),
			entry('お', 'o', 'a'),
		]);

		expect(rows).toHaveLength(1);
		expect(rows[0].label).toBe('a');
		expect(rows[0].cells.map((cell) => cell?.prompt)).toEqual([
			'あ',
			'い',
			'う',
			'え',
			'お',
		]);
	});

	it('deja huecos donde el silabario no tiene carácter', () => {
		const rows = buildGojuonRows([
			entry('や', 'ya', 'ya'),
			entry('ゆ', 'yu', 'ya'),
			entry('よ', 'yo', 'ya'),
		]);

		expect(rows[0].cells.map((cell) => cell?.prompt ?? null)).toEqual([
			'や',
			null,
			'ゆ',
			null,
			'よ',
		]);
	});

	it('coloca el ん en el primer hueco de su fila', () => {
		const rows = buildGojuonRows([entry('ん', 'n', 'n')]);

		expect(rows[0].label).toBe('n');
		expect(rows[0].cells[0]?.prompt).toBe('ん');
	});

	it('ordena las filas según el gojūon, no según llegan', () => {
		const rows = buildGojuonRows([
			entry('か', 'ka', 'ka'),
			entry('あ', 'a', 'a'),
			entry('さ', 'sa', 'sa'),
		]);

		expect(rows.map((row) => row.rowGroup)).toEqual(['a', 'ka', 'sa']);
	});

	it('deja las filas desconocidas al final', () => {
		const rows = buildGojuonRows([
			entry('X', 'xa', 'zz'),
			entry('あ', 'a', 'a'),
		]);

		expect(rows.map((row) => row.rowGroup)).toEqual(['a', 'zz']);
	});

	it('con una lista vacía no devuelve filas', () => {
		expect(buildGojuonRows([])).toEqual([]);
	});

	it('sin fila conocida, agrupa todo bajo una etiqueta vacía', () => {
		const rows = buildGojuonRows([entry('あ', 'a', null)]);

		expect(rows).toHaveLength(1);
		expect(rows[0].label).toBe('');
	});
});
