import { useEffect, useState } from 'react';

import {
	courseProgress,
	lessonHref,
	type CourseSummary,
	type LessonStatus,
} from '../../features/courses/courses';
import { getSupabaseBrowserClient } from '../../lib/supabase/client';
import { getCourseStore } from '../../lib/supabase/courses';

type Phase = 'loading' | 'signed-out' | 'error' | 'empty' | 'ready';

const STATUS_LABELS: Record<LessonStatus, string> = {
	not_started: 'Sin empezar',
	in_progress: 'En curso',
	completed: 'Completada',
};

const STATUS_CLASSES: Record<LessonStatus, string> = {
	not_started: 'bg-slate-100 text-slate-600',
	in_progress: 'bg-amber-100 text-amber-800',
	completed: 'bg-green-100 text-green-800',
};

export default function CourseCatalog() {
	const [phase, setPhase] = useState<Phase>('loading');
	const [courses, setCourses] = useState<CourseSummary[]>([]);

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
				const catalog = await getCourseStore().listCourses();

				if (!active) {
					return;
				}

				setCourses(catalog);
				setPhase(catalog.length === 0 ? 'empty' : 'ready');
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
		return <p className="text-sm text-slate-500">Cargando los cursos…</p>;
	}

	if (phase === 'signed-out') {
		return (
			<p className="text-slate-600">
				Necesitas una cuenta para ver los cursos.{' '}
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
				No se pudieron cargar los cursos.
			</p>
		);
	}

	if (phase === 'empty') {
		return (
			<p className="text-sm text-slate-500">
				Todavía no hay ningún curso publicado.
			</p>
		);
	}

	return (
		<div className="flex flex-col gap-6">
			{courses.map((course) => {
				const progress = courseProgress(course);

				return (
					<section key={course.id} className="flex flex-col gap-3">
						<div className="flex items-baseline justify-between gap-3">
							<h2 className="text-lg font-semibold">{course.title}</h2>
							<span className="text-xs text-slate-500">
								{progress.completed}/{progress.total} lecciones
							</span>
						</div>

						{course.description && (
							<p className="text-sm text-slate-600">{course.description}</p>
						)}

						<ol className="flex flex-col divide-y divide-slate-200 rounded-xl border border-slate-200">
							{course.lessons.map((lesson) => (
								<li key={lesson.id}>
									<a
										href={lessonHref(course.slug, lesson.slug)}
										className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50"
									>
										<span className="flex min-w-0 flex-col">
											<span className="break-words font-medium text-slate-900">
												{lesson.title}
											</span>
											<span className="text-xs text-slate-500">
												{lesson.itemCount}{' '}
												{lesson.itemCount === 1 ? 'elemento' : 'elementos'}
											</span>
										</span>
										<span
											className={[
												'shrink-0 rounded-full px-2 py-0.5 text-xs font-medium',
												STATUS_CLASSES[lesson.status],
											].join(' ')}
										>
											{STATUS_LABELS[lesson.status]}
										</span>
									</a>
								</li>
							))}
						</ol>
					</section>
				);
			})}
		</div>
	);
}
