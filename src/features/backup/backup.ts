/**
 * Copia de seguridad de los datos personales.
 *
 * El contenido lingüístico y los cursos son compartidos y viven en el `seed`,
 * así que la copia solo guarda lo que es de cada cuenta: tarjetas, historial de
 * repasos y progreso de lecciones. Se conservan los nombres de columna de la
 * base de datos para que el archivo se pueda reimportar sin traducciones.
 *
 * `account_id` se omite a propósito: al restaurar, las filas se asignan a la
 * cuenta que importa, no a la cuenta original.
 */

export const BACKUP_FORMAT = 'benkyo-backup';
export const BACKUP_VERSION = 3;

export interface BackupAccount {
	username: string;
	display_name: string | null;
}

export interface BackupProfile {
	interface_language: string;
	daily_goal: number;
	created_at: string;
	updated_at: string;
}

export interface BackupReviewCard {
	id: string;
	learning_item_id: string;
	direction: string;
	card_type: string;
	due_at: string;
	stability: number;
	difficulty: number;
	elapsed_days: number;
	scheduled_days: number;
	learning_steps: number;
	reps: number;
	lapses: number;
	state: number;
	last_review_at: string | null;
	suspended_at: string | null;
	created_at: string;
	updated_at: string;
}

export interface BackupReviewLog {
	id: string;
	review_card_id: string;
	reviewed_at: string;
	rating: number;
	response_time_ms: number | null;
	previous_due_at: string | null;
	next_due_at: string | null;
	algorithm_version: string | null;
	idempotency_key: string | null;
	created_at: string;
}

export interface BackupLessonProgress {
	id: string;
	lesson_id: string;
	status: string;
	started_at: string;
	completed_at: string | null;
	updated_at: string;
}

export interface BackupData {
	format: typeof BACKUP_FORMAT;
	version: typeof BACKUP_VERSION;
	exported_at: string;
	account: BackupAccount;
	profile: BackupProfile | null;
	review_cards: BackupReviewCard[];
	review_logs: BackupReviewLog[];
	lesson_progress: BackupLessonProgress[];
}

export interface BuildBackupInput {
	account: BackupAccount;
	profile: BackupProfile | null;
	reviewCards: BackupReviewCard[];
	reviewLogs: BackupReviewLog[];
	lessonProgress: BackupLessonProgress[];
	now: Date;
}

/** Reúne los datos personales en el objeto que se descarga. */
export function buildBackup({
	account,
	profile,
	reviewCards,
	reviewLogs,
	lessonProgress,
	now,
}: BuildBackupInput): BackupData {
	return {
		format: BACKUP_FORMAT,
		version: BACKUP_VERSION,
		exported_at: now.toISOString(),
		account,
		profile,
		review_cards: reviewCards,
		review_logs: reviewLogs,
		lesson_progress: lessonProgress,
	};
}

/** Nombre del archivo, con la fecha local para ordenar copias. */
export function backupFilename(now: Date): string {
	const year = now.getFullYear();
	const month = String(now.getMonth() + 1).padStart(2, '0');
	const day = String(now.getDate()).padStart(2, '0');

	return `benkyo-${year}-${month}-${day}.json`;
}
