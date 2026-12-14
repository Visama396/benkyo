/** Elementos de navegación principal de la aplicación. */
export interface NavItem {
	href: string;
	label: string;
}

export const NAV_ITEMS: NavItem[] = [
	{ href: '/', label: 'Hoy' },
	{ href: '/study', label: 'Estudio' },
	{ href: '/courses', label: 'Cursos' },
	{ href: '/reading', label: 'Lectura' },
	{ href: '/progress', label: 'Progreso' },
	{ href: '/dictionary', label: 'Diccionario' },
];

/** Rutas que se pueden ver sin sesión. */
export const PUBLIC_PATHS: readonly string[] = ['/login'];

/** Quita las barras finales para comparar rutas de forma estable. */
export function normalizePath(pathname: string): string {
	if (pathname.length > 1) {
		const withoutTrailingSlashes = pathname.replace(/\/+$/, '');
		return withoutTrailingSlashes === '' ? '/' : withoutTrailingSlashes;
	}

	return pathname;
}

/**
 * Devuelve un destino interno seguro para redirigir tras el acceso.
 *
 * El parámetro `?next=` lo controla quien enlaza, así que se descartan los
 * destinos externos o de protocolo (`https://…`, `//host`, `/\host`) para no
 * abrir una redirección.
 */
export function sanitizeRedirect(
	path: string | null | undefined,
	fallback = '/',
): string {
	if (!path || !path.startsWith('/')) {
		return fallback;
	}

	if (path.startsWith('//') || path.startsWith('/\\')) {
		return fallback;
	}

	return path;
}

/**
 * Indica si una ruta se puede abrir sin sesión. Las rutas públicas y sus
 * subrutas lo son; el resto exige una cuenta.
 */
export function isPublicPath(pathname: string): boolean {
	const current = normalizePath(pathname);

	return PUBLIC_PATHS.some(
		(path) => current === path || current.startsWith(`${path}/`),
	);
}

/**
 * Ruta de acceso que recuerda a dónde volver. La query se conserva para no
 * perder filtros al iniciar sesión.
 */
export function loginHref(pathname: string, search = ''): string {
	const target = `${normalizePath(pathname)}${search}`;

	if (target === '/') {
		return '/login';
	}

	return `/login?next=${encodeURIComponent(target)}`;
}

/**
 * Indica si un elemento de navegación corresponde a la ruta actual.
 * Una sección sigue activa en sus subrutas, por ejemplo `/study/kanji`.
 */
export function isActiveNavItem(pathname: string, href: string): boolean {
	const current = normalizePath(pathname);
	const target = normalizePath(href);

	if (target === '/') {
		return current === '/';
	}

	return current === target || current.startsWith(`${target}/`);
}
