/**
 * Ajustes del perfil que necesita la aplicación (de momento, el objetivo
 * diario). La identidad vive en `accounts`; estos datos en `user_profiles`.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import { DEFAULT_DAILY_GOAL } from '../../features/progress/daily-overview';
import { getCurrentAccount } from './auth';
import { getSupabaseBrowserClient } from './client';

/**
 * Objetivo diario del usuario actual. Si todavía no hay perfil, devuelve el
 * valor por defecto en lugar de crear la fila.
 */
export async function getDailyGoal(client?: SupabaseClient): Promise<number> {
	const supabase = client ?? getSupabaseBrowserClient();

	const { data, error } = await supabase
		.from('user_profiles')
		.select('daily_goal')
		.maybeSingle();

	if (error) {
		throw new Error(error.message);
	}

	return (
		(data as { daily_goal: number } | null)?.daily_goal ?? DEFAULT_DAILY_GOAL
	);
}

/** Guarda el objetivo diario, creando la fila del perfil si hace falta. */
export async function setDailyGoal(
	goal: number,
	client?: SupabaseClient,
): Promise<void> {
	const supabase = client ?? getSupabaseBrowserClient();
	const account = await getCurrentAccount(supabase);

	if (!account) {
		throw new Error('Necesitas una cuenta para guardar el objetivo.');
	}

	const { error } = await supabase
		.from('user_profiles')
		.upsert(
			{ account_id: account.id, daily_goal: goal },
			{ onConflict: 'account_id' },
		);

	if (error) {
		throw new Error(error.message);
	}
}
