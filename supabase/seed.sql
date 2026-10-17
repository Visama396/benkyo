-- Fase 2 — Contenido de ejemplo para poder estudiar.
--
-- Un puñado de palabras N5 para que el motor de repetición tenga algo que
-- mostrar mientras no existe el contenido real (Fase 3). Se marcan con
-- `source = 'seed'` para poder distinguirlas y reemplazarlas.
--
-- Es idempotente: se puede volver a ejecutar sin duplicar nada (usa
-- `written_form` como referencia).
--
-- Requisitos previos:
--   - `20261017100000_create_learning_content_tables.sql` aplicada antes.

do $$
declare
	r record;
	v_item_id uuid;
	v_vocab_id uuid;
begin
	for r in
		select *
			from (
				values
					('食べる', 'たべる', 'comer', 'verbo', 5),
					('飲む', 'のむ', 'beber', 'verbo', 5),
					('水', 'みず', 'agua', 'sustantivo', 5),
					('本', 'ほん', 'libro', 'sustantivo', 5),
					('大きい', 'おおきい', 'grande', 'adjetivo', 5),
					('小さい', 'ちいさい', 'pequeño', 'adjetivo', 5),
					('学校', 'がっこう', 'escuela', 'sustantivo', 5),
					('先生', 'せんせい', 'profesor', 'sustantivo', 5),
					('学生', 'がくせい', 'estudiante', 'sustantivo', 5),
					('行く', 'いく', 'ir', 'verbo', 5),
					('見る', 'みる', 'ver', 'verbo', 5),
					('今日', 'きょう', 'hoy', 'sustantivo', 5),
					('友達', 'ともだち', 'amigo', 'sustantivo', 5),
					('高い', 'たかい', 'alto, caro', 'adjetivo', 5)
			) as t(written_form, reading, meaning, part_of_speech, jlpt_level)
	loop
		select id
			into v_vocab_id
			from public.vocabulary
			where written_form = r.written_form;

		if v_vocab_id is null then
			insert into public.learning_items (item_type)
				values ('vocabulary')
				returning id into v_item_id;

			insert into public.vocabulary (
				learning_item_id,
				written_form,
				meaning_summary,
				part_of_speech,
				jlpt_level,
				source
			) values (
				v_item_id,
				r.written_form,
				r.meaning,
				r.part_of_speech,
				r.jlpt_level,
				'seed'
			) returning id into v_vocab_id;

			insert into public.vocabulary_readings (vocabulary_id, reading, is_primary)
				values (v_vocab_id, r.reading, true);
		end if;
	end loop;
end $$;
