import { useEffect, useMemo, useState } from 'react';

import type { LearningItemType } from '../../domain/learning/learning-items';
import {
	SEARCH_GROUP_LIMIT,
	type DictionaryDetail,
	type DictionaryEntry,
	type SearchMatch,
	groupMatches,
	itemTypeLabel,
	searchCatalog,
	truncate,
} from '../../features/search/dictionary';
import { japaneseLang } from '../../lib/japanese';
import { getSupabaseBrowserClient } from '../../lib/supabase/client';
import { getDictionaryStore } from '../../lib/supabase/dictionary';
import { speechText } from '../../lib/speech';
import SpeakButton from '../audio/SpeakButton.tsx';

type Phase = 'loading' | 'signed-out' | 'error' | 'ready';

/** Longitud máxima del significado en el listado. */
const MEANING_MAX = 80;

/** Color del distintivo de cada tipo de contenido. */
const TYPE_STYLES: Record<LearningItemType, string> = {
	vocabulary: 'bg-slate-200 text-slate-900',
	kanji: 'bg-red-100 text-red-900',
	grammar: 'bg-emerald-100 text-emerald-900',
	kana: 'bg-amber-100 text-amber-900',
};

function TypeBadge({ itemType }: { itemType: LearningItemType }) {
	return (
		<span
			className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${TYPE_STYLES[itemType]}`}
		>
			{itemTypeLabel(itemType)}
		</span>
	);
}

function Examples({ examples }: { examples: DictionaryDetail['examples'] }) {
	if (examples.length === 0) {
		return null;
	}

	return (
		<div className="flex flex-col gap-1.5">
			<h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
				Ejemplos
			</h3>
			<ul className="flex flex-col gap-2">
				{examples.map((example) => (
					<li key={example.japanese} className="text-sm">
						<p lang={japaneseLang(example.japanese)} className="text-slate-900">
							{example.japanese}
						</p>
						{example.reading && (
							<p
								lang={japaneseLang(example.reading)}
								className="text-xs text-slate-500"
							>
								{example.reading}
							</p>
						)}
						<p className="text-slate-600">{example.translation}</p>
					</li>
				))}
			</ul>
		</div>
	);
}

function Relations({
	detail,
	onSelect,
}: {
	detail: DictionaryDetail;
	onSelect: (learningItemId: string) => void;
}) {
	if (detail.relations.length === 0) {
		return null;
	}

	const title = detail.itemType === 'kanji' ? 'Palabras' : 'Kanji';

	return (
		<div className="flex flex-col gap-1.5">
			<h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
				{title}
			</h3>
			<ul className="flex flex-wrap gap-2">
				{detail.relations.map((relation) => (
					<li key={relation.learningItemId}>
						<button
							type="button"
							onClick={() => onSelect(relation.learningItemId)}
							className="rounded-lg border border-slate-200 px-3 py-2 text-sm hover:border-slate-900"
						>
							<span lang={japaneseLang(relation.label)} className="font-medium">
								{relation.label}
							</span>
							{relation.reading && (
								<span
									lang={japaneseLang(relation.reading)}
									className="ml-1.5 text-xs text-slate-500"
								>
									{relation.reading}
								</span>
							)}
						</button>
					</li>
				))}
			</ul>
		</div>
	);
}

interface DetailPanelProps {
	detail: DictionaryDetail | null;
	loading: boolean;
	adding: boolean;
	error: string | null;
	addError: string | null;
	onAdd: () => void;
	onClose: () => void;
	onSelect: (learningItemId: string) => void;
}

function DetailPanel({
	detail,
	loading,
	adding,
	error,
	addError,
	onAdd,
	onClose,
	onSelect,
}: DetailPanelProps) {
	return (
		<section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
			<div className="flex items-center justify-between gap-3">
				<h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
					Detalle
				</h2>
				<button
					type="button"
					onClick={onClose}
					className="rounded-md px-3 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900"
					aria-label="Cerrar el detalle"
				>
					Cerrar
				</button>
			</div>

			{loading ? (
				<p className="text-sm text-slate-500">Cargando…</p>
			) : error || !detail ? (
				<p role="alert" className="text-sm text-red-600">
					{error ?? 'No se pudo cargar el detalle.'}
				</p>
			) : (
				<>
					<div className="flex flex-col gap-2">
						<div className="flex flex-wrap items-baseline gap-3">
							<span
								lang={japaneseLang(detail.label)}
								className="break-words text-3xl font-bold text-slate-900"
							>
								{detail.label}
							</span>
							{detail.reading && (
								<span
									lang={japaneseLang(detail.reading)}
									className="text-base text-slate-600"
								>
									{detail.reading}
								</span>
							)}
							<TypeBadge itemType={detail.itemType} />
							<SpeakButton
								text={speechText(detail.itemType, detail.label, detail.reading)}
							/>
						</div>

						{detail.meaning && (
							<p className="text-slate-700">{detail.meaning}</p>
						)}

						<dl className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
							{detail.partOfSpeech && (
								<div className="flex gap-1">
									<dt>Categoría:</dt>
									<dd className="text-slate-700">{detail.partOfSpeech}</dd>
								</div>
							)}
							{detail.jlptLevel && (
								<div className="flex gap-1">
									<dt>JLPT:</dt>
									<dd className="text-slate-700">N{detail.jlptLevel}</dd>
								</div>
							)}
							{detail.strokeCount && (
								<div className="flex gap-1">
									<dt>Trazo:</dt>
									<dd className="text-slate-700">{detail.strokeCount}</dd>
								</div>
							)}
							{detail.script && (
								<div className="flex gap-1">
									<dt>Silabario:</dt>
									<dd className="text-slate-700">{detail.script}</dd>
								</div>
							)}
							{detail.rowGroup && (
								<div className="flex gap-1">
									<dt>Fila:</dt>
									<dd className="text-slate-700">{detail.rowGroup}</dd>
								</div>
							)}
						</dl>

						{(detail.onReadings.length > 0 ||
							detail.kunReadings.length > 0) && (
							<dl className="flex flex-col gap-0.5 text-sm text-slate-600">
								{detail.onReadings.length > 0 && (
									<div className="flex gap-2">
										<dt className="text-slate-500">On:</dt>
										<dd lang="ja">{detail.onReadings.join('、')}</dd>
									</div>
								)}
								{detail.kunReadings.length > 0 && (
									<div className="flex gap-2">
										<dt className="text-slate-500">Kun:</dt>
										<dd lang="ja">{detail.kunReadings.join('、')}</dd>
									</div>
								)}
							</dl>
						)}

						{detail.itemType === 'vocabulary' && detail.readings.length > 1 && (
							<p className="text-sm text-slate-600">
								Lecturas: <span lang="ja">{detail.readings.join('、')}</span>
							</p>
						)}

						{detail.notes && (
							<p className="text-sm text-slate-500">{detail.notes}</p>
						)}
					</div>

					<Examples examples={detail.examples} />
					<Relations detail={detail} onSelect={onSelect} />

					<div className="flex flex-col gap-2 border-t border-slate-200 pt-3">
						{detail.inStudy ? (
							<div className="flex flex-wrap items-center gap-3">
								<span role="status" className="text-sm text-green-700">
									Ya está en tu estudio.
								</span>
								<a href="/study" className="text-sm font-medium underline">
									Ir a repasar
								</a>
							</div>
						) : (
							<button
								type="button"
								onClick={onAdd}
								disabled={adding}
								className="self-start rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
							>
								{adding ? 'Añadiendo…' : 'Añadir al estudio'}
							</button>
						)}

						{addError && (
							<p role="alert" className="text-sm text-red-600">
								{addError}
							</p>
						)}
					</div>
				</>
			)}
		</section>
	);
}

function ResultList({
	matches,
	selectedId,
	onSelect,
}: {
	matches: SearchMatch[];
	selectedId: string | null;
	onSelect: (entry: DictionaryEntry) => void;
}) {
	const groups = groupMatches(matches);

	return (
		<div className="flex flex-col gap-5">
			{groups.map((group) => (
				<div key={group.itemType} className="flex flex-col gap-2">
					<h2 className="text-sm font-semibold text-slate-500">
						{group.label}
					</h2>
					<ul className="flex flex-col gap-1">
						{group.matches.map((match) => {
							const active = match.entry.learningItemId === selectedId;

							return (
								<li key={match.entry.learningItemId}>
									<button
										type="button"
										onClick={() => onSelect(match.entry)}
										className={`flex w-full flex-col items-start gap-1 rounded-lg border px-3 py-2 text-left ${
											active
												? 'border-slate-900 bg-slate-50'
												: 'border-slate-200 hover:border-slate-400'
										}`}
									>
										<span className="flex min-w-0 flex-wrap items-baseline gap-2">
											<span
												lang={japaneseLang(match.entry.label)}
												className="break-words text-lg font-semibold text-slate-900"
											>
												{match.entry.label}
											</span>
											{match.entry.reading && (
												<span
													lang={japaneseLang(match.entry.reading)}
													className="text-sm text-slate-500"
												>
													{match.entry.reading}
												</span>
											)}
										</span>
										{match.entry.meaning && (
											<span className="text-sm text-slate-600">
												{truncate(match.entry.meaning, MEANING_MAX)}
											</span>
										)}
									</button>
								</li>
							);
						})}
					</ul>
				</div>
			))}
		</div>
	);
}

export default function DictionarySearch() {
	const [phase, setPhase] = useState<Phase>('loading');
	const [catalog, setCatalog] = useState<DictionaryEntry[]>([]);
	const [query, setQuery] = useState('');
	const [selected, setSelected] = useState<DictionaryEntry | null>(null);
	const [detail, setDetail] = useState<DictionaryDetail | null>(null);
	const [detailLoading, setDetailLoading] = useState(false);
	const [detailError, setDetailError] = useState<string | null>(null);
	const [adding, setAdding] = useState(false);
	const [addError, setAddError] = useState<string | null>(null);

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
				const entries = await getDictionaryStore().listCatalog();

				if (!active) {
					return;
				}

				setCatalog(entries);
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

	const matches = useMemo(
		() => searchCatalog(catalog, query),
		[catalog, query],
	);

	useEffect(() => {
		if (!selected) {
			setDetail(null);
			setDetailError(null);
			return;
		}

		let active = true;
		const learningItemId = selected.learningItemId;

		setDetail(null);
		setDetailError(null);
		setDetailLoading(true);
		setAdding(false);
		setAddError(null);

		async function load() {
			try {
				const loaded = await getDictionaryStore().getEntry(learningItemId);

				if (active) {
					setDetail(loaded);
					setDetailLoading(false);
				}
			} catch {
				if (active) {
					setDetailError('No se pudo cargar el detalle.');
					setDetailLoading(false);
				}
			}
		}

		void load();

		return () => {
			active = false;
		};
	}, [selected]);

	/** Abre el detalle de un elemento por su identificador (desde una relación). */
	function selectById(learningItemId: string) {
		const entry = catalog.find(
			(item) => item.learningItemId === learningItemId,
		);

		if (entry) {
			setSelected(entry);
			return;
		}

		const relation = detail?.relations.find(
			(item) => item.learningItemId === learningItemId,
		);

		if (relation) {
			setSelected({
				learningItemId: relation.learningItemId,
				itemType: relation.itemType,
				label: relation.label,
				reading: relation.reading,
				readings: relation.reading ? [relation.reading] : [],
				meaning: null,
				hint: null,
			});
		}
	}

	async function handleAdd() {
		if (!detail || adding) {
			return;
		}

		setAdding(true);
		setAddError(null);

		try {
			await getDictionaryStore().addToStudy(detail.learningItemId);
			setDetail((current) =>
				current ? { ...current, inStudy: true } : current,
			);
		} catch {
			setAddError('No se pudo añadir al estudio. Vuelve a intentarlo.');
		} finally {
			setAdding(false);
		}
	}

	if (phase === 'loading') {
		return <p className="text-sm text-slate-500">Cargando el diccionario…</p>;
	}

	if (phase === 'signed-out') {
		return (
			<p className="text-slate-600">
				Necesitas una cuenta para consultar el diccionario.{' '}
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
				No se pudo cargar el diccionario.
			</p>
		);
	}

	const trimmed = query.trim();
	const hasQuery = trimmed !== '';

	return (
		<div className="flex flex-col gap-5">
			<div className="flex flex-col gap-2">
				<label htmlFor="dictionary-query" className="sr-only">
					Buscar en el diccionario
				</label>
				<input
					id="dictionary-query"
					type="search"
					value={query}
					onChange={(event) => setQuery(event.target.value)}
					placeholder="Palabra, lectura (kana o romaji) o kanji"
					className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400"
					autoComplete="off"
				/>
				<p className="text-xs text-slate-500">
					Puedes escribir en kana, en romaji o en español. Se muestran hasta{' '}
					{SEARCH_GROUP_LIMIT} resultados por tipo.
				</p>
			</div>

			{selected && (
				<DetailPanel
					detail={detail}
					loading={detailLoading}
					adding={adding}
					error={detailError}
					addError={addError}
					onAdd={handleAdd}
					onClose={() => setSelected(null)}
					onSelect={selectById}
				/>
			)}

			{!hasQuery ? (
				<p className="text-sm text-slate-500">
					Hay {catalog.length} elementos en el diccionario. Escribe para buscar.
				</p>
			) : matches.length === 0 ? (
				<p className="text-sm text-slate-500">
					Sin resultados para «{trimmed}». Prueba con otra escritura, la lectura
					o un kanji.
				</p>
			) : (
				<ResultList
					matches={matches}
					selectedId={selected?.learningItemId ?? null}
					onSelect={(entry) => setSelected(entry)}
				/>
			)}
		</div>
	);
}
