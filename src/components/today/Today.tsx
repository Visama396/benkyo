import { useEffect, useState } from 'react';

import {
	findNextLesson,
	lessonHref,
	type CourseSummary,
} from '../../features/courses/courses';
import {
	DEFAULT_DAILY_GOAL,
	dailyProgress,
	startOfDay,
} from '../../features/progress/daily-overview';
import { getSupabaseBrowserClient } from '../../lib/supabase/client';
import { getCourseStore } from '../../lib/supabase/courses';
import { getDailyGoal, setDailyGoal } from '../../lib/supabase/profile';
import { getReviewStore } from '../../lib/supabase/review-cards';

type Phase = 'loading' | 'signed-out' | 'error' | 'ready';

const timeFormatter = new Intl.DateTimeFormat('es-ES', {
	timeStyle: 'short',
});

export default function Today() {
	const [phase, setPhase] = useState<Phase>('loading');
	const [dueCount, setDueCount] = useState(0);
	const [reviewedToday, setReviewedToday] = useState(0);
	const [goal, setGoal] = useState(DEFAULT_DAILY_GOAL);
	const [goalInput, setGoalInput] = useState(String(DEFAULT_DAILY_GOAL));
	const [savingGoal, setSavingGoal] = useState(false);
	const [goalError, setGoalError] = useState<string | null>(null);
	const [courses, setCourses] = useState<CourseSummary[]>([]);
	const [nextDueAt, setNextDueAt] = useState<Date | null>(null);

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
				const reviews = getReviewStore();

				const [due, reviewed, storedGoal, catalog, next] = await Promise.all([
					reviews.countDueCards(now),
					reviews.countReviewsSince(startOfDay(now)),
					getDailyGoal(),
					getCourseStore().listCourses(),
					reviews.getNextDueAt(),
				]);

				if (!active) {
					return;
				}

				setDueCount(due);
				setReviewedToday(reviewed);
				setGoal(storedGoal);
				setGoalInput(String(storedGoal));
				setCourses(catalog);
				setNextDueAt(next);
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

	async function handleSaveGoal() {
		const parsed = Number.parseInt(goalInput, 10);

		if (!Number.isFinite(parsed) || parsed < 0) {
			setGoalError('El objetivo debe ser un número igual o mayor que cero.');
			return;
		}

		setSavingGoal(true);
		setGoalError(null);

		try {
			await setDailyGoal(parsed);
			setGoal(parsed);
		} catch {
			setGoalError('No se pudo guardar el objetivo.');
		} finally {
			setSavingGoal(false);
		}
	}

	if (phase === 'loading') {
		return <p className="text-sm text-slate-500">Cargando tu día…</p>;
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

	if (phase === 'error') {
		return (
			<p role="alert" className="text-sm text-red-600">
				No se pudo cargar el resumen del día.
			</p>
		);
	}

	const progress = dailyProgress(reviewedToday, goal);
	const next = findNextLesson(courses);

	return (
		<div className="flex flex-col gap-6">
			<section className="flex flex-col gap-2 rounded-xl border border-slate-200 p-4">
				<h2 className="text-lg font-semibold">Repasos pendientes</h2>
				<p className="text-slate-600">
					{dueCount > 0
						? `Tienes ${dueCount} ${dueCount === 1 ? 'tarjeta' : 'tarjetas'} para repasar.`
						: nextDueAt
							? `Nada pendiente ahora mismo. La próxima vence a las ${timeFormatter.format(nextDueAt)}.`
							: 'Nada pendiente ahora mismo.'}
				</p>
				<a
					href="/study"
					className="self-start rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
				>
					{dueCount > 0 ? 'Empezar sesión' : 'Abrir estudio'}
				</a>
			</section>

			{next && (
				<section className="flex flex-col gap-2 rounded-xl border border-slate-200 p-4">
					<h2 className="text-lg font-semibold">Continúa donde lo dejaste</h2>
					<p className="text-sm text-slate-500">{next.course.title}</p>
					<p className="font-medium text-slate-900">{next.lesson.title}</p>
					<a
						href={lessonHref(next.course.slug, next.lesson.slug)}
						className="self-start rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100"
					>
						Continuar la lección
					</a>
				</section>
			)}

			<section className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4">
				<div className="flex items-baseline justify-between gap-3">
					<h2 className="text-lg font-semibold">Objetivo diario</h2>
					<span className="text-sm text-slate-500">
						{progress.reviewed}/{progress.goal}
					</span>
				</div>

				<div
					className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
					role="progressbar"
					aria-label="Progreso del objetivo diario"
					aria-valuemin={0}
					aria-valuemax={progress.goal}
					aria-valuenow={progress.reviewed}
				>
					<div
						className={[
							'h-full rounded-full',
							progress.achieved ? 'bg-green-600' : 'bg-slate-900',
						].join(' ')}
						style={{ width: `${Math.round(progress.ratio * 100)}%` }}
					/>
				</div>

				<p className="text-sm text-slate-600">
					{progress.achieved
						? 'Objetivo cumplido. ¡Buen trabajo!'
						: `Te quedan ${progress.remaining} ${progress.remaining === 1 ? 'repaso' : 'repasos'} para cumplirlo.`}
				</p>

				<div className="flex items-end gap-2">
					<label className="flex flex-col gap-1 text-sm">
						<span className="text-slate-600">Objetivo diario</span>
						<input
							type="number"
							min={0}
							value={goalInput}
							onChange={(event) => setGoalInput(event.target.value)}
							className="w-24 rounded-lg border border-slate-300 px-3 py-2"
						/>
					</label>
					<button
						type="button"
						onClick={handleSaveGoal}
						disabled={savingGoal}
						className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100 disabled:opacity-50"
					>
						Guardar
					</button>
				</div>

				{goalError && (
					<p role="alert" className="text-sm text-red-600">
						{goalError}
					</p>
				)}
			</section>

			<a href="/progress" className="text-sm font-medium underline">
				Ver mi progreso
			</a>
		</div>
	);
}
