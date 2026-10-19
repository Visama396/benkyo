import { useEffect, useState } from 'react';

import { EXERCISE_TYPE_LABELS } from '../../domain/exercises/exercises';
import {
	correctOptionIds,
	gradeExercise,
	type Exercise,
	type ExerciseAnswer,
} from '../../features/exercises/exercises';
import { japaneseLang } from '../../lib/japanese';
import { getSupabaseBrowserClient } from '../../lib/supabase/client';
import { getExerciseStore } from '../../lib/supabase/exercises';

interface Props {
	lessonId: string;
}

interface Attempt {
	answer: ExerciseAnswer;
	correct: boolean;
}

type Phase = 'loading' | 'signed-out' | 'error' | 'empty' | 'ready';

function optionClass(
	option: Exercise['options'][number],
	attempt: Attempt | undefined,
): string {
	const base =
		'w-full rounded-lg border px-3 py-2 text-left text-sm font-medium';

	if (!attempt) {
		return `${base} border-slate-200 hover:bg-slate-100`;
	}

	if (option.isCorrect) {
		return `${base} border-green-300 bg-green-50 text-green-900`;
	}

	const chosen =
		attempt.answer.kind === 'choice' && attempt.answer.optionId === option.id;

	if (chosen) {
		return `${base} border-red-300 bg-red-50 text-red-900`;
	}

	return `${base} border-slate-200 text-slate-500`;
}

export default function LessonExercises({ lessonId }: Props) {
	const [phase, setPhase] = useState<Phase>('loading');
	const [exercises, setExercises] = useState<Exercise[]>([]);
	const [attempts, setAttempts] = useState<Record<string, Attempt>>({});
	const [texts, setTexts] = useState<Record<string, string>>({});

	useEffect(() => {
		let active = true;

		async function load() {
			setPhase('loading');
			setAttempts({});
			setTexts({});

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
				const loaded = await getExerciseStore().listLessonExercises(lessonId);

				if (!active) {
					return;
				}

				setExercises(loaded);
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
	}, [lessonId]);

	function answer(exercise: Exercise, value: ExerciseAnswer) {
		setAttempts((previous) => {
			if (previous[exercise.id]) {
				return previous;
			}

			return {
				...previous,
				[exercise.id]: {
					answer: value,
					correct: gradeExercise(exercise, value),
				},
			};
		});
	}

	if (phase === 'loading') {
		return <p className="text-sm text-slate-500">Cargando los ejercicios…</p>;
	}

	if (phase === 'signed-out' || phase === 'empty') {
		return null;
	}

	if (phase === 'error') {
		return (
			<p role="alert" className="text-sm text-red-600">
				No se pudieron cargar los ejercicios.
			</p>
		);
	}

	const answered = Object.keys(attempts).length;
	const correct = Object.values(attempts).filter(
		(attempt) => attempt.correct,
	).length;

	return (
		<div className="flex flex-col gap-4 border-t border-slate-200 pt-4">
			<div className="flex items-baseline justify-between gap-3">
				<h3 className="font-medium text-slate-900">Practica</h3>
				<span className="text-xs text-slate-500">
					{correct}/{exercises.length}{' '}
					{exercises.length === 1 ? 'acierto' : 'aciertos'}
				</span>
			</div>

			<ol className="flex flex-col gap-4">
				{exercises.map((exercise, position) => {
					const attempt = attempts[exercise.id];
					const correctIds = correctOptionIds(exercise);
					const answerText =
						exercise.exerciseType === 'multiple_choice'
							? exercise.options
									.filter((option) => correctIds.includes(option.id))
									.map((option) => option.text)
									.join(', ')
							: exercise.acceptedAnswers.join(', ');

					return (
						<li
							key={exercise.id}
							className="flex flex-col gap-2 rounded-xl border border-slate-200 p-4"
						>
							<div className="flex flex-col gap-0.5">
								<span className="text-xs text-slate-500">
									Ejercicio {position + 1} ·{' '}
									{EXERCISE_TYPE_LABELS[exercise.exerciseType]}
								</span>
								<p
									lang={japaneseLang(exercise.prompt)}
									className="font-medium text-slate-900"
								>
									{exercise.prompt}
								</p>
							</div>

							{exercise.exerciseType === 'multiple_choice' ? (
								<ul className="flex flex-col gap-2">
									{exercise.options.map((option) => (
										<li key={option.id}>
											<button
												type="button"
												disabled={Boolean(attempt)}
												onClick={() =>
													answer(exercise, {
														kind: 'choice',
														optionId: option.id,
													})
												}
												className={optionClass(option, attempt)}
											>
												<span lang={japaneseLang(option.text)}>
													{option.text}
												</span>
											</button>
										</li>
									))}
								</ul>
							) : (
								<form
									className="flex items-end gap-2"
									onSubmit={(event) => {
										event.preventDefault();
										answer(exercise, {
											kind: 'text',
											text: texts[exercise.id] ?? '',
										});
									}}
								>
									<label className="flex flex-1 flex-col gap-1 text-sm">
										<span className="text-slate-600">Tu respuesta</span>
										<input
											type="text"
											value={texts[exercise.id] ?? ''}
											onChange={(event) =>
												setTexts((previous) => ({
													...previous,
													[exercise.id]: event.target.value,
												}))
											}
											disabled={Boolean(attempt)}
											className="rounded-lg border border-slate-300 px-3 py-2 disabled:bg-slate-50"
										/>
									</label>
									<button
										type="submit"
										disabled={Boolean(attempt)}
										className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100 disabled:opacity-50"
									>
										Comprobar
									</button>
								</form>
							)}

							{attempt && (
								<p
									role="status"
									className={
										attempt.correct
											? 'text-sm font-medium text-green-700'
											: 'text-sm font-medium text-red-700'
									}
								>
									{attempt.correct ? (
										'¡Correcto!'
									) : (
										<>
											No es correcto. Respuesta:{' '}
											<span lang={japaneseLang(answerText)}>{answerText}</span>
										</>
									)}
								</p>
							)}
						</li>
					);
				})}
			</ol>

			{answered === exercises.length && (
				<p className="text-sm text-slate-600">
					Has acertado {correct} de {exercises.length}.{' '}
					{correct === exercises.length
						? '¡Perfecto!'
						: 'Puedes repasarlos cuando quieras.'}
				</p>
			)}
		</div>
	);
}
