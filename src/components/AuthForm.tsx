import { useState, type FormEvent } from 'react';

import { sanitizeRedirect } from '../lib/navigation';
import {
	DISPLAY_NAME_MAX_LENGTH,
	PASSWORD_MIN_LENGTH,
	USERNAME_MAX_LENGTH,
	login,
	register,
} from '../lib/supabase/auth';

interface Props {
	/** Ruta interna a la que volver tras iniciar sesión. */
	next?: string;
}

type Mode = 'login' | 'register';

const fieldClass =
	'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition-colors focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400';

const tabClass = (isActive: boolean) =>
	[
		'flex-1 rounded-md px-3 py-2.5 text-sm font-medium transition-colors',
		isActive
			? 'bg-white text-slate-900 shadow-sm'
			: 'text-slate-600 hover:text-slate-900',
	].join(' ');

export default function AuthForm({ next }: Props) {
	const [mode, setMode] = useState<Mode>('login');
	const [username, setUsername] = useState('');
	const [password, setPassword] = useState('');
	const [displayName, setDisplayName] = useState('');
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);

	function switchMode(nextMode: Mode) {
		setMode(nextMode);
		setError(null);
	}

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();

		if (loading) {
			return;
		}

		setError(null);
		setLoading(true);

		const result =
			mode === 'register'
				? await register(username, password, displayName)
				: await login(username, password);

		if (!result.ok) {
			setError(result.error);
			setLoading(false);
			return;
		}

		// Recarga completa: el Layout vuelve a montar el menú de cuenta ya con
		// la sesión nueva.
		window.location.assign(sanitizeRedirect(next));
	}

	return (
		<div className="rounded-xl border border-slate-200 p-4">
			<div className="mb-4 flex gap-1 rounded-lg bg-slate-100 p-1">
				<button
					type="button"
					aria-pressed={mode === 'login'}
					onClick={() => switchMode('login')}
					className={tabClass(mode === 'login')}
				>
					Entrar
				</button>
				<button
					type="button"
					aria-pressed={mode === 'register'}
					onClick={() => switchMode('register')}
					className={tabClass(mode === 'register')}
				>
					Crear cuenta
				</button>
			</div>

			<form onSubmit={handleSubmit} className="flex flex-col gap-3">
				<div className="flex flex-col gap-1">
					<label htmlFor="username" className="text-sm font-medium">
						Usuario
					</label>
					<input
						id="username"
						name="username"
						type="text"
						autoComplete="username"
						autoCapitalize="none"
						required
						maxLength={USERNAME_MAX_LENGTH}
						value={username}
						onChange={(event) => setUsername(event.target.value.toLowerCase())}
						className={fieldClass}
					/>
				</div>

				{mode === 'register' && (
					<div className="flex flex-col gap-1">
						<label htmlFor="display-name" className="text-sm font-medium">
							Nombre visible <span className="text-slate-500">(opcional)</span>
						</label>
						<input
							id="display-name"
							name="display-name"
							type="text"
							autoComplete="nickname"
							maxLength={DISPLAY_NAME_MAX_LENGTH}
							value={displayName}
							onChange={(event) => setDisplayName(event.target.value)}
							className={fieldClass}
						/>
					</div>
				)}

				<div className="flex flex-col gap-1">
					<label htmlFor="password" className="text-sm font-medium">
						Contraseña
					</label>
					<input
						id="password"
						name="password"
						type="password"
						autoComplete={
							mode === 'register' ? 'new-password' : 'current-password'
						}
						required
						minLength={PASSWORD_MIN_LENGTH}
						value={password}
						onChange={(event) => setPassword(event.target.value)}
						className={fieldClass}
					/>
				</div>

				{error && (
					<p role="alert" className="text-sm text-red-600">
						{error}
					</p>
				)}

				<button
					type="submit"
					disabled={loading || !username.trim() || !password}
					className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-700 disabled:opacity-50"
				>
					{loading
						? 'Un momento…'
						: mode === 'register'
							? 'Crear cuenta'
							: 'Entrar'}
				</button>
			</form>

			<p className="mt-4 text-xs text-slate-500">
				No hace falta correo electrónico: la cuenta solo usa usuario y
				contraseña.
			</p>
		</div>
	);
}
