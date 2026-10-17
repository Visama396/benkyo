/**
 * Lectura y validación de las variables de entorno de Supabase.
 *
 * Centraliza el acceso a `import.meta.env` para que los fallos de configuración
 * sean visibles y accionables en lugar de provocar errores confusos más adelante.
 */

export function requireEnv(value: unknown, name: string): string {
	if (typeof value !== 'string' || value.trim() === '') {
		throw new Error(
			`Falta la variable de entorno ${name}. Copia .env.example a .env y completa los valores.`,
		);
	}

	return value;
}

const env = import.meta.env as Record<string, unknown>;

export interface SupabasePublicConfig {
	url: string;
	anonKey: string;
}

/** Configuración pública de Supabase (clave anónima, sujeta a RLS). */
export function getSupabasePublicConfig(): SupabasePublicConfig {
	return {
		url: requireEnv(env.PUBLIC_SUPABASE_URL, 'PUBLIC_SUPABASE_URL'),
		anonKey: requireEnv(
			env.PUBLIC_SUPABASE_ANON_KEY,
			'PUBLIC_SUPABASE_ANON_KEY',
		),
	};
}
