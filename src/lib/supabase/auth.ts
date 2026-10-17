/**
 * Autenticación con Supabase Auth, siguiendo la convención de los demás
 * proyectos de esta base de datos:
 *
 * - El nombre de usuario se convierte en un correo falso `${username}@app.local`,
 *   así no hace falta una dirección real ni servidor de correo.
 * - La identidad de la aplicación vive en la tabla compartida `accounts`
 *   (`account_id` en las tablas propias).
 * - La fila de `accounts` se crea o enlaza con la función existente
 *   `ensure_account_link`, que trabaja con `auth.uid()` del token verificado.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import { getSupabaseBrowserClient } from './client';

export interface Account {
	id: string;
	username: string;
	display_name: string | null;
}

export type AuthResult =
	{ ok: true; account: Account } | { ok: false; error: string };

export type ChangePasswordResult =
	{ ok: true; othersSignedOut: boolean } | { ok: false; error: string };

export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 16;
export const PASSWORD_MIN_LENGTH = 4;
export const DISPLAY_NAME_MAX_LENGTH = 20;

const FAKE_EMAIL_DOMAIN = 'app.local';

/** Correo falso que Supabase Auth acepta sin verificación real. */
export function fakeEmail(username: string): string {
	return `${normalizeUsername(username)}@${FAKE_EMAIL_DOMAIN}`;
}

/** Los nombres de usuario se guardan y se comparan en minúsculas. */
export function normalizeUsername(username: string): string {
	return username.trim().toLowerCase();
}

/** Devuelve el motivo del rechazo, o `null` si el nombre de usuario es válido. */
export function validateUsername(username: string): string | null {
	const clean = normalizeUsername(username);

	if (
		clean.length < USERNAME_MIN_LENGTH ||
		clean.length > USERNAME_MAX_LENGTH
	) {
		return `El usuario debe tener entre ${USERNAME_MIN_LENGTH} y ${USERNAME_MAX_LENGTH} caracteres.`;
	}

	if (!/^[a-z0-9_]+$/.test(clean)) {
		return 'El usuario solo puede contener letras minúsculas, números y guiones bajos.';
	}

	return null;
}

/** Devuelve el motivo del rechazo, o `null` si la contraseña es válida. */
export function validatePassword(password: string): string | null {
	if (password.length < PASSWORD_MIN_LENGTH) {
		return `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`;
	}

	return null;
}

/**
 * Comprueba que la contraseña y su confirmación coinciden.
 * Devuelve el motivo del rechazo, o `null` si son iguales.
 */
export function validatePasswordConfirmation(
	password: string,
	confirmation: string,
): string | null {
	if (password !== confirmation) {
		return 'Las contraseñas no coinciden.';
	}

	return null;
}

/**
 * Traduce los mensajes genéricos de Supabase Auth a algo accionable.
 * Sin esto, «Invalid login credentials» y «Email not confirmed» se confunden.
 */
export function friendlyAuthError(message?: string): string {
	if (!message) {
		return 'Usuario o contraseña incorrectos.';
	}

	if (/invalid login credentials/i.test(message)) {
		return 'Usuario o contraseña incorrectos.';
	}

	if (/email not confirmed/i.test(message)) {
		return 'La cuenta no puede iniciar sesión: el proyecto exige confirmar el correo y las cuentas usan un correo interno. Desactiva la confirmación en Supabase Auth.';
	}

	if (/user already registered|already been registered/i.test(message)) {
		return 'Ese nombre de usuario ya está en uso.';
	}

	return message;
}

function toAccount(row: {
	id: string;
	username: string;
	display_name: string | null;
}): Account {
	return {
		id: row.id,
		username: row.username,
		display_name: row.display_name,
	};
}

/**
 * Cuenta de la aplicación asociada a la sesión actual, o `null` si no hay
 * sesión o todavía no está enlazada.
 */
export async function getCurrentAccount(
	client?: SupabaseClient,
): Promise<Account | null> {
	const supabase = client ?? getSupabaseBrowserClient();

	const {
		data: { user },
	} = await supabase.auth.getUser();

	if (!user) {
		return null;
	}

	const { data, error } = await supabase
		.from('accounts')
		.select('id, username, display_name')
		.eq('auth_id', user.id)
		.maybeSingle();

	if (error || !data) {
		return null;
	}

	return toAccount(data);
}

/** Crea la fila de `accounts` para el usuario autenticado y la devuelve. */
async function linkAccount(
	username: string,
	displayName: string,
	client: SupabaseClient,
): Promise<Account | null> {
	const { data, error } = await client.rpc('ensure_account_link', {
		p_username: username,
		p_display_name: displayName,
	});

	if (error || !data) {
		return null;
	}

	return toAccount(data);
}

/**
 * Registra un usuario nuevo: crea el usuario de Supabase Auth y enlaza su fila
 * de `accounts`.
 */
export async function register(
	username: string,
	password: string,
	displayName?: string,
	client?: SupabaseClient,
): Promise<AuthResult> {
	const usernameError = validateUsername(username);
	if (usernameError) {
		return { ok: false, error: usernameError };
	}

	const passwordError = validatePassword(password);
	if (passwordError) {
		return { ok: false, error: passwordError };
	}

	const clean = normalizeUsername(username);
	const name = displayName?.trim() || clean;
	const supabase = client ?? getSupabaseBrowserClient();

	// Avisar antes de crear el usuario de Auth: el correo falso es único por
	// nombre de usuario, así que un duplicado daría un error menos claro.
	const { data: existing } = await supabase
		.from('accounts')
		.select('id')
		.eq('username', clean)
		.maybeSingle();

	if (existing) {
		return { ok: false, error: 'Ese nombre de usuario ya está en uso.' };
	}

	const { data, error } = await supabase.auth.signUp({
		email: fakeEmail(clean),
		password,
		options: { data: { username: clean, display_name: name } },
	});

	if (error) {
		return { ok: false, error: friendlyAuthError(error.message) };
	}

	if (!data.user) {
		return { ok: false, error: 'No se pudo crear la cuenta.' };
	}

	const account = await linkAccount(clean, name, supabase);

	if (!account) {
		return { ok: false, error: 'No se pudo crear el perfil de la cuenta.' };
	}

	return { ok: true, account };
}

/** Inicia sesión con usuario y contraseña. */
export async function login(
	username: string,
	password: string,
	client?: SupabaseClient,
): Promise<AuthResult> {
	const clean = normalizeUsername(username);
	const supabase = client ?? getSupabaseBrowserClient();

	const { data, error } = await supabase.auth.signInWithPassword({
		email: fakeEmail(clean),
		password,
	});

	if (error || !data.user) {
		return { ok: false, error: friendlyAuthError(error?.message) };
	}

	// Conservar el nombre visible guardado: `ensure_account_link` lo sobrescribe
	// cuando recibe un valor no vacío, así que solo se enlaza si falta la fila.
	const existing = await getCurrentAccount(supabase);
	if (existing) {
		return { ok: true, account: existing };
	}

	const account = await linkAccount(clean, clean, supabase);

	if (!account) {
		return { ok: false, error: 'No se pudo cargar el perfil de la cuenta.' };
	}

	return { ok: true, account };
}

/** Cierra la sesión actual. */
export async function logout(client?: SupabaseClient): Promise<void> {
	const supabase = client ?? getSupabaseBrowserClient();
	await supabase.auth.signOut();
}

/** Cambia el nombre visible del usuario autenticado. */
export async function updateDisplayName(
	username: string,
	displayName: string,
	client?: SupabaseClient,
): Promise<AuthResult> {
	const clean = displayName.trim();

	if (!clean) {
		return { ok: false, error: 'El nombre visible no puede estar vacío.' };
	}

	if (clean.length > DISPLAY_NAME_MAX_LENGTH) {
		return {
			ok: false,
			error: `El nombre visible no puede superar los ${DISPLAY_NAME_MAX_LENGTH} caracteres.`,
		};
	}

	const supabase = client ?? getSupabaseBrowserClient();

	const { data, error } = await supabase.rpc('ensure_account_link', {
		p_username: normalizeUsername(username),
		p_display_name: clean,
	});

	if (error || !data) {
		return {
			ok: false,
			error: error?.message ?? 'No se pudo actualizar el nombre visible.',
		};
	}

	return { ok: true, account: toAccount(data) };
}

/**
 * Cambia la contraseña del usuario autenticado.
 *
 * Después cierra las demás sesiones: si la contraseña se ha filtrado, los otros
 * dispositivos pierden el acceso. El ámbito `others` no cierra la sesión actual.
 * `othersSignedOut` indica si ese cierre se pudo completar.
 */
export async function changePassword(
	newPassword: string,
	client?: SupabaseClient,
): Promise<ChangePasswordResult> {
	const passwordError = validatePassword(newPassword);
	if (passwordError) {
		return { ok: false, error: passwordError };
	}

	const supabase = client ?? getSupabaseBrowserClient();
	const { error } = await supabase.auth.updateUser({ password: newPassword });

	if (error) {
		return { ok: false, error: friendlyAuthError(error.message) };
	}

	const { error: othersError } = await supabase.auth.signOut({
		scope: 'others',
	});

	return { ok: true, othersSignedOut: !othersError };
}
