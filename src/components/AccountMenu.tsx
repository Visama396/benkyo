import { useEffect, useState } from 'react';

import { onAccountUpdated } from '../lib/account-events';
import { getCurrentAccount, logout, type Account } from '../lib/supabase/auth';
import { getSupabaseBrowserClient } from '../lib/supabase/client';

interface Props {
	variant?: 'sidebar' | 'header';
}

const linkClass =
	'inline-block rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100';

export default function AccountMenu({ variant = 'sidebar' }: Props) {
	const [account, setAccount] = useState<Account | null>(null);
	const [ready, setReady] = useState(false);

	useEffect(() => {
		let active = true;

		function refresh() {
			getCurrentAccount()
				.then((current) => {
					if (active) {
						setAccount(current);
						setReady(true);
					}
				})
				.catch(() => {
					if (active) {
						setReady(true);
					}
				});
		}

		refresh();

		// El callback de `onAuthStateChange` se ejecuta con un bloqueo interno de
		// supabase-js, así que las consultas se aplazan para no provocar un
		// interbloqueo.
		const { data } = getSupabaseBrowserClient().auth.onAuthStateChange(() => {
			setTimeout(refresh, 0);
		});

		// El perfil avisa por su cuenta cuando cambia el nombre visible.
		const unsubscribe = onAccountUpdated(() => {
			void refresh();
		});

		return () => {
			active = false;
			data.subscription.unsubscribe();
			unsubscribe();
		};
	}, []);

	async function handleLogout() {
		await logout();
		setAccount(null);
	}

	if (!ready) {
		return null;
	}

	if (!account) {
		return (
			<a
				href="/login"
				className={[
					linkClass,
					variant === 'sidebar' ? 'mt-auto' : 'ml-auto',
				].join(' ')}
			>
				Acceder
			</a>
		);
	}

	const name = account.display_name?.trim() || account.username;
	const isSidebar = variant === 'sidebar';
	const containerClass = isSidebar
		? 'mt-auto flex flex-col gap-1 border-t border-slate-200 pt-4'
		: 'ml-auto flex min-w-0 items-center gap-2';

	return (
		<div className={containerClass}>
			<a
				href="/profile"
				className={[
					'rounded-md text-sm font-medium text-slate-900 transition-colors hover:bg-slate-100',
					isSidebar ? 'px-3 py-2' : 'truncate px-2 py-2',
				].join(' ')}
			>
				{name}
			</a>
			<button
				type="button"
				onClick={handleLogout}
				className={[
					'rounded-md px-3 py-2 text-sm font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900',
					isSidebar ? 'text-left' : 'shrink-0',
				].join(' ')}
			>
				{isSidebar ? 'Cerrar sesión' : 'Salir'}
			</button>
		</div>
	);
}
