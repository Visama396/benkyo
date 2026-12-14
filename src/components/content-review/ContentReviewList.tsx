import { useEffect, useMemo, useState } from 'react';

import type {
	ReviewKind,
	ReviewItem,
} from '../../features/content-review/content-review';
import {
	countByStatus,
	filterByStatus,
	groupByKind,
	summarizeByKind,
} from '../../features/content-review/content-review';
import { japaneseLang } from '../../lib/japanese';
import { getSupabaseBrowserClient } from '../../lib/supabase/client';
import { getContentReviewStore } from '../../lib/supabase/content-review';

type Phase = 'loading' | 'signed-out' | 'error' | 'ready';

/** Filtro de estado que se muestra. */
type StatusFilter = 'draft' | 'all';

/** Color del distintivo de cada tipo de contenido. */
const KIND_STYLES: Record<ReviewKind, string> = {
	kana: 'bg-amber-100 text-amber-900',
	kanji: 'bg-red-100 text-red-900',
	vocabulary: 'bg-slate-200 text-slate-900',
	grammar: 'bg-emerald-100 text-emerald-900',
	example: 'bg-sky-100 text-sky-900',
	reading: 'bg-violet-100 text-violet-900',
};

function StatusBadge({ status }: { status: ReviewItem['status'] }) {
	return status === 'reviewed' ? (
		<span className="rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-medium text-green-800">
			Revisado
		</span>
	) : (
		<span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
			Borrador
		</span>
	);
}

function ItemCard({ item }: { item: ReviewItem }) {
	return (
		<li className="flex flex-col gap-1.5 rounded-xl border border-slate-200 p-3">
			<div className="flex items-center justify-between gap-3">
				<span className="flex min-w-0 items-baseline gap-2">
					<span
						lang={japaneseLang(item.label)}
						className={[
							'break-words font-semibold text-slate-900',
							japaneseLang(item.label) ? 'text-xl' : 'text-lg',
						].join(' ')}
					>
						{item.label}
					</span>
					{item.reading && (
						<span
							lang={japaneseLang(item.reading)}
							className={[
								japaneseLang(item.reading) ? 'text-base' : 'text-sm',
								'text-slate-500',
							].join(' ')}
						>
							{item.reading}
						</span>
					)}
				</span>
				<StatusBadge status={item.status} />
			</div>

			{item.meaning && <p className="text-sm text-slate-700">{item.meaning}</p>}

			{item.extras.length > 0 && (
				<dl className="flex flex-col gap-0.5 text-xs text-slate-500">
					{item.extras.map((entry) => (
						<div key={entry.label} className="flex gap-2">
							<dt className="shrink-0 text-slate-500">{entry.label}:</dt>
							<dd className="text-slate-600">{entry.value}</dd>
						</div>
					))}
				</dl>
			)}
		</li>
	);
}

export default function ContentReviewList() {
	const [phase, setPhase] = useState<Phase>('loading');
	const [items, setItems] = useState<ReviewItem[]>([]);
	const [filter, setFilter] = useState<StatusFilter>('draft');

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
				const loaded = await getContentReviewStore().listItems();

				if (!active) {
					return;
				}

				setItems(loaded);
				setPhase('ready');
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

	const summary = useMemo(() => summarizeByKind(items), [items]);
	const overall = useMemo(() => countByStatus(items), [items]);
	const visible = useMemo(() => filterByStatus(items, filter), [items, filter]);
	const groups = useMemo(() => groupByKind(visible), [visible]);

	if (phase === 'loading') {
		return <p className="text-sm text-slate-500">Cargando el contenido…</p>;
	}

	if (phase === 'signed-out') {
		return (
			<p className="text-slate-600">
				Necesitas una cuenta para revisar el contenido.{' '}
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
				No se pudo cargar el contenido.
			</p>
		);
	}

	return (
		<div className="flex flex-col gap-5">
			<section className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4">
				<div className="flex flex-wrap items-baseline justify-between gap-2">
					<h2 className="text-lg font-semibold">Resumen</h2>
					<span className="text-sm text-slate-500">
						{overall.draft} sin revisar de {overall.total}
					</span>
				</div>
				<ul className="flex flex-col gap-1.5">
					{summary.map((entry) => (
						<li
							key={entry.kind}
							className="flex items-center justify-between gap-3 text-sm"
						>
							<span className="flex items-center gap-2">
								<span
									className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${KIND_STYLES[entry.kind]}`}
								>
									{entry.label}
								</span>
							</span>
							<span className="text-slate-500">
								{entry.draft} sin revisar de {entry.total}
							</span>
						</li>
					))}
				</ul>
			</section>

			<div className="flex items-center gap-2">
				<button
					type="button"
					onClick={() => setFilter('draft')}
					className={`rounded-lg border px-3 py-2 text-sm font-medium ${
						filter === 'draft'
							? 'border-slate-900 bg-slate-900 text-white'
							: 'border-slate-300 text-slate-700 hover:border-slate-500'
					}`}
				>
					Sin revisar ({overall.draft})
				</button>
				<button
					type="button"
					onClick={() => setFilter('all')}
					className={`rounded-lg border px-3 py-2 text-sm font-medium ${
						filter === 'all'
							? 'border-slate-900 bg-slate-900 text-white'
							: 'border-slate-300 text-slate-700 hover:border-slate-500'
					}`}
				>
					Todo ({overall.total})
				</button>
			</div>

			{groups.length === 0 ? (
				<p className="text-sm text-slate-500">
					{filter === 'draft'
						? 'No queda contenido sin revisar. ¡Buen trabajo!'
						: 'No hay contenido.'}
				</p>
			) : (
				groups.map((group) => (
					<section key={group.kind} className="flex flex-col gap-2">
						<h3 className="text-sm font-semibold text-slate-500">
							{group.label}{' '}
							<span className="font-normal">
								({group.count.draft} sin revisar de {group.count.total})
							</span>
						</h3>
						<ul className="flex flex-col gap-2">
							{group.items.map((item) => (
								<ItemCard key={`${item.kind}-${item.id}`} item={item} />
							))}
						</ul>
					</section>
				))
			)}
		</div>
	);
}
