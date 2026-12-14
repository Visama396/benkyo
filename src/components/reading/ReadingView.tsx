import { useEffect, useState } from 'react';

import {
	furiganaFor,
	levelLabel,
	READING_HREF,
	type ReadingTextDetail,
	type ReadingToken,
	tokenHasDetail,
} from '../../features/reading/reading';
import { getSupabaseBrowserClient } from '../../lib/supabase/client';
import { getReadingStore } from '../../lib/supabase/reading';

interface Props {
	slug: string;
}

type Phase = 'loading' | 'signed-out' | 'error' | 'missing' | 'ready';

const FURIGANA_KEY = 'benkyo:lectura:furigana';

function TokenText({
	token,
	furigana,
}: {
	token: ReadingToken;
	furigana: boolean;
}) {
	const segments = furigana ? furiganaFor(token) : null;

	if (!segments) {
		return <>{token.surface}</>;
	}

	return (
		<>
			{segments.map((segment, index) =>
				segment.reading ? (
					<ruby key={index}>
						{segment.text}
						<rt>{segment.reading}</rt>
					</ruby>
				) : (
					<span key={index}>{segment.text}</span>
				),
			)}
		</>
	);
}

function Token({
	token,
	furigana,
	active,
	onSelect,
}: {
	token: ReadingToken;
	furigana: boolean;
	active: boolean;
	onSelect: (token: ReadingToken) => void;
}) {
	if (!tokenHasDetail(token)) {
		return (
			<span>
				<TokenText token={token} furigana={furigana} />
			</span>
		);
	}

	return (
		<button
			type="button"
			onClick={() => onSelect(token)}
			className={[
				'rounded px-0.5 underline decoration-dotted decoration-slate-400 underline-offset-4 transition-colors hover:bg-amber-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900',
				active ? 'bg-amber-100' : '',
			].join(' ')}
		>
			<TokenText token={token} furigana={furigana} />
		</button>
	);
}

function TokenDetail({
	token,
	onClose,
	onAdd,
	adding,
	added,
	error,
}: {
	token: ReadingToken;
	onClose: () => void;
	onAdd: () => void;
	adding: boolean;
	added: boolean;
	error: string | null;
}) {
	return (
		<div className="flex flex-col gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3">
			<div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
				<span lang="ja" className="text-lg font-semibold">
					{token.surface}
				</span>
				{token.reading && token.reading !== token.surface && (
					<span lang="ja" className="text-sm text-slate-600">
						{token.reading}
					</span>
				)}
				<button
					type="button"
					onClick={onClose}
					className="ml-auto text-xs font-medium text-slate-500 underline hover:text-slate-900"
				>
					Cerrar
				</button>
			</div>
			{token.meaning && (
				<p className="text-sm text-slate-700">{token.meaning}</p>
			)}
			{token.learningItemId && (
				<div className="flex flex-wrap items-center gap-2">
					<button
						type="button"
						onClick={onAdd}
						disabled={adding || added}
						className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-700 disabled:opacity-50"
					>
						{added
							? 'En el estudio'
							: adding
								? 'Añadiendo…'
								: 'Añadir al estudio'}
					</button>
					{added && (
						<a
							href="/study"
							className="text-xs font-medium text-slate-900 underline"
						>
							Ir a estudiar
						</a>
					)}
					{error && (
						<span role="alert" className="text-xs text-red-600">
							{error}
						</span>
					)}
				</div>
			)}
		</div>
	);
}

export default function ReadingView({ slug }: Props) {
	const [phase, setPhase] = useState<Phase>('loading');
	const [text, setText] = useState<ReadingTextDetail | null>(null);
	const [furigana, setFurigana] = useState(true);
	const [showTranslation, setShowTranslation] = useState(false);
	const [selected, setSelected] = useState<ReadingToken | null>(null);
	const [addingTokenId, setAddingTokenId] = useState<string | null>(null);
	const [addedTokenIds, setAddedTokenIds] = useState<Set<string>>(new Set());
	const [addErrors, setAddErrors] = useState<Record<string, string>>({});

	useEffect(() => {
		const stored = window.localStorage.getItem(FURIGANA_KEY);

		if (stored === 'off') {
			setFurigana(false);
		}
	}, []);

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
				const loaded = await getReadingStore().getText(slug);

				if (!active) {
					return;
				}

				setText(loaded);
				setPhase(loaded ? 'ready' : 'missing');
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
	}, [slug]);

	function toggleFurigana() {
		setFurigana((current) => {
			const next = !current;
			window.localStorage.setItem(FURIGANA_KEY, next ? 'on' : 'off');
			return next;
		});
	}

	async function addToStudy(token: ReadingToken) {
		if (!token.learningItemId || addingTokenId) {
			return;
		}

		setAddingTokenId(token.id);
		setAddErrors((current) => {
			const next = { ...current };
			delete next[token.id];
			return next;
		});

		try {
			await getReadingStore().addToStudy(token.learningItemId);
			setAddedTokenIds((current) => new Set(current).add(token.id));
		} catch {
			setAddErrors((current) => ({
				...current,
				[token.id]: 'No se pudo añadir.',
			}));
		} finally {
			setAddingTokenId(null);
		}
	}

	if (phase === 'loading') {
		return <p className="text-sm text-slate-500">Cargando el texto…</p>;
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
				No se pudo cargar el texto. Recarga la página para intentarlo de nuevo.
			</p>
		);
	}

	if (phase === 'missing' || !text) {
		return (
			<div className="flex flex-col gap-3">
				<p className="text-slate-600">
					Ese texto no existe o no está publicado.
				</p>
				<a
					href={READING_HREF}
					className="text-sm font-medium text-slate-900 underline"
				>
					Volver a la lectura
				</a>
			</div>
		);
	}

	const level = levelLabel(text.level);

	return (
		<article className="flex flex-col gap-4">
			<div className="flex flex-col gap-1">
				<a
					href={READING_HREF}
					className="self-start text-sm font-medium text-slate-500 underline hover:text-slate-900"
				>
					← Lectura
				</a>
				<div className="flex flex-wrap items-baseline gap-2">
					<h2 className="text-xl font-bold">{text.title}</h2>
					{level && (
						<span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
							{level}
						</span>
					)}
				</div>
				{text.description && (
					<p className="text-sm text-slate-600">{text.description}</p>
				)}
			</div>

			<div className="flex flex-wrap gap-2">
				<button
					type="button"
					onClick={toggleFurigana}
					aria-pressed={furigana}
					className={[
						'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
						furigana
							? 'border-slate-900 bg-slate-900 text-white'
							: 'border-slate-300 text-slate-600 hover:border-slate-400 hover:text-slate-900',
					].join(' ')}
				>
					Furigana
				</button>
				<button
					type="button"
					onClick={() => setShowTranslation((current) => !current)}
					aria-pressed={showTranslation}
					className={[
						'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
						showTranslation
							? 'border-slate-900 bg-slate-900 text-white'
							: 'border-slate-300 text-slate-600 hover:border-slate-400 hover:text-slate-900',
					].join(' ')}
				>
					Traducción
				</button>
			</div>

			{text.sentences.length === 0 ? (
				<p className="text-slate-600">Este texto todavía no tiene frases.</p>
			) : (
				<div className="flex flex-col gap-4">
					<p
						lang="ja"
						className="text-xl leading-loose tracking-wide text-slate-900 sm:text-2xl"
					>
						{text.sentences.map((sentence) => (
							<span key={sentence.id}>
								{sentence.tokens.length > 0
									? sentence.tokens.map((token) => (
											<Token
												key={token.id}
												token={token}
												furigana={furigana}
												active={selected?.id === token.id}
												onSelect={(value) =>
													setSelected((current) =>
														current?.id === value.id ? null : value,
													)
												}
											/>
										))
									: sentence.japanese}
							</span>
						))}
					</p>

					{selected && (
						<TokenDetail
							token={selected}
							onClose={() => setSelected(null)}
							onAdd={() => void addToStudy(selected)}
							adding={addingTokenId === selected.id}
							added={addedTokenIds.has(selected.id)}
							error={addErrors[selected.id] ?? null}
						/>
					)}

					{showTranslation && (
						<div className="flex flex-col gap-3 border-t border-slate-200 pt-4">
							{text.sentences.map((sentence) => (
								<div key={sentence.id} className="flex flex-col gap-0.5">
									{sentence.reading && (
										<p lang="ja" className="text-sm text-slate-500">
											{sentence.reading}
										</p>
									)}
									<p className="text-sm text-slate-700">
										{sentence.translation}
									</p>
								</div>
							))}
						</div>
					)}
				</div>
			)}

			<p className="text-sm text-slate-500">
				<button
					type="button"
					onClick={() => setShowTranslation((current) => !current)}
					className="font-medium text-slate-900 underline"
				>
					{showTranslation ? 'Ocultar' : 'Mostrar'} las traducciones
				</button>{' '}
				para comprobar lo que has entendido.
			</p>
		</article>
	);
}
