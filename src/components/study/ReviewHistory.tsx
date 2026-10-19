import { useEffect, useState } from 'react';

import { GRADE_LABELS } from '../../domain/scheduling/fsrs';
import type { ReviewHistoryEntry } from '../../features/reviews/study-session';
import { japaneseLang } from '../../lib/japanese';
import { getSupabaseBrowserClient } from '../../lib/supabase/client';
import { getReviewStore } from '../../lib/supabase/review-cards';

/** Cuántos intentos recientes se muestran. */
const HISTORY_LIMIT = 10;

type Phase = 'loading' | 'signed-out' | 'error' | 'empty' | 'ready';

const dateFormatter = new Intl.DateTimeFormat('es-ES', {
	dateStyle: 'short',
	timeStyle: 'short',
});

export default function ReviewHistory() {
	const [phase, setPhase] = useState<Phase>('loading');
	const [entries, setEntries] = useState<ReviewHistoryEntry[]>([]);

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
				const recent = await getReviewStore().getRecentReviews(HISTORY_LIMIT);

				if (!active) {
					return;
				}

				setEntries(recent);
				setPhase(recent.length === 0 ? 'empty' : 'ready');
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
		return <p className="text-sm text-slate-500">Cargando el historial…</p>;
	}

	if (phase === 'error') {
		return (
			<p role="alert" className="text-sm text-red-600">
				No se pudo cargar el historial.
			</p>
		);
	}

	if (phase === 'empty') {
		return (
			<p className="text-sm text-slate-500">
				Todavía no has repasado ninguna tarjeta.
			</p>
		);
	}

	if (phase === 'signed-out') {
		return null;
	}

	return (
		<ul className="flex flex-col divide-y divide-slate-200 rounded-xl border border-slate-200">
			{entries.map((entry) => (
				<li
					key={entry.id}
					className="flex items-center justify-between gap-3 px-4 py-2 text-sm"
				>
					<span
						lang={japaneseLang(entry.prompt)}
						className="min-w-0 break-words font-medium text-slate-900"
					>
						{entry.prompt}
					</span>
					<span className="flex shrink-0 items-center gap-3 text-slate-500">
						<span>{GRADE_LABELS[entry.rating] ?? '—'}</span>
						<span>{dateFormatter.format(entry.reviewedAt)}</span>
					</span>
				</li>
			))}
		</ul>
	);
}
