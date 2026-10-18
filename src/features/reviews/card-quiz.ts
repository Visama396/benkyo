/**
 * Opciones del repaso.
 *
 * Convierte una tarjeta en una pregunta de cuatro opciones: la respuesta
 * correcta y tres distractores sacados de otros elementos del mismo tipo. Los
 * kana prefieren las respuestas de su misma fila del gojūon, que son las que de
 * verdad se confunden.
 *
 * Es lógica pura: la aleatoriedad se inyecta para poder probarla con un orden
 * fijo. Si no hay suficientes distractores, devuelve `null` y la sesión recurre
 * a mostrar la respuesta y dejar que la persona se califique.
 */
import type { LearningItemType } from '../../domain/learning/learning-items';
import type { AnswerPoolEntry, StudyCard } from './study-session';

/** Tipos con una respuesta corta, que se puede ofrecer entre opciones. */
export const QUIZ_ITEM_TYPES: readonly LearningItemType[] = [
	'kana',
	'vocabulary',
	'kanji',
];

/** Cuántas opciones se ofrecen, contando la correcta. */
export const QUIZ_SIZE = 4;

export interface CardQuiz {
	/** Las opciones, ya barajadas. */
	options: string[];
	/** La opción correcta. */
	correct: string;
}

export interface CardQuizOptions {
	/** Tamaño de la pregunta, incluida la respuesta correcta. */
	size?: number;
	/** Fuente de aleatoriedad; por defecto, `Math.random`. */
	random?: () => number;
}

/** Baraja una lista sin modificarla (Fisher-Yates). */
function shuffle<T>(items: readonly T[], random: () => number): T[] {
	const result = [...items];

	for (let i = result.length - 1; i > 0; i -= 1) {
		const j = Math.floor(random() * (i + 1));
		[result[i], result[j]] = [result[j], result[i]];
	}

	return result;
}

/** ¿Esta tarjeta se puede preguntar con opciones? */
export function canQuizCard(card: StudyCard): boolean {
	return QUIZ_ITEM_TYPES.includes(card.content.itemType);
}

/**
 * Prepara la pregunta de una tarjeta, o `null` si no se puede: no es de un tipo
 * con respuesta corta, no tiene respuesta o no hay tres distractores distintos.
 *
 * Se descartan los distractores que coinciden con la respuesta correcta (en los
 * kana, el mismo romaji del otro silabario) y los repetidos.
 */
export function buildCardQuiz(
	card: StudyCard,
	pool: readonly AnswerPoolEntry[],
	{ size = QUIZ_SIZE, random = Math.random }: CardQuizOptions = {},
): CardQuiz | null {
	const correct = card.content.answer?.trim() ?? '';

	if (correct === '' || !canQuizCard(card)) {
		return null;
	}

	const wanted = Math.max(2, size);
	const seen = new Set([correct]);
	const candidates: AnswerPoolEntry[] = [];

	for (const entry of pool) {
		const answer = entry.answer.trim();

		if (
			entry.itemType !== card.content.itemType ||
			answer === '' ||
			seen.has(answer)
		) {
			continue;
		}

		seen.add(answer);
		candidates.push(entry);
	}

	const sameGroup = card.content.group
		? candidates.filter((entry) => entry.group === card.content.group)
		: [];
	const others = candidates.filter(
		(entry) => !entry.group || entry.group !== card.content.group,
	);

	const distractors = [
		...shuffle(sameGroup, random),
		...shuffle(others, random),
	].slice(0, wanted - 1);

	if (distractors.length < wanted - 1) {
		return null;
	}

	return {
		options: shuffle(
			[correct, ...distractors.map((entry) => entry.answer.trim())],
			random,
		),
		correct,
	};
}
