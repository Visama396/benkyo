import { GOJUON_VOWELS, buildGojuonRows } from '../../domain/learning/kana';
import type { LessonItem } from '../../features/courses/courses';
import { useJapaneseSpeech } from '../audio/use-speech';

interface Props {
	items: LessonItem[];
}

/**
 * Cuadrícula del gojūon para una lección de kana: una fila por grupo (a, ka,
 * sa…) y una columna por vocal. Los huecos del silabario se dejan vacíos.
 *
 * Si el navegador tiene voz japonesa, cada carácter se puede pulsar para oírlo.
 */
export default function GojuonGrid({ items }: Props) {
	const { available, speak } = useJapaneseSpeech();

	const rows = buildGojuonRows(
		items.map((item) => ({
			prompt: item.prompt,
			romaji: item.answer ?? '',
			rowGroup: item.rowGroup,
		})),
	);

	return (
		<div className="overflow-x-auto">
			<table className="w-full border-separate border-spacing-1">
				<thead>
					<tr>
						<th scope="col" aria-hidden="true" className="w-8" />
						{GOJUON_VOWELS.map((vowel) => (
							<th
								key={vowel}
								scope="col"
								className="pb-1 text-center text-xs font-medium text-slate-500"
							>
								{vowel}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{rows.map((row) => (
						<tr key={row.rowGroup}>
							<th
								scope="row"
								className="pr-1 text-right text-xs font-medium text-slate-500"
							>
								{row.label}
							</th>
							{row.cells.map((cell, index) => (
								<td
									key={index}
									className="h-14 rounded-lg border border-slate-200 p-1 text-center align-middle"
								>
									{cell ? (
										available ? (
											<button
												type="button"
												onClick={() => speak(cell.prompt)}
												aria-label={`Escuchar: ${cell.prompt} (${cell.romaji})`}
												className="flex h-full w-full flex-col items-center justify-center rounded leading-none hover:bg-slate-50"
											>
												<span lang="ja" className="text-2xl font-bold">
													{cell.prompt}
												</span>
												<span className="text-[11px] text-slate-500">
													{cell.romaji}
												</span>
											</button>
										) : (
											<span className="flex flex-col items-center leading-none">
												<span lang="ja" className="text-2xl font-bold">
													{cell.prompt}
												</span>
												<span className="text-[11px] text-slate-500">
													{cell.romaji}
												</span>
											</span>
										)
									) : null}
								</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}
