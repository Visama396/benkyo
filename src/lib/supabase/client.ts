import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { getSupabasePublicConfig } from './env';

let browserClient: SupabaseClient | undefined;

/**
 * Cliente de Supabase para el navegador.
 *
 * Usa la clave anónima, por lo que todo acceso depende de las políticas RLS.
 * Se reutiliza una única instancia por pestaña.
 */
export function getSupabaseBrowserClient(): SupabaseClient {
	if (!browserClient) {
		const { url, anonKey } = getSupabasePublicConfig();
		browserClient = createClient(url, anonKey);
	}

	return browserClient;
}
