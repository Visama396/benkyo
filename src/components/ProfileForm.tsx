import { useEffect, useState, type FormEvent } from 'react';

import { notifyAccountUpdated } from '../lib/account-events';
import {
	DISPLAY_NAME_MAX_LENGTH,
	PASSWORD_MIN_LENGTH,
	changePassword,
	getCurrentAccount,
	updateDisplayName,
	validatePasswordConfirmation,
	type Account,
} from '../lib/supabase/auth';

type StatusKind = 'ok' | 'warn' | 'error';
type Status = { kind: StatusKind; text: string } | null;

const fieldClass =
	'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition-colors focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400';

const buttonClass =
	'self-start rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-700 disabled:opacity-50';

const statusClass: Record<StatusKind, string> = {
	ok: 'text-sm text-emerald-700',
	warn: 'text-sm text-amber-700',
	error: 'text-sm text-red-600',
};

function StatusMessage({ status }: { status: Status }) {
	if (!status) {
		return null;
	}

	return (
		<p
			role={status.kind === 'error' ? 'alert' : 'status'}
			className={statusClass[status.kind]}
		>
			{status.text}
		</p>
	);
}

export default function ProfileForm() {
	const [account, setAccount] = useState<Account | null>(null);
	const [ready, setReady] = useState(false);

	const [displayName, setDisplayName] = useState('');
	const [displayStatus, setDisplayStatus] = useState<Status>(null);
	const [savingDisplayName, setSavingDisplayName] = useState(false);

	const [password, setPassword] = useState('');
	const [confirmation, setConfirmation] = useState('');
	const [passwordStatus, setPasswordStatus] = useState<Status>(null);
	const [savingPassword, setSavingPassword] = useState(false);

	useEffect(() => {
		let active = true;

		getCurrentAccount()
			.then((current) => {
				if (!active) {
					return;
				}

				setAccount(current);
				setDisplayName(
					current?.display_name?.trim() || current?.username || '',
				);
				setReady(true);
			})
			.catch(() => {
				if (active) {
					setReady(true);
				}
			});

		return () => {
			active = false;
		};
	}, []);

	async function handleDisplayName(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();

		if (!account || savingDisplayName) {
			return;
		}

		setDisplayStatus(null);
		setSavingDisplayName(true);

		const result = await updateDisplayName(account.username, displayName);

		if (!result.ok) {
			setDisplayStatus({ kind: 'error', text: result.error });
			setSavingDisplayName(false);
			return;
		}

		setAccount(result.account);
		notifyAccountUpdated();
		setDisplayStatus({ kind: 'ok', text: 'Nombre visible guardado.' });
		setSavingDisplayName(false);
	}

	async function handlePassword(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();

		if (savingPassword) {
			return;
		}

		const mismatch = validatePasswordConfirmation(password, confirmation);
		if (mismatch) {
			setPasswordStatus({ kind: 'error', text: mismatch });
			return;
		}

		setPasswordStatus(null);
		setSavingPassword(true);

		const result = await changePassword(password);

		if (!result.ok) {
			setPasswordStatus({ kind: 'error', text: result.error });
			setSavingPassword(false);
			return;
		}

		setPassword('');
		setConfirmation('');
		setPasswordStatus(
			result.othersSignedOut
				? {
						kind: 'ok',
						text: 'Contraseña actualizada. Se ha cerrado la sesión en los demás dispositivos.',
					}
				: {
						kind: 'warn',
						text: 'Contraseña actualizada, pero no se han podido cerrar las demás sesiones.',
					},
		);
		setSavingPassword(false);
	}

	if (!ready) {
		return <p className="text-sm text-slate-500">Cargando…</p>;
	}

	if (!account) {
		return (
			<div className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4">
				<p className="text-sm text-slate-600">
					No has iniciado sesión, así que no hay perfil que cambiar.
				</p>
				<a href="/login" className={buttonClass}>
					Acceder
				</a>
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-6">
			<section className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4">
				<div>
					<h2 className="text-lg font-semibold">Cuenta</h2>
					<p className="text-sm text-slate-500">
						Usuario: <span className="font-medium">@{account.username}</span>.
						El usuario no se puede cambiar.
					</p>
				</div>

				<form onSubmit={handleDisplayName} className="flex flex-col gap-3">
					<div className="flex flex-col gap-1">
						<label htmlFor="display-name" className="text-sm font-medium">
							Nombre visible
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
						<p className="text-xs text-slate-500">
							Es el nombre que se muestra en la aplicación, por ejemplo en el
							menú de cuenta.
						</p>
					</div>

					<StatusMessage status={displayStatus} />

					<button
						type="submit"
						disabled={savingDisplayName || !displayName.trim()}
						className={buttonClass}
					>
						{savingDisplayName ? 'Guardando…' : 'Guardar nombre'}
					</button>
				</form>
			</section>

			<section className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4">
				<div>
					<h2 className="text-lg font-semibold">Contraseña</h2>
					<p className="text-sm text-slate-500">
						Cambia la contraseña de tu cuenta. Se cerrará la sesión en los demás
						dispositivos, pero esta se queda abierta.
					</p>
				</div>

				<form onSubmit={handlePassword} className="flex flex-col gap-3">
					<div className="flex flex-col gap-1">
						<label htmlFor="new-password" className="text-sm font-medium">
							Contraseña nueva
						</label>
						<input
							id="new-password"
							name="new-password"
							type="password"
							autoComplete="new-password"
							required
							minLength={PASSWORD_MIN_LENGTH}
							value={password}
							onChange={(event) => setPassword(event.target.value)}
							className={fieldClass}
						/>
					</div>

					<div className="flex flex-col gap-1">
						<label htmlFor="confirm-password" className="text-sm font-medium">
							Repite la contraseña
						</label>
						<input
							id="confirm-password"
							name="confirm-password"
							type="password"
							autoComplete="new-password"
							required
							minLength={PASSWORD_MIN_LENGTH}
							value={confirmation}
							onChange={(event) => setConfirmation(event.target.value)}
							className={fieldClass}
						/>
					</div>

					<StatusMessage status={passwordStatus} />

					<button
						type="submit"
						disabled={savingPassword || !password || !confirmation}
						className={buttonClass}
					>
						{savingPassword ? 'Guardando…' : 'Cambiar contraseña'}
					</button>
				</form>
			</section>
		</div>
	);
}
