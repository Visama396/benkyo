import { describe, expect, it } from 'vitest';

import { requireEnv } from '../../src/lib/supabase/env';

describe('requireEnv', () => {
	it('devuelve el valor cuando está definido', () => {
		expect(requireEnv('http://localhost:54321', 'PUBLIC_SUPABASE_URL')).toBe(
			'http://localhost:54321',
		);
	});

	it('rechaza valores vacíos, ausentes o en blanco', () => {
		for (const value of ['', '   ', undefined, null]) {
			expect(() => requireEnv(value, 'PUBLIC_SUPABASE_URL')).toThrow(
				/PUBLIC_SUPABASE_URL/,
			);
		}
	});

	it('rechaza valores que no son cadenas', () => {
		expect(() => requireEnv(42, 'PUBLIC_SUPABASE_ANON_KEY')).toThrow(
			/PUBLIC_SUPABASE_ANON_KEY/,
		);
	});
});
