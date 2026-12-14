import { describe, expect, it } from 'vitest';

import {
	BACKUP_FORMAT,
	BACKUP_VERSION,
	backupFilename,
	buildBackup,
	type BackupLessonProgress,
	type BackupReviewCard,
	type BackupReviewLog,
} from '../../src/features/backup/backup';

const card: BackupReviewCard = {
	id: 'card-1',
	learning_item_id: 'item-1',
	direction: 'recognition',
	card_type: 'meaning',
	due_at: '2026-11-27T08:00:00.000Z',
	stability: 2.5,
	difficulty: 4.1,
	elapsed_days: 1,
	scheduled_days: 3,
	learning_steps: 0,
	reps: 2,
	lapses: 0,
	state: 2,
	last_review_at: '2026-11-26T08:00:00.000Z',
	suspended_at: null,
	created_at: '2026-11-25T08:00:00.000Z',
	updated_at: '2026-11-26T08:00:00.000Z',
};

const log: BackupReviewLog = {
	id: 'log-1',
	review_card_id: 'card-1',
	reviewed_at: '2026-11-26T08:00:00.000Z',
	rating: 3,
	response_time_ms: 1200,
	previous_due_at: '2026-11-26T07:00:00.000Z',
	next_due_at: '2026-11-27T08:00:00.000Z',
	algorithm_version: 'ts-fsrs (5.4.2)',
	idempotency_key: 'key-1',
	created_at: '2026-11-26T08:00:00.000Z',
};

const lesson: BackupLessonProgress = {
	id: 'progress-1',
	lesson_id: 'lesson-1',
	status: 'completed',
	started_at: '2026-11-25T08:00:00.000Z',
	completed_at: '2026-11-25T09:00:00.000Z',
	updated_at: '2026-11-25T09:00:00.000Z',
};

describe('buildBackup', () => {
	const now = new Date('2026-11-26T10:30:00.000Z');

	it('incluye la versión del formato y la fecha de exportación', () => {
		const backup = buildBackup({
			account: { username: 'victor', display_name: 'Víctor' },
			profile: {
				interface_language: 'es',
				daily_goal: 20,
				created_at: '2026-11-01T00:00:00.000Z',
				updated_at: '2026-11-01T00:00:00.000Z',
			},
			reviewCards: [card],
			reviewLogs: [log],
			lessonProgress: [lesson],
			now,
		});

		expect(backup.format).toBe(BACKUP_FORMAT);
		expect(backup.version).toBe(BACKUP_VERSION);
		expect(backup.exported_at).toBe(now.toISOString());
	});

	it('conserva las filas tal y como vienen de la base de datos', () => {
		const backup = buildBackup({
			account: { username: 'victor', display_name: null },
			profile: null,
			reviewCards: [card],
			reviewLogs: [log],
			lessonProgress: [lesson],
			now,
		});

		expect(backup.account).toEqual({
			username: 'victor',
			display_name: null,
		});
		expect(backup.profile).toBeNull();
		expect(backup.review_cards).toEqual([card]);
		expect(backup.review_logs).toEqual([log]);
		expect(backup.lesson_progress).toEqual([lesson]);
	});

	it('se puede serializar a JSON', () => {
		const backup = buildBackup({
			account: { username: 'victor', display_name: null },
			profile: null,
			reviewCards: [card],
			reviewLogs: [log],
			lessonProgress: [lesson],
			now,
		});

		expect(() => JSON.stringify(backup)).not.toThrow();
	});
});

describe('backupFilename', () => {
	it('usa la fecha local con mes y día de dos cifras', () => {
		expect(backupFilename(new Date(2026, 10, 26, 10, 30))).toBe(
			'benkyo-2026-11-26.json',
		);
		expect(backupFilename(new Date(2027, 0, 5, 10, 30))).toBe(
			'benkyo-2027-01-05.json',
		);
	});
});
