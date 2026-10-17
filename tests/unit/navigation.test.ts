import { describe, expect, it } from 'vitest';

import {
	isActiveNavItem,
	NAV_ITEMS,
	normalizePath,
	sanitizeRedirect,
} from '../../src/lib/navigation';

describe('normalizePath', () => {
	it('elimina las barras finales', () => {
		expect(normalizePath('/study/')).toBe('/study');
		expect(normalizePath('/study///')).toBe('/study');
	});

	it('conserva la raíz', () => {
		expect(normalizePath('/')).toBe('/');
	});

	it('deja intactas las rutas sin barra final', () => {
		expect(normalizePath('/dictionary')).toBe('/dictionary');
	});
});

describe('isActiveNavItem', () => {
	it('marca cada sección en su propia ruta', () => {
		for (const item of NAV_ITEMS) {
			expect(isActiveNavItem(item.href, item.href)).toBe(true);
		}
	});

	it('mantiene la sección activa en sus subrutas', () => {
		expect(isActiveNavItem('/study/kanji', '/study')).toBe(true);
		expect(isActiveNavItem('/courses/n5/lesson-1', '/courses')).toBe(true);
	});

	it('ignora las barras finales', () => {
		expect(isActiveNavItem('/study/', '/study')).toBe(true);
		expect(isActiveNavItem('/study', '/study/')).toBe(true);
	});

	it('no confunde secciones con prefijos parecidos', () => {
		expect(isActiveNavItem('/studyx', '/study')).toBe(false);
		expect(isActiveNavItem('/courses-old', '/courses')).toBe(false);
	});

	it('solo activa la raíz en la raíz', () => {
		expect(isActiveNavItem('/', '/')).toBe(true);
		expect(isActiveNavItem('/study', '/')).toBe(false);
		expect(isActiveNavItem('/dictionary', '/')).toBe(false);
	});
});

describe('sanitizeRedirect', () => {
	it('acepta rutas internas', () => {
		expect(sanitizeRedirect('/study')).toBe('/study');
		expect(sanitizeRedirect('/courses/n5')).toBe('/courses/n5');
	});

	it('usa la raíz cuando no hay destino', () => {
		expect(sanitizeRedirect(null)).toBe('/');
		expect(sanitizeRedirect(undefined)).toBe('/');
		expect(sanitizeRedirect('')).toBe('/');
	});

	it('descarta destinos externos o de protocolo', () => {
		expect(sanitizeRedirect('https://example.com')).toBe('/');
		expect(sanitizeRedirect('//example.com')).toBe('/');
		expect(sanitizeRedirect('/\\example.com')).toBe('/');
	});

	it('permite indicar otro destino por defecto', () => {
		expect(sanitizeRedirect('https://example.com', '/login')).toBe('/login');
	});
});
