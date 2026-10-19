import { useEffect, useState } from 'react';

import LessonExercises from '../exercises/LessonExercises.tsx';
import SpeakButton from '../audio/SpeakButton.tsx';
import GojuonGrid from './GojuonGrid.tsx';
import type {
	LessonDetail,
	LessonItem,
	LessonStatus,
} from '../../features/courses/courses';
import { getSupabaseBrowserClient } from '../../lib/supabase/client';
import { getCourseStore } from '../../lib/supabase/courses';

interface Props {
	courseSlug: string;
	lessonSlug: string;
}

type Phase = 'loading' | 'signed-out' | 'error' | 'missing' | 'ready';

const STATUS_LABELS: Record<LessonStatus, string> = {
	not_started: 'Sin empezar',
	in_progress: 'En curso',
	completed: 'Completada',
};

function Examples({ examples }: { examples: LessonItem['examples'] }) {
	if (examples.length === 0) {
		return null;
	}

	return (
		<ul className="flex flex-col gap-1.5">
			{examples.map((example) => (
				<li key={example.japanese} className="text-sm">
					<p lang="ja" className="text-slate-900">
						{example.japanese}
					</p>
					{example.reading && (
						<p lang="ja" className="text-xs text-slate-500">
							{example.reading}
						</p>
					)}
					<p className="text-slate-600">{example.translation}</p>
				</li>
			))}
		</ul>
	);
}

function Readings({ readings }: { readings: LessonItem['readings'] }) {
	if (readings.length === 0) {
		return null;
	}

	const on = readings.filter((reading) => reading.type === 'on');
	const kun = readings.filter((reading) => reading.type === 'kun');

	return (
		<dl className="flex flex-col gap-0.5 text-sm text-slate-600">
			{on.length > 0 && (
				<div className="flex gap-2">
					<dt className="text-slate-500">On:</dt>
					<dd lang="ja">{on.map((reading) => reading.reading).join('、')}</dd>
				</div>
			)}
			{kun.length > 0 && (
				<div className="flex gap-2">
					<dt className="text-slate-500">Kun:</dt>
					<dd lang="ja">{kun.map((reading) => reading.reading).join('、')}</dd>
				</div>
			)}
		</dl>
	);
}

function LessonItemCard({ item }: { item: LessonItem }) {
	return (
		<li className="flex flex-col gap-2 rounded-xl border border-slate-200 p-4">
			{item.itemType === 'kana' ? (
				<div className="flex items-baseline gap-3">
					<span lang="ja" className="text-3xl font-bold">
						{item.prompt}
					</span>
					<span className="text-sm text-slate-600">{item.answer}</span>
					<SpeakButton text={item.prompt} compact />
				</div>
			) : item.itemType === 'kanji' ? (
				<div className="flex flex-col gap-2">
					<div className="flex items-baseline gap-3">
						<span lang="ja" className="text-3xl font-bold">
							{item.prompt}
						</span>
						<span className="text-sm text-slate-600">{item.answer}</span>
						<SpeakButton
							text={item.readings[0]?.reading ?? item.prompt}
							compact
						/>
					</div>
					<Readings readings={item.readings} />
				</div>
			) : item.itemType === 'grammar' ? (
				<div className="flex flex-col gap-2">
					<div className="flex flex-col">
						<span className="font-medium text-slate-900">{item.prompt}</span>
						{item.extra && (
							<span className="text-sm text-slate-500">{item.extra}</span>
						)}
					</div>
					{item.answer && (
						<p className="text-sm text-slate-700">{item.answer}</p>
					)}
					<Examples examples={item.examples} />
				</div>
			) : (
				<div className="flex flex-col gap-2">
					<div className="flex items-baseline gap-3">
						<span lang="ja" className="text-2xl font-bold">
							{item.prompt}
						</span>
						{item.reading && (
							<span lang="ja" className="text-sm text-slate-600">
								{item.reading}
							</span>
						)}
						<SpeakButton text={item.reading ?? item.prompt} compact />
					</div>
					{item.answer && <p className="text-slate-700">{item.answer}</p>}
					<Examples examples={item.examples} />
				</div>
			)}
		</li>
	);
}

export default function LessonView({ courseSlug, lessonSlug }: Props) {
	const [phase, setPhase] = useState<Phase>('loading');
	const [lesson, setLesson] = useState<LessonDetail | null>(null);
	const [saving, setSaving] = useState(false);
	const [createdCards, setCreatedCards] = useState<number | null>(null);
	const [saveError, setSaveError] = useState<string | null>(null);

	useEffect(() => {
		let active = true;

		async function load() {
			setPhase('loading');
			setCreatedCards(null);
			setSaveError(null);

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
				const loaded = await getCourseStore().getLesson(courseSlug, lessonSlug);

				if (!active) {
					return;
				}

				if (!loaded) {
					setPhase('missing');
					return;
				}

				setLesson(loaded);
				setPhase('ready');

				// Empezar la lección no debe bloquear la lectura.
				try {
					await getCourseStore().startLesson(loaded.id);
					if (active) {
						setLesson((current) =>
							current && current.status === 'not_started'
								? { ...current, status: 'in_progress' }
								: current,
						);
					}
				} catch {
					// Si falla, la lección se sigue pudiendo leer.
				}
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
	}, [courseSlug, lessonSlug]);

	async function handleComplete() {
		if (!lesson || saving) {
			return;
		}

		setSaving(true);
		setSaveError(null);

		try {
			const created = await getCourseStore().completeLesson(lesson.id);
			setCreatedCards(created);
			setLesson({ ...lesson, status: 'completed' });
		} catch {
			setSaveError('No se pudo completar la lección. Vuelve a intentarlo.');
		} finally {
			setSaving(false);
		}
	}

	if (phase === 'loading') {
		return <p className="text-sm text-slate-500">Cargando la lección…</p>;
	}

	if (phase === 'signed-out') {
		return (
			<p className="text-slate-600">
				Necesitas una cuenta para ver las lecciones.{' '}
				<a href="/login" className="font-medium text-slate-900 underline">
					Inicia sesión
				</a>
				.
			</p>
		);
	}

	if (phase === 'missing') {
		return (
			<div className="flex flex-col gap-2">
				<p className="text-slate-600">Esta lección no existe.</p>
				<a href="/courses" className="text-sm font-medium underline">
					Volver a los cursos
				</a>
			</div>
		);
	}

	if (phase === 'error' || !lesson) {
		return (
			<p role="alert" className="text-sm text-red-600">
				No se pudo cargar la lección.
			</p>
		);
	}

	const completed = lesson.status === 'completed';

	// Una lección de kana se muestra como la tabla del silabario; el resto, en
	// tarjetas, porque cada elemento trae lecturas, ejemplos y significados.
	const isKanaLesson =
		lesson.items.length > 0 &&
		lesson.items.every((item) => item.itemType === 'kana');

	return (
		<div className="flex flex-col gap-5">
			<div className="flex flex-col gap-1">
				<a
					href="/courses"
					className="text-xs font-medium text-slate-500 hover:text-slate-900"
				>
					← {lesson.course.title}
				</a>
				<div className="flex items-center justify-between gap-3">
					<h2 className="min-w-0 break-words text-xl font-semibold">
						{lesson.title}
					</h2>
					<span className="shrink-0 text-xs text-slate-500">
						{STATUS_LABELS[lesson.status]}
					</span>
				</div>
				{lesson.description && (
					<p className="text-sm text-slate-600">{lesson.description}</p>
				)}
			</div>

			{lesson.items.length === 0 ? (
				<p className="text-sm text-slate-500">
					Esta lección todavía no tiene contenido.
				</p>
			) : isKanaLesson ? (
				<GojuonGrid items={lesson.items} />
			) : (
				<ul className="flex flex-col gap-3">
					{lesson.items.map((item) => (
						<LessonItemCard key={item.id} item={item} />
					))}
				</ul>
			)}

			<LessonExercises lessonId={lesson.id} />

			<div className="flex flex-col gap-3 border-t border-slate-200 pt-4">
				{createdCards !== null ? (
					<div className="flex flex-col gap-2">
						<p role="status" className="text-sm text-green-700">
							{createdCards > 0
								? `Lección completada. Se han añadido ${createdCards} ${createdCards === 1 ? 'tarjeta' : 'tarjetas'} para repasar.`
								: 'Lección completada. Ya tenías todas sus tarjetas.'}
						</p>
						<a
							href="/study"
							className="self-start rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
						>
							Ir a repasar
						</a>
					</div>
				) : (
					<button
						type="button"
						onClick={handleComplete}
						disabled={saving}
						className="self-start rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
					>
						{completed ? 'Repetir y añadir tarjetas' : 'Terminar lección'}
					</button>
				)}

				{saveError && (
					<p role="alert" className="text-sm text-red-600">
						{saveError}
					</p>
				)}
			</div>
		</div>
	);
}
