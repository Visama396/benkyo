import { useState } from 'react';

import { backupFilename } from '../../features/backup/backup';
import { exportBackup } from '../../lib/supabase/backup';

type Status = { kind: 'ok' | 'error'; text: string } | null;

/** Dispara la descarga de un texto como archivo JSON. */
function downloadJson(filename: string, contents: string): void {
	const blob = new Blob([contents], { type: 'application/json' });
	const url = URL.createObjectURL(blob);
	const link = document.createElement('a');

	link.href = url;
	link.download = filename;
	document.body.append(link);
	link.click();
	link.remove();

	// Dar tiempo al navegador a empezar la descarga antes de liberar la URL.
	setTimeout(() => URL.revokeObjectURL(url), 0);
}

export default function BackupPanel() {
	const [busy, setBusy] = useState(false);
	const [status, setStatus] = useState<Status>(null);

	async function handleExport() {
		if (busy) {
			return;
		}

		setBusy(true);
		setStatus(null);

		try {
			const backup = await exportBackup();
			const exportedAt = new Date(backup.exported_at);

			downloadJson(backupFilename(exportedAt), JSON.stringify(backup, null, 2));

			setStatus({
				kind: 'ok',
				text: `Copia descargada: ${backup.review_cards.length} tarjetas, ${backup.review_logs.length} repasos y ${backup.lesson_progress.length} lecciones empezadas.`,
			});
		} catch (error) {
			setStatus({
				kind: 'error',
				text:
					error instanceof Error
						? error.message
						: 'No se pudo preparar la copia.',
			});
		} finally {
			setBusy(false);
		}
	}

	return (
		<section className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4">
			<h2 className="text-lg font-semibold">Copia de seguridad</h2>
			<p className="text-sm text-slate-600">
				Descarga en un archivo JSON tus tarjetas, tu historial de repasos y tu
				progreso en las lecciones. El contenido del curso no se incluye porque
				vive en la base de datos compartida.
			</p>
			<button
				type="button"
				onClick={handleExport}
				disabled={busy}
				className="self-start rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-700 disabled:opacity-50"
			>
				{busy ? 'Preparando la copia…' : 'Descargar copia'}
			</button>
			{status && (
				<p
					role={status.kind === 'error' ? 'alert' : 'status'}
					className={
						status.kind === 'error'
							? 'text-sm text-red-600'
							: 'text-sm text-emerald-700'
					}
				>
					{status.text}
				</p>
			)}
		</section>
	);
}
