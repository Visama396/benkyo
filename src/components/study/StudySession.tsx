import { useEffect, useMemo, useState } from 'react';

import { LEARNING_ITEM_LABELS } from '../../domain/learning/learning-items';
import {
	GRADE_LABELS,
	SUPPORTED_GRADES,
	Rating,
	formatInterval,
	previewSchedule,
	type Grade,
} from '../../domain/scheduling/fsrs';
import { buildCardQuiz } from '../../features/reviews/card-quiz';
import { japaneseLang } from '../../lib/japanese';
import { speechText } from '../../lib/speech';
import SpeakButton from '../audio/SpeakButton.tsx';
import {
	loadStudyQueue,
	newIdempotencyKey,
	prepareReview,
	submitReview,
	type AnswerPoolEntry,
	type ReviewSubmission,
	type StudyCard,
} from '../../features/reviews/study-session';
import { getSupabaseBrowserClient } from '../../lib/supabase/client';
import { getReviewStore } from '../../lib/supabase/review-cards';

/** Cuántas tarjetas como máximo entran en una sesión. */
const SESSION_LIMIT = 20;

type Phase =
	'loading' | 'signed-out' | 'error' | 'empty' | 'studying' | 'finished';

interface Stats {
	reviewed: number;
	again: number;
	hard: number;
	good: number;
	easy: number;
}

const EMPTY_STATS: Stats = { reviewed: 0, again: 0, hard: 0, good: 0, easy: 0 };

const GRADE_STAT_KEY: Record<Grade, keyof Omit<Stats, 'reviewed'>> = {
	[Rating.Again]: 'again',
	[Rating.Hard]: 'hard',
	[Rating.Good]: 'good',
	[Rating.Easy]: 'easy',
};

const GRADE_BUTTON_CLASS: Record<Grade, string> = {
	[Rating.Again]: 'bg-red-600 hover:bg-red-500',
	[Rating.Hard]: 'bg-amber-600 hover:bg-amber-500',
	[Rating.Good]: 'bg-green-700 hover:bg-green-600',
	[Rating.Easy]: 'bg-sky-700 hover:bg-sky-600',
};

const KEY_TO_GRADE: Record<string, Grade> = {
	'1': Rating.Again,
	'2': Rating.Hard,
	'3': Rating.Good,
	'4': Rating.Easy,
};

const timeFormatter = new Intl.DateTimeFormat('es-ES', {
	timeStyle: 'short',
});

export default function StudySession() {
	const [phase, setPhase] = useState<Phase>('loading');
	const [reloadToken, setReloadToken] = useState(0);
	const [queue, setQueue] = useState<StudyCard[]>([]);
	const [index, setIndex] = useState(0);
	const [revealed, setRevealed] = useState(false);
	const [saving, setSaving] = useState(false);
	const [saveError, setSaveError] = useState<string | null>(null);
	const [pending, setPending] = useState<ReviewSubmission | null>(null);
	const [stats, setStats] = useState<Stats>(EMPTY_STATS);
	const [nextDueAt, setNextDueAt] = useState<Date | null>(null);
	const [pool, setPool] = useState<AnswerPoolEntry[]>([]);
	/** Opción elegida en el repaso con opciones; `null` si aún no se ha respondido. */
	const [chosen, setChosen] = useState<string | null>(null);

	useEffect(() => {
		let active = true;

		async function load() {
			setPhase('loading');
			setStats(EMPTY_STATS);
			setIndex(0);
			setRevealed(false);
			setSaveError(null);
			setPending(null);
			setChosen(null);
			setPool([]);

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
				const [cards, answers] = await Promise.all([
					loadStudyQueue(getReviewStore(), {
						limit: SESSION_LIMIT,
						now: new Date(),
					}),
					// El catálogo solo sirve para los distractores: si falla, la
					// sesión sigue con la tarjeta y la autoevaluación de siempre.
					getReviewStore()
						.getAnswerPool()
						.catch(() => []),
				]);

				if (!active) {
					return;
				}

				setPool(answers);

				if (cards.length === 0) {
					setNextDueAt(await getReviewStore().getNextDueAt());
					setPhase('empty');
					return;
				}

				setQueue(cards);
				setPhase('studying');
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
	}, [reloadToken]);

	const current = phase === 'studying' ? (queue[index] ?? null) : null;

	// Previsión del próximo repaso para cada botón, para orientar la elección.
	const preview = useMemo(
		() => (current ? previewSchedule(current.state, new Date()) : null),
		[current],
	);

	// Pregunta de cuatro opciones, cuando la tarjeta y el catálogo lo permiten.
	const quiz = useMemo(
		() => (current ? buildCardQuiz(current, pool) : null),
		[current, pool],
	);

	function finishOrAdvance() {
		setRevealed(false);
		setChosen(null);
		setSaving(false);
		setPending(null);
		setSaveError(null);

		if (index + 1 >= queue.length) {
			setPhase('finished');
		} else {
			setIndex(index + 1);
		}
	}

	function registerSuccess(grade: Grade, advance: boolean) {
		setStats((previous) => ({
			...previous,
			reviewed: previous.reviewed + 1,
			[GRADE_STAT_KEY[grade]]: previous[GRADE_STAT_KEY[grade]] + 1,
		}));

		// Con opciones se muestra el resultado antes de pasar de tarjeta; sin
		// ellas, calificar ya avanza, como antes.
		if (advance) {
			finishOrAdvance();
		} else {
			setSaving(false);
		}
	}

	async function handleGrade(grade: Grade) {
		if (!current || saving) {
			return;
		}

		const submission = prepareReview(current, grade, {
			now: new Date(),
			idempotencyKey: newIdempotencyKey(),
		});

		setPending(submission);
		await send(submission);
	}

	/** Responder la pregunta de opciones: acierto suma «Bien» y fallo «Otra vez». */
	async function handleChoose(option: string) {
		if (!current || !quiz || chosen !== null || saving) {
			return;
		}

		setChosen(option);
		await handleGrade(option === quiz.correct ? Rating.Good : Rating.Again);
	}

	async function handleRetry() {
		if (!pending || saving) {
			return;
		}

		// Se reenvía el mismo envío: la clave de idempotencia evita que cuente dos veces.
		await send(pending);
	}

	async function send(submission: ReviewSubmission) {
		setSaving(true);
		setSaveError(null);

		const result = await submitReview(getReviewStore(), submission);

		if (result.ok) {
			registerSuccess(submission.rating, quiz === null);
			return;
		}

		setSaving(false);
		setSaveError(result.error);
	}

	async function handleSuspend() {
		if (!current || saving) {
			return;
		}

		setSaving(true);
		setSaveError(null);

		try {
			await getReviewStore().suspendCard(current.id);
		} catch {
			setSaving(false);
			setSaveError('No se pudo suspender la tarjeta. Vuelve a intentarlo.');
			return;
		}

		const remaining = queue.filter((card) => card.id !== current.id);
		setQueue(remaining);
		setRevealed(false);
		setChosen(null);
		setSaving(false);
		setPending(null);

		if (index >= remaining.length) {
			setPhase('finished');
		}
	}

	useEffect(() => {
		if (phase !== 'studying' || saving) {
			return;
		}

		function onKeyDown(event: KeyboardEvent) {
			// Con opciones: los números responden y, tras responder, se pasa.
			if (quiz) {
				if (chosen === null) {
					const position = Number(event.key);

					if (
						Number.isInteger(position) &&
						position >= 1 &&
						position <= quiz.options.length
					) {
						event.preventDefault();
						void handleChoose(quiz.options[position - 1]);
					}

					return;
				}

				if (event.key === ' ' || event.key === 'Enter') {
					event.preventDefault();
					finishOrAdvance();
				}

				return;
			}

			if (!revealed) {
				if (event.key === ' ' || event.key === 'Enter') {
					event.preventDefault();
					setRevealed(true);
				}
				return;
			}

			const grade = KEY_TO_GRADE[event.key];

			if (grade !== undefined) {
				event.preventDefault();
				void handleGrade(grade);
			}
		}

		window.addEventListener('keydown', onKeyDown);
		return () => window.removeEventListener('keydown', onKeyDown);
	}, [phase, revealed, saving, current, quiz, chosen]);

	if (phase === 'loading') {
		return <p className="text-slate-600">Cargando la sesión…</p>;
	}

	if (phase === 'signed-out') {
		return (
			<p className="text-slate-600">
				Necesitas una cuenta para estudiar.{' '}
				<a href="/login" className="font-medium text-slate-900 underline">
					Inicia sesión
				</a>
				.
			</p>
		);
	}

	if (phase === 'error') {
		return (
			<div className="flex flex-col gap-3">
				<p role="alert" className="text-red-600">
					No se pudo cargar la sesión.
				</p>
				<button
					type="button"
					onClick={() => setReloadToken((token) => token + 1)}
					className="self-start rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100"
				>
					Reintentar
				</button>
			</div>
		);
	}

	if (phase === 'empty') {
		return (
			<div className="flex flex-col gap-3">
				<p className="text-slate-600">
					{nextDueAt
						? `No hay tarjetas pendientes ahora mismo. La próxima vence a las ${timeFormatter.format(nextDueAt)} (en ${formatInterval(new Date(), nextDueAt)}).`
						: 'No hay tarjetas pendientes ahora mismo. Vuelve más tarde o añade contenido.'}
				</p>
				<button
					type="button"
					onClick={() => setReloadToken((token) => token + 1)}
					className="self-start rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100"
				>
					Comprobar de nuevo
				</button>
			</div>
		);
	}

	if (phase === 'finished') {
		return (
			<div className="flex flex-col gap-3">
				<h2 className="text-lg font-semibold">Sesión completada</h2>
				<p className="text-slate-600">
					Has repasado {stats.reviewed}{' '}
					{stats.reviewed === 1 ? 'tarjeta' : 'tarjetas'}: {stats.again} otra
					vez, {stats.hard} difícil, {stats.good} bien y {stats.easy} fácil.
				</p>
				<button
					type="button"
					onClick={() => setReloadToken((token) => token + 1)}
					className="self-start rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
				>
					Estudiar otra vez
				</button>
			</div>
		);
	}

	if (!current) {
		return null;
	}

	return (
		<div className="flex flex-col gap-4">
			<div className="flex items-center justify-between text-sm text-slate-500">
				<span>
					Tarjeta {index + 1} de {queue.length}
				</span>
				<button
					type="button"
					onClick={handleSuspend}
					disabled={saving}
					className="rounded-md px-3 py-2 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
				>
					Suspender
				</button>
			</div>

			<div className="flex min-h-44 flex-col items-center justify-center gap-3 rounded-xl border border-slate-200 p-6 text-center">
				<p className="text-sm text-slate-500">
					{LEARNING_ITEM_LABELS[current.content.itemType]}
				</p>
				<div className="flex items-center justify-center gap-2">
					<p
						lang={japaneseLang(current.content.prompt ?? '')}
						className="text-3xl font-bold"
					>
						{current.content.prompt}
					</p>
					{(quiz ? chosen !== null : revealed) && (
						<SpeakButton
							text={speechText(
								current.content.itemType,
								current.content.prompt,
								current.content.reading,
							)}
						/>
					)}
				</div>

				{quiz ? (
					chosen !== null && (
						<div className="flex flex-col gap-1">
							{current.content.reading && (
								<p
									lang={japaneseLang(current.content.reading ?? '')}
									className="text-xl text-slate-700"
								>
									{current.content.reading}
								</p>
							)}
							<p
								lang={japaneseLang(quiz.correct)}
								className="text-lg text-slate-900"
							>
								{quiz.correct}
							</p>
							<p
								role="status"
								className={[
									'text-sm font-medium',
									chosen === quiz.correct ? 'text-green-700' : 'text-red-600',
								].join(' ')}
							>
								{chosen === quiz.correct
									? '¡Correcto!'
									: 'No era esa. La repasarás antes.'}
							</p>
						</div>
					)
				) : revealed ? (
					<div className="flex flex-col gap-1">
						{current.content.reading && (
							<p
								lang={japaneseLang(current.content.reading ?? '')}
								className="text-xl text-slate-700"
							>
								{current.content.reading}
							</p>
						)}
						<p className="text-lg text-slate-900">
							<span lang={japaneseLang(current.content.answer ?? '')}>
								{current.content.answer ?? 'Sin respuesta'}
							</span>
						</p>
					</div>
				) : (
					<button
						type="button"
						onClick={() => setRevealed(true)}
						className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100"
					>
						Mostrar respuesta
					</button>
				)}
			</div>

			{saveError && (
				<div
					role="alert"
					className="flex flex-col gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
				>
					<p>{saveError}</p>
					<button
						type="button"
						onClick={handleRetry}
						disabled={saving}
						className="self-start rounded-lg border border-amber-400 px-3 py-1 font-medium hover:bg-amber-100 disabled:opacity-50"
					>
						Reintentar
					</button>
				</div>
			)}

			{quiz ? (
				<div className="grid grid-cols-2 gap-2">
					{quiz.options.map((option, position) => {
						const answered = chosen !== null;
						const isCorrect = option === quiz.correct;
						const isChosen = option === chosen;

						return (
							<button
								key={option}
								type="button"
								onClick={() => handleChoose(option)}
								disabled={answered || saving}
								className={[
									'flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm font-medium transition-colors',
									answered && isCorrect
										? 'border-green-600 bg-green-50 text-green-900'
										: answered && isChosen
											? 'border-red-400 bg-red-50 text-red-900'
											: 'border-slate-300 hover:bg-slate-100',
									answered && !isCorrect && !isChosen ? 'opacity-50' : '',
								].join(' ')}
							>
								<span className="text-xs text-slate-500">{position + 1}</span>
								<span
									lang={japaneseLang(option)}
									className="min-w-0 break-words"
								>
									{option}
								</span>
							</button>
						);
					})}
				</div>
			) : (
				revealed && (
					<div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
						{SUPPORTED_GRADES.map((grade) => (
							<button
								key={grade}
								type="button"
								onClick={() => handleGrade(grade)}
								disabled={saving}
								className={[
									'flex flex-col items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-white transition-colors disabled:opacity-50',
									GRADE_BUTTON_CLASS[grade],
								].join(' ')}
							>
								<span>{GRADE_LABELS[grade]}</span>
								{preview && (
									<span className="text-xs font-normal">
										{formatInterval(new Date(), preview[grade].due)}
									</span>
								)}
							</button>
						))}
					</div>
				)
			)}

			{quiz && chosen !== null && (
				<button
					type="button"
					onClick={finishOrAdvance}
					disabled={saving || saveError !== null}
					className="self-start rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
				>
					{index + 1 >= queue.length ? 'Ver el resumen' : 'Siguiente tarjeta'}
				</button>
			)}

			<p className="text-xs text-slate-500">
				{quiz
					? 'Atajos: 1-4 para responder, espacio para pasar de tarjeta.'
					: 'Atajos: espacio para mostrar la respuesta, 1-4 para calificar.'}
			</p>
		</div>
	);
}
