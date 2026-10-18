/**
 * Sesión de repaso: qué tarjetas toca estudiar y cómo se guarda cada intento.
 *
 * El cálculo del estado lo hace `src/domain/scheduling/fsrs.ts`; aquí se
 * orquesta el caso de uso. El acceso a datos se inyecta mediante `ReviewStore`
 * para poder probar la lógica sin base de datos.
 */
import {
	ALGORITHM_VERSION,
	scheduleCard,
	type CardState,
	type Grade,
} from '../../domain/scheduling/fsrs';
import type { LearningItemType } from '../../domain/learning/learning-items';

/**
 * Lo que se muestra en una tarjeta: el contenido lingüístico asociado.
 *
 * Los campos son genéricos para que sirvan a cualquier tipo de elemento:
 * en una palabra, `prompt` es la escritura y `answer` el significado; en un
 * kana, `prompt` es el carácter y `answer` su lectura en romaji; en una
 * estructura gramatical, `prompt` es el título y `answer` la explicación.
 */
export interface CardContent {
	itemType: LearningItemType;
	/** Lo que se plantea como pregunta. */
	prompt: string | null;
	/** La respuesta que se revela. */
	answer: string | null;
	/** Lectura o patrón, si procede. */
	reading: string | null;
	/**
	 * Grupo del elemento, si lo tiene (la fila del gojūon, en los kana). Sirve
	 * para elegir distractores parecidos en el repaso con opciones.
	 */
	group: string | null;
}

/**
 * Una respuesta del catálogo, para armar las opciones del repaso.
 *
 * Es solo la respuesta (el significado o el romaji) y su grupo; con eso se
 * pueden ofrecer tres alternativas creíbles sin traer el contenido entero.
 */
export interface AnswerPoolEntry {
	itemType: LearningItemType;
	answer: string;
	/** Grupo del elemento, si lo tiene (la fila del gojūon, en los kana). */
	group: string | null;
}

/** Una tarjeta lista para estudiar, con su estado y su contenido. */
export interface StudyCard {
	id: string;
	learningItemId: string;
	state: CardState;
	content: CardContent;
}

/** Revisión ya calculada, lista para guardarse. */
export interface ReviewSubmission {
	cardId: string;
	rating: Grade;
	reviewedAt: Date;
	previousDueAt: Date;
	nextDueAt: Date;
	state: CardState;
	algorithmVersion: string;
	idempotencyKey: string;
}

/** Una línea del historial reciente. */
export interface ReviewHistoryEntry {
	id: string;
	rating: Grade;
	reviewedAt: Date;
	prompt: string;
	nextDueAt: Date | null;
}

/**
 * Puerto de acceso a datos. Lo implementa `src/lib/supabase/review-cards.ts` y
 * lo sustituyen las pruebas por un doble en memoria.
 */
export interface ReviewStore {
	getDueCards(limit: number, now: Date): Promise<StudyCard[]>;
	/** Respuestas de todo el catálogo, para los distractores del repaso. */
	getAnswerPool(): Promise<AnswerPoolEntry[]>;
	createNewCards(limit: number): Promise<number>;
	recordReview(submission: ReviewSubmission): Promise<CardState>;
	suspendCard(cardId: string): Promise<void>;
	getRecentReviews(limit: number): Promise<ReviewHistoryEntry[]>;
	/** Fecha del próximo repaso, o `null` si no queda ninguna tarjeta activa. */
	getNextDueAt(): Promise<Date | null>;
	/** Cuántas tarjetas activas están vencidas en este momento. */
	countDueCards(now: Date): Promise<number>;
	/** Cuántos repasos se han registrado desde una fecha. */
	countReviewsSince(since: Date): Promise<number>;
}

export interface StudyQueueOptions {
	/** Cuántas tarjetas se cargan como máximo. */
	limit: number;
	now: Date;
}

/**
 * Cola de la sesión: las tarjetas vencidas y, si no hay ninguna, las nuevas.
 *
 * Las tarjetas nuevas se crean solo cuando no queda nada vencido, para que
 * primero se repase lo pendiente.
 */
export async function loadStudyQueue(
	store: ReviewStore,
	{ limit, now }: StudyQueueOptions,
): Promise<StudyCard[]> {
	const due = await store.getDueCards(limit, now);

	if (due.length > 0) {
		return due;
	}

	await store.createNewCards(limit);

	return store.getDueCards(limit, now);
}

/** Identificador único del intento, para que un reintento no cuente doble. */
export function newIdempotencyKey(): string {
	if (
		typeof crypto !== 'undefined' &&
		typeof crypto.randomUUID === 'function'
	) {
		return crypto.randomUUID();
	}

	return `review-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export interface PrepareReviewOptions {
	now: Date;
	idempotencyKey: string;
}

/**
 * Calcula la revisión de una tarjeta sin guardarla. Se separa del envío para
 * poder reenviar exactamente lo mismo si falla la red.
 */
export function prepareReview(
	card: StudyCard,
	grade: Grade,
	{ now, idempotencyKey }: PrepareReviewOptions,
): ReviewSubmission {
	const nextState = scheduleCard(card.state, grade, now);

	return {
		cardId: card.id,
		rating: grade,
		reviewedAt: now,
		previousDueAt: card.state.due,
		nextDueAt: nextState.due,
		state: nextState,
		algorithmVersion: ALGORITHM_VERSION,
		idempotencyKey,
	};
}

export type SubmitResult =
	{ ok: true; state: CardState } | { ok: false; error: string };

/**
 * Guarda una revisión. Un mismo envío repetido con la misma clave no avanza la
 * tarjeta dos veces: es lo que permite reintentar sin miedo.
 */
export async function submitReview(
	store: ReviewStore,
	submission: ReviewSubmission,
): Promise<SubmitResult> {
	try {
		const state = await store.recordReview(submission);
		return { ok: true, state };
	} catch (error) {
		return { ok: false, error: describeReviewError(error) };
	}
}

function describeReviewError(error: unknown): string {
	const message = error instanceof Error ? error.message : String(error);

	if (/failed to fetch|networkerror|load failed|timeout/i.test(message)) {
		return 'No se pudo conectar. Comprueba la conexión y vuelve a intentarlo.';
	}

	return 'No se pudo guardar la revisión. Vuelve a intentarlo.';
}
