import { useJapaneseSpeech } from './use-speech';

interface Props {
	/** Qué se pronuncia. Si es `null` o vacío, el botón no se muestra. */
	text: string | null;
	/** Botón compacto, para ir dentro de una tarjeta o una celda. */
	compact?: boolean;
}

/**
 * Botón de escuchar. Se oculta cuando el navegador no puede hablar japonés, para
 * no ofrecer algo que no sonaría.
 */
export default function SpeakButton({ text, compact = false }: Props) {
	const { available, speak } = useJapaneseSpeech();
	const value = text?.trim() ?? '';

	if (!available || value === '') {
		return null;
	}

	return (
		<button
			type="button"
			onClick={() => speak(value)}
			title="Escuchar"
			aria-label={`Escuchar: ${value}`}
			className={[
				'inline-flex shrink-0 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900',
				compact ? 'h-7 w-7' : 'h-9 w-9',
			].join(' ')}
		>
			<svg
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				strokeWidth="1.8"
				strokeLinecap="round"
				strokeLinejoin="round"
				aria-hidden="true"
				className={compact ? 'h-4 w-4' : 'h-5 w-5'}
			>
				<path d="M4 9v6h3.5L12 19V5L7.5 9H4Z" />
				<path d="M16 8.5a5 5 0 0 1 0 7" />
				<path d="M18.5 6a8.5 8.5 0 0 1 0 12" />
			</svg>
		</button>
	);
}
