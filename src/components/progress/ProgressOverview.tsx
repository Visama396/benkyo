import { useEffect, useState } from 'react';

import { startOfDay } from '../../features/progress/daily-overview';
import { japaneseLang } from '../../lib/japanese';
import {
	DEFAULT_ACTIVITY_DAYS,
	buildProgressSummary,
	type ProgressSummary,
} from '../../features/progress/progress';
import { getSupabaseBrowserClient } from '../../lib/supabase/client';
import { getProgressStore } from '../../lib/supabase/progress';

/** Días de historial que se agregan. */
const PERIOD_DAYS = 30;

/** Cuántos errores frecuentes se listan. */
const MISTAKE_LIMIT = 5;

type Phase = 'loading' | 'signed-out' | 'error' | 'ready';

function barPercent(count: number, max: number): number {
	if (max <= 0 || count <= 0) {
		return 0;
	}

	return Math.max(6, Math.round((count / max) * 100));
}

function Stat({ label, value }: { label: string; value: number }) {
	return (
		<div className="flex flex-col rounded-xl border border-slate-200 p-3">
			<span className="text-2xl font-bold text-slate-900">{value}</span>
			<span className="text-xs text-slate-500">{label}</span>
		</div>
	);
}

export default function ProgressOverview() {
	const [phase, setPhase] = useState<Phase>('loading');
	const [summary, setSummary] = useState<ProgressSummary | null>(null);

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
				const now = new Date();
				const since = startOfDay(now);
				since.setDate(since.getDate() - (PERIOD_DAYS - 1));

				const store = getProgressStore();
				const [reviews, cards, lessons] = await Promise.all([
					store.listReviewsSince(since),
					store.listCards(),
					store.getLessonCounts(),
				]);

				if (!active) {
					return;
				}

				setSummary(
					buildProgressSummary({
						reviews,
						cards,
						lessons,
						now,
						mistakeLimit: MISTAKE_LIMIT,
					}),
				);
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

	if (phase === 'loading') {
		return <p className="text-sm text-slate-500">Cargando tu progreso…</p>;
	}

	if (phase === 'signed-out') {
		return (
			<p className="text-slate-600">
				Necesitas una cuenta para ver tu progreso.{' '}
				<a href="/login" className="font-medium text-slate-900 underline">
					Inicia sesión
				</a>
				.
			</p>
		);
	}

	if (phase === 'error' || !summary) {
		return (
			<p role="alert" className="text-sm text-red-600">
				No se pudo cargar el progreso.
			</p>
		);
	}

	const maxActivity = Math.max(1, ...summary.activity.map((day) => day.count));

	return (
		<div className="flex flex-col gap-6">
			<section className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4">
				<div className="flex items-baseline justify-between gap-3">
					<h2 className="text-lg font-semibold">Actividad</h2>
					<span className="text-xs text-slate-500">
						Últimos {DEFAULT_ACTIVITY_DAYS} días
					</span>
				</div>

				<p className="sr-only">
					Repasos por día en los últimos {DEFAULT_ACTIVITY_DAYS} días:
				</p>
				<ul className="sr-only">
					{summary.activity.map((day) => (
						<li key={day.key}>
							{day.key}: {day.count} {day.count === 1 ? 'repaso' : 'repasos'}
						</li>
					))}
				</ul>

				<div className="flex h-24 items-end gap-1" aria-hidden="true">
					{summary.activity.map((day) => (
						<div key={day.key} className="flex h-full flex-1 items-end">
							<div
								className="w-full rounded-sm bg-slate-900"
								style={{ height: `${barPercent(day.count, maxActivity)}%` }}
							/>
						</div>
					))}
				</div>

				<div className="grid grid-cols-3 gap-3">
					<Stat label="Hoy" value={summary.todayCount} />
					<Stat label="Esta semana" value={summary.weekCount} />
					<Stat
						label={`Últimos ${PERIOD_DAYS} días`}
						value={summary.reviewsInPeriod}
					/>
				</div>
			</section>

			<section className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4">
				<h2 className="text-lg font-semibold">Tus tarjetas</h2>
				<div className="grid grid-cols-2 gap-3">
					<Stat label="Tarjetas en total" value={summary.totalCards} />
					<Stat
						label="Lecciones completadas"
						value={summary.lessons.completed}
					/>
				</div>
				{summary.lessons.total > 0 && (
					<p className="text-sm text-slate-600">
						Has completado {summary.lessons.completed} de{' '}
						{summary.lessons.total}{' '}
						{summary.lessons.total === 1 ? 'lección' : 'lecciones'}.
					</p>
				)}
			</section>

			{summary.byType.length > 0 && (
				<section className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4">
					<h2 className="text-lg font-semibold">Por tipo de contenido</h2>
					<ul className="flex flex-col gap-3">
						{summary.byType.map((type) => (
							<li key={type.itemType} className="flex flex-col gap-1">
								<div className="flex items-baseline justify-between gap-3 text-sm">
									<span className="font-medium capitalize text-slate-900">
										{type.label}
									</span>
									<span className="text-slate-500">
										{type.mature}/{type.total} consolidadas
									</span>
								</div>
								<div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
									<div
										className="h-full rounded-full bg-slate-900"
										style={{
											width: `${barPercent(type.mature, type.total)}%`,
										}}
									/>
								</div>
							</li>
						))}
					</ul>
				</section>
			)}

			<section className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4">
				<h2 className="text-lg font-semibold">Errores frecuentes</h2>
				{summary.mistakes.length === 0 ? (
					<p className="text-sm text-slate-500">
						Todavía no hay errores repetidos. Sigue repasando.
					</p>
				) : (
					<ul className="flex flex-col divide-y divide-slate-200">
						{summary.mistakes.map((mistake) => (
							<li
								key={mistake.prompt}
								className="flex items-center justify-between gap-3 py-2 text-sm"
							>
								<span
									lang={japaneseLang(mistake.prompt)}
									className="min-w-0 break-words font-medium text-slate-900"
								>
									{mistake.prompt}
								</span>
								<span className="shrink-0 text-slate-500">
									{mistake.count} {mistake.count === 1 ? 'fallo' : 'fallos'}
								</span>
							</li>
						))}
					</ul>
				)}
			</section>
		</div>
	);
}
