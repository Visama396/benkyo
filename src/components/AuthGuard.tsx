import { useEffect } from 'react';

import { isPublicPath, loginHref, sanitizeRedirect } from '../lib/navigation';
import { getSupabaseBrowserClient } from '../lib/supabase/client';

interface Props {
	/** Ruta actual, para volver a ella después de iniciar sesión. */
	pathname: string;
}

/**
 * Guardián de rutas del lado del cliente.
 *
 * Las páginas se generan como estáticas y la sesión vive en el navegador
 * (localStorage), así que el servidor no puede decidir antes de hidratar. Este
 * islote manda a `/login` cuando no hay sesión y vuelve a la ruta original
 * después de entrar. La protección real de los datos sigue siendo RLS: el
 * guardián solo evita pasearse por pantallas que no van a cargar nada.
 *
 * En `/login` hace lo contrario: si ya hay sesión, vuelve al destino guardado
 * (o a «Hoy») en lugar de mostrar el formulario otra vez.
 */
export default function AuthGuard({ pathname }: Props) {
	useEffect(() => {
		const supabase = getSupabaseBrowserClient();
		let active = true;

		async function check() {
			try {
				const {
					data: { session },
				} = await supabase.auth.getSession();

				if (!active) {
					return;
				}

				if (isPublicPath(pathname)) {
					if (!session) {
						return;
					}

					const next = new URLSearchParams(window.location.search).get('next');
					const target = sanitizeRedirect(next);

					window.location.replace(isPublicPath(target) ? '/' : target);
					return;
				}

				if (!session) {
					window.location.replace(loginHref(pathname, window.location.search));
				}
			} catch {
				// Si no se puede comprobar la sesión (por ejemplo, sin red), no se
				// redirige: cada pantalla muestra su propio error y se puede reintentar.
			}
		}

		void check();

		// Al cerrar sesión desde cualquier pantalla se vuelve al acceso.
		const { data } = supabase.auth.onAuthStateChange((event) => {
			if (!active) {
				return;
			}

			if (event === 'SIGNED_OUT' && !isPublicPath(pathname)) {
				window.location.replace(loginHref(pathname, window.location.search));
			}
		});

		return () => {
			active = false;
			data.subscription.unsubscribe();
		};
	}, [pathname]);

	return null;
}
