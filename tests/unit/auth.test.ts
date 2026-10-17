import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';

import {
	changePassword,
	fakeEmail,
	friendlyAuthError,
	getCurrentAccount,
	login,
	normalizeUsername,
	register,
	updateDisplayName,
	validatePassword,
	validatePasswordConfirmation,
	validateUsername,
} from '../../src/lib/supabase/auth';

const ACCOUNT_ROW = {
	id: 'account-1',
	username: 'victor',
	display_name: 'Víctor',
};

interface StubOptions {
	accountRow?: unknown;
	rpcResult?: { data: unknown; error: unknown };
	signUpResult?: { data: unknown; error: unknown };
	signInResult?: { data: unknown; error: unknown };
	signOutResult?: { error: unknown };
	updateUserResult?: { error: unknown };
	user?: { id: string } | null;
}

/** Cliente falso: evita red y variables de entorno en las pruebas unitarias. */
function stubClient(options: StubOptions = {}): SupabaseClient {
	const {
		accountRow = null,
		rpcResult,
		signUpResult,
		signInResult,
		signOutResult,
		updateUserResult,
	} = options;
	const user =
		options.user === undefined ? { id: 'auth-user-1' } : options.user;

	return {
		auth: {
			getUser: async () => ({ data: { user } }),
			signUp: async () =>
				signUpResult ?? { data: { user: { id: 'auth-user-1' } }, error: null },
			signInWithPassword: async () =>
				signInResult ?? { data: { user: { id: 'auth-user-1' } }, error: null },
			signOut: async () => signOutResult ?? { error: null },
			updateUser: async () => updateUserResult ?? { error: null },
		},
		from: () => ({
			select: () => ({
				eq: () => ({
					maybeSingle: async () => ({ data: accountRow, error: null }),
				}),
			}),
		}),
		rpc: async () => rpcResult ?? { data: ACCOUNT_ROW, error: null },
	} as unknown as SupabaseClient;
}

describe('fakeEmail', () => {
	it('convierte el usuario en un correo interno', () => {
		expect(fakeEmail('visama')).toBe('visama@app.local');
	});

	it('normaliza antes de componer el correo', () => {
		expect(fakeEmail('  Visama  ')).toBe('visama@app.local');
	});
});

describe('normalizeUsername', () => {
	it('recorta y pasa a minúsculas', () => {
		expect(normalizeUsername('  ViSama_1 ')).toBe('visama_1');
	});
});

describe('validateUsername', () => {
	it('acepta nombres válidos', () => {
		expect(validateUsername('victor9')).toBeNull();
		expect(validateUsername('a_b')).toBeNull();
	});

	it('rechaza nombres demasiado cortos o largos', () => {
		expect(validateUsername('ab')).toMatch(/entre 3 y 16/);
		expect(validateUsername('a'.repeat(17))).toMatch(/entre 3 y 16/);
	});

	it('rechaza caracteres no permitidos', () => {
		expect(validateUsername('victor-sanchez')).toMatch(/letras minúsculas/);
		expect(validateUsername('víctor')).toMatch(/letras minúsculas/);
		expect(validateUsername('con espacio')).toMatch(/letras minúsculas/);
	});
});

describe('validatePassword', () => {
	it('exige una longitud mínima', () => {
		expect(validatePassword('123')).toMatch(/al menos 4/);
		expect(validatePassword('1234')).toBeNull();
	});
});

describe('validatePasswordConfirmation', () => {
	it('acepta contraseñas iguales', () => {
		expect(validatePasswordConfirmation('secreto', 'secreto')).toBeNull();
	});

	it('rechaza contraseñas distintas', () => {
		expect(validatePasswordConfirmation('secreto', 'secreta')).toMatch(
			/no coinciden/,
		);
	});

	it('distingue mayúsculas y espacios', () => {
		expect(validatePasswordConfirmation('Secreto', 'secreto')).toMatch(
			/no coinciden/,
		);
		expect(validatePasswordConfirmation('secreto ', 'secreto')).toMatch(
			/no coinciden/,
		);
	});
});

describe('friendlyAuthError', () => {
	it('traduce los errores conocidos de Supabase Auth', () => {
		expect(friendlyAuthError('Invalid login credentials')).toBe(
			'Usuario o contraseña incorrectos.',
		);
		expect(friendlyAuthError('Email not confirmed')).toMatch(
			/confirmar el correo/,
		);
		expect(friendlyAuthError('User already registered')).toMatch(
			/ya está en uso/,
		);
	});

	it('usa un mensaje propio cuando no hay detalle', () => {
		expect(friendlyAuthError()).toBe('Usuario o contraseña incorrectos.');
	});

	it('conserva los mensajes desconocidos', () => {
		expect(friendlyAuthError('Database error saving new user')).toBe(
			'Database error saving new user',
		);
	});
});

describe('validación previa a la red', () => {
	// Si la validación falla no debe hacer falta ni cliente ni entorno.
	it('register rechaza datos inválidos antes de crear el cliente', async () => {
		await expect(register('ab', '1234')).resolves.toEqual({
			ok: false,
			error: expect.stringMatching(/entre 3 y 16/),
		});

		await expect(register('victor', '123')).resolves.toEqual({
			ok: false,
			error: expect.stringMatching(/al menos 4/),
		});
	});

	it('updateDisplayName rechaza un nombre visible vacío', async () => {
		await expect(updateDisplayName('victor', '   ')).resolves.toEqual({
			ok: false,
			error: expect.stringMatching(/vacío/),
		});
	});
});

describe('register', () => {
	it('avisa cuando el nombre de usuario ya existe', async () => {
		const result = await register(
			'victor',
			'1234',
			undefined,
			stubClient({ accountRow: { id: 'account-1' } }),
		);

		expect(result).toEqual({
			ok: false,
			error: 'Ese nombre de usuario ya está en uso.',
		});
	});

	it('enlaza la cuenta con ensure_account_link al registrarse', async () => {
		const result = await register(
			' Victor ',
			'1234',
			'Víctor Sánchez',
			stubClient(),
		);

		expect(result).toEqual({ ok: true, account: ACCOUNT_ROW });
	});

	it('traduce el error de Supabase Auth', async () => {
		const result = await register(
			'victor',
			'1234',
			undefined,
			stubClient({
				signUpResult: {
					data: { user: null },
					error: { message: 'Invalid login credentials' },
				},
			}),
		);

		expect(result).toEqual({
			ok: false,
			error: 'Usuario o contraseña incorrectos.',
		});
	});

	it('falla si no se puede crear la fila de accounts', async () => {
		const result = await register(
			'victor',
			'1234',
			undefined,
			stubClient({ rpcResult: { data: null, error: { message: 'boom' } } }),
		);

		expect(result).toMatchObject({ ok: false });
	});
});

describe('login', () => {
	it('devuelve la cuenta existente sin volver a enlazarla', async () => {
		const result = await login(
			'victor',
			'1234',
			stubClient({ accountRow: ACCOUNT_ROW }),
		);

		expect(result).toEqual({ ok: true, account: ACCOUNT_ROW });
	});

	it('enlaza la cuenta cuando aún no existe la fila', async () => {
		const result = await login('victor', '1234', stubClient());

		expect(result).toEqual({ ok: true, account: ACCOUNT_ROW });
	});

	it('traduce las credenciales incorrectas', async () => {
		const result = await login(
			'victor',
			'incorrecta',
			stubClient({
				signInResult: {
					data: { user: null },
					error: { message: 'Invalid login credentials' },
				},
			}),
		);

		expect(result).toEqual({
			ok: false,
			error: 'Usuario o contraseña incorrectos.',
		});
	});
});

describe('getCurrentAccount', () => {
	it('devuelve null sin sesión', async () => {
		await expect(
			getCurrentAccount(stubClient({ user: null })),
		).resolves.toBeNull();
	});

	it('devuelve la cuenta enlazada', async () => {
		await expect(
			getCurrentAccount(stubClient({ accountRow: ACCOUNT_ROW })),
		).resolves.toEqual(ACCOUNT_ROW);
	});
});

describe('changePassword', () => {
	it('rechaza contraseñas cortas sin llamar a Supabase', async () => {
		const result = await changePassword('123', stubClient());

		expect(result.ok).toBe(false);
		expect(result).toMatchObject({
			error: expect.stringMatching(/al menos 4/),
		});
	});

	it('cambia la contraseña y cierra las demás sesiones', async () => {
		const result = await changePassword('secreto', stubClient());

		expect(result).toEqual({ ok: true, othersSignedOut: true });
	});

	it('avisa si no se pudieron cerrar las demás sesiones', async () => {
		const result = await changePassword(
			'secreto',
			stubClient({ signOutResult: { error: { message: 'red caída' } } }),
		);

		// La contraseña sí se cambió, así que no es un error total.
		expect(result).toEqual({ ok: true, othersSignedOut: false });
	});

	it('traduce el error de Supabase', async () => {
		const result = await changePassword(
			'secreto',
			stubClient({
				updateUserResult: {
					error: { message: 'Invalid login credentials' },
				},
			}),
		);

		expect(result).toEqual({
			ok: false,
			error: 'Usuario o contraseña incorrectos.',
		});
	});
});
