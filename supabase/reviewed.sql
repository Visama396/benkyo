-- ===========================================================================
-- Contenido revisado
-- ===========================================================================
--
-- El contenido nace en `draft` y pasa a `reviewed` cuando se revisa a mano
-- (ADR-029). El seed no lo marca solo, a propósito: una fila nueva no debería
-- darse por buena sin que nadie la haya mirado.
--
-- Este archivo marca como revisado todo lo que siga en `draft`: el contenido
-- inicial y las ampliaciones posteriores (lectura graduada incluida), una vez
-- revisadas en la pantalla `/review`.
--
-- Se ejecuta **después** de `seed.sql`. Es idempotente: solo toca lo que siga
-- en `draft`, así que volver a ejecutarlo no cambia nada.

update public.vocabulary
	set review_status = 'reviewed'
	where review_status = 'draft';

update public.kana
	set review_status = 'reviewed'
	where review_status = 'draft';

update public.kanji
	set review_status = 'reviewed'
	where review_status = 'draft';

update public.grammar_points
	set review_status = 'reviewed'
	where review_status = 'draft';

update public.example_sentences
	set review_status = 'reviewed'
	where review_status = 'draft';

update public.reading_texts
	set review_status = 'reviewed'
	where review_status = 'draft';
