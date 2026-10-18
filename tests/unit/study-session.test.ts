import { describe, expect, it } from 'vitest';
import { Rating, State } from 'ts-fsrs';

import { newCardState } from '../../src/domain/scheduling/fsrs';
import {
	loadStudyQueue,
	newIdempotencyKey,
	prepareReview,
	submitReview,
	type AnswerPoolEntry,
	type ReviewHistoryEntry,
	type ReviewStore,
	type ReviewSubmission,
	type StudyCard,
} from '../../src/features/reviews/study-session';

const NOW = new Date('2026-10-17T12:00:00.000Z');
const DAY = 24 * 60 * 60 * 1000;

function makeCard(id: string, due: Date = NOW): StudyCard {
	return {
		id,
		learningItemId: `item-${id}`,
		state: { ...newCardState(due), due },
		content: {
			itemType: 'vocabulary',
			prompt: id,
			answer: `significado de ${id}`,
			reading: null,
			group: null,
		},
	};
}

/** Doble en memoria del puerto `ReviewStore`. */
class MemoryReviewStore implements ReviewStore {
	cards: StudyCard[];
	pool: StudyCard[];
	logs: ReviewSubmission[] = [];
	createCalls: number[] = [];
	suspendCalls: string[] = [];

	constructor(cards: StudyCard[] = [], pool: StudyCard[] = []) {
		this.cards = cards;
		this.pool = pool;
	}

	async getDueCards(limit: number, now: Date): Promise<StudyCard[]> {
		return this.cards
			.filter((card) => card.state.due.getTime() <= now.getTime())
			.slice(0, limit);
	}

	async getAnswerPool(): Promise<AnswerPoolEntry[]> {
		return this.pool.map((card) => ({
			itemType: card.content.itemType,
			answer: card.content.answer ?? '',
			group: card.content.group,
		}));
	}

	async createNewCards(limit: number): Promise<number> {
		this.createCalls.push(limit);
		const created = this.pool.splice(0, limit);
		this.cards.push(...created);
		return created.length;
	}

	async recordReview(submission: ReviewSubmission) {
		const existing = this.logs.find(
			(log) => log.idempotencyKey === submission.idempotencyKey,
		);

		if (existing) {
			return existing.state;
		}

		this.logs.push(submission);
		return submission.state;
	}

	async suspendCard(cardId: string): Promise<void> {
		this.suspendCalls.push(cardId);
	}

	async getRecentReviews(): Promise<ReviewHistoryEntry[]> {
		return [];
	}

	async getNextDueAt(): Promise<Date | null> {
		const next = this.cards
			.map((card) => card.state.due.getTime())
			.sort((a, b) => a - b)[0];

		return next === undefined ? null : new Date(next);
	}

	async countDueCards(now: Date): Promise<number> {
		return this.cards.filter(
			(card) => card.state.due.getTime() <= now.getTime(),
		).length;
	}

	async countReviewsSince(since: Date): Promise<number> {
		return this.logs.filter(
			(log) => log.reviewedAt.getTime() >= since.getTime(),
		).length;
	}
}

/** Doble que falla al guardar, para probar la gestión de errores. */
class FailingReviewStore extends MemoryReviewStore {
	constructor(private readonly error: Error) {
		super();
	}

	override async recordReview(): Promise<never> {
		throw this.error;
	}
}

describe('loadStudyQueue', () => {
	it('devuelve las tarjetas vencidas sin crear ninguna nueva', async () => {
		const store = new MemoryReviewStore([
			makeCard('a'),
			makeCard('b'),
			makeCard('futura', new Date(NOW.getTime() + DAY)),
		]);

		const queue = await loadStudyQueue(store, { limit: 10, now: NOW });

		expect(queue.map((card) => card.id)).toEqual(['a', 'b']);
		expect(store.createCalls).toHaveLength(0);
	});

	it('crea tarjetas nuevas cuando no hay ninguna vencida', async () => {
		const store = new MemoryReviewStore(
			[],
			[makeCard('nueva-1'), makeCard('nueva-2')],
		);

		const queue = await loadStudyQueue(store, { limit: 5, now: NOW });

		expect(store.createCalls).toEqual([5]);
		expect(queue.map((card) => card.id)).toEqual(['nueva-1', 'nueva-2']);
	});

	it('respeta el límite de la sesión', async () => {
		const store = new MemoryReviewStore([
			makeCard('a'),
			makeCard('b'),
			makeCard('c'),
		]);

		const queue = await loadStudyQueue(store, { limit: 2, now: NOW });

		expect(queue).toHaveLength(2);
	});

	it('devuelve una cola vacía cuando no hay vencidas ni nuevas', async () => {
		const store = new MemoryReviewStore();

		const queue = await loadStudyQueue(store, { limit: 5, now: NOW });

		expect(queue).toEqual([]);
		expect(store.createCalls).toEqual([5]);
	});
});

describe('prepareReview', () => {
	it('calcula el estado siguiente y rellena el envío', () => {
		const card = makeCard('a');
		const submission = prepareReview(card, Rating.Good, {
			now: NOW,
			idempotencyKey: 'clave-1',
		});

		expect(submission.cardId).toBe('a');
		expect(submission.rating).toBe(Rating.Good);
		expect(submission.reviewedAt.getTime()).toBe(NOW.getTime());
		expect(submission.previousDueAt.getTime()).toBe(card.state.due.getTime());
		expect(submission.nextDueAt.getTime()).toBe(submission.state.due.getTime());
		expect(submission.state.reps).toBe(1);
		expect(submission.idempotencyKey).toBe('clave-1');
		expect(submission.algorithmVersion).toContain('ts-fsrs');
	});

	it('no modifica la tarjeta original', () => {
		const card = makeCard('a');
		const before = structuredClone(card.state);

		prepareReview(card, Rating.Easy, { now: NOW, idempotencyKey: 'x' });

		expect(card.state).toEqual(before);
	});
});

describe('submitReview', () => {
	it('guarda la revisión y devuelve el estado', async () => {
		const store = new MemoryReviewStore();
		const submission = prepareReview(makeCard('a'), Rating.Good, {
			now: NOW,
			idempotencyKey: 'clave-1',
		});

		const result = await submitReview(store, submission);

		expect(result.ok).toBe(true);
		expect(store.logs).toHaveLength(1);
	});

	it('un reenvío con la misma clave no cuenta dos veces', async () => {
		const store = new MemoryReviewStore();
		const submission = prepareReview(makeCard('a'), Rating.Good, {
			now: NOW,
			idempotencyKey: 'clave-1',
		});

		await submitReview(store, submission);
		await submitReview(store, submission);

		expect(store.logs).toHaveLength(1);
	});

	it('explica un fallo de red', async () => {
		const store = new FailingReviewStore(new Error('Failed to fetch'));

		const result = await submitReview(
			store,
			prepareReview(makeCard('a'), Rating.Good, {
				now: NOW,
				idempotencyKey: 'clave-1',
			}),
		);

		expect(result).toEqual({
			ok: false,
			error:
				'No se pudo conectar. Comprueba la conexión y vuelve a intentarlo.',
		});
	});

	it('da un mensaje genérico ante cualquier otro fallo', async () => {
		const store = new FailingReviewStore(new Error('permission denied'));

		const result = await submitReview(
			store,
			prepareReview(makeCard('a'), Rating.Good, {
				now: NOW,
				idempotencyKey: 'clave-1',
			}),
		);

		expect(result).toEqual({
			ok: false,
			error: 'No se pudo guardar la revisión. Vuelve a intentarlo.',
		});
	});
});

describe('newIdempotencyKey', () => {
	it('genera claves distintas', () => {
		const keys = new Set(Array.from({ length: 50 }, () => newIdempotencyKey()));

		expect(keys.size).toBe(50);
	});
});

describe('estado de la tarjeta', () => {
	it('mantiene el ciclo nuevo → aprendizaje → repaso', () => {
		const card = makeCard('a');
		const first = prepareReview(card, Rating.Good, {
			now: NOW,
			idempotencyKey: '1',
		}).state;

		expect(first.state).toBe(State.Learning);

		const second = prepareReview({ ...card, state: first }, Rating.Good, {
			now: first.due,
			idempotencyKey: '2',
		}).state;

		expect(second.state).toBe(State.Review);
	});
});
