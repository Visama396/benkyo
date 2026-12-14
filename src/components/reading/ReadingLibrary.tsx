import { useEffect, useState } from 'react';

import {
	levelLabel,
	readingHref,
	type ReadingTextSummary,
} from '../../features/reading/reading';
import { getSupabaseBrowserClient } from '../../lib/supabase/client';
import { getReadingStore } from '../../lib/supabase/reading';

type Phase = 'loading' | 'signed-out' | 'error' | 'empty' | 'ready';

export default function ReadingLibrary() {
	const [phase, setPhase] = useState<Phase>('loading');
	const [texts, setTexts] = useState<ReadingTextSummary[]>([]);

	useEffect(() => {
		let active = true;

		async function load() {
			const {
				data: { session },
			} = await getSupabaseBrowserClient().auth.getSession();

			if (!active) {
				return;
			}

			if (!session) {
				setPhase('signed-out');
				return;
			}

			try {
				const loaded = await getReadingStore().listTexts();

				if (!active) {
					return;
				}

				setTexts(loaded);
				setPhase(loaded.length === 0 ? 'empty' : 'ready');
			} catch {
				if (active) {
					setPhase('error');
				}
			}
		}

		void load();

		return () => {
			active = false;
		};
	}, []);

	if (phase === 'loading') {
		return <p className="text-sm text-slate-500">Cargando los textos…</p>;
	}

	if (phase === 'signed-out') {
		return (
			<p className="text-slate-600">
				Necesitas una cuenta para leer los textos.{' '}
				<a href="/login" className="font-medium text-slate-900 underline">
					Inicia sesión
				</a>
				.
			</p>
		);
	}

	if (phase === 'error') {
		return (
			<p role="alert" className="text-sm text-red-600">
				No se pudieron cargar los textos. Recarga la página para intentarlo de
				nuevo.
			</p>
		);
	}

	if (phase === 'empty') {
		return (
			<p className="text-slate-600">
				Todavía no hay textos publicados. Vuelve más tarde.
			</p>
		);
	}

	return (
		<ul className="flex flex-col gap-3">
			{texts.map((text) => {
				const level = levelLabel(text.level);

				return (
					<li key={text.id}>
						<a
							href={readingHref(text.slug)}
							className="flex flex-col gap-2 rounded-xl border border-slate-200 p-4 transition-colors hover:border-slate-400 hover:bg-slate-50"
						>
							<div className="flex flex-wrap items-baseline gap-2">
								<span className="font-semibold text-slate-900">
									{text.title}
								</span>
								{level && (
									<span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
										{level}
									</span>
								)}
							</div>
							{text.description && (
								<p className="text-sm text-slate-600">{text.description}</p>
							)}
						</a>
					</li>
				);
			})}
		</ul>
	);
}
