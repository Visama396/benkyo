-- Fase 3 — Contenido inicial del curso.
--
-- Un conjunto pequeño y coherente, escrito para revisarlo: kana completa
-- (hiragana y katakana), kanji básicos, vocabulario N5, unos pocos puntos de
-- gramática y un curso con sus lecciones. Todo nace en estado `draft`
-- (`review_status`); pasa a `reviewed` cuando se revisa (§8: el contenido es
-- parte del producto y no lo valida solo la IA).
--
-- Es idempotente: se puede volver a ejecutar sin duplicar nada. Cada sección
-- comprueba lo que ya existe antes de insertarlo.
--
-- Requisitos previos:
--   - `20261017100000_create_learning_content_tables.sql`
--   - `20261017102000_create_kana_and_kanji_tables.sql`
--   - `20261017103000_create_grammar_and_example_tables.sql`
--   - `20261017104000_create_course_tables.sql`
--   - `20261018100000_create_exercise_tables.sql`

-- ===========================================================================
-- 1. Kana (hiragana y katakana)
-- ===========================================================================
--
-- Se recorre el gojūon una vez y se crean las dos escrituras a la vez:
-- cada fila de `values` trae el carácter en hiragana y en katakana.

do $$
declare
	r record;
	v_item_id uuid;
begin
	for r in
		select *
			from (
				values
					('a', 'あ', 'ア', 'a', 1),
					('i', 'い', 'イ', 'a', 2),
					('u', 'う', 'ウ', 'a', 3),
					('e', 'え', 'エ', 'a', 4),
					('o', 'お', 'オ', 'a', 5),
					('ka', 'か', 'カ', 'ka', 6),
					('ki', 'き', 'キ', 'ka', 7),
					('ku', 'く', 'ク', 'ka', 8),
					('ke', 'け', 'ケ', 'ka', 9),
					('ko', 'こ', 'コ', 'ka', 10),
					('sa', 'さ', 'サ', 'sa', 11),
					('shi', 'し', 'シ', 'sa', 12),
					('su', 'す', 'ス', 'sa', 13),
					('se', 'せ', 'セ', 'sa', 14),
					('so', 'そ', 'ソ', 'sa', 15),
					('ta', 'た', 'タ', 'ta', 16),
					('chi', 'ち', 'チ', 'ta', 17),
					('tsu', 'つ', 'ツ', 'ta', 18),
					('te', 'て', 'テ', 'ta', 19),
					('to', 'と', 'ト', 'ta', 20),
					('na', 'な', 'ナ', 'na', 21),
					('ni', 'に', 'ニ', 'na', 22),
					('nu', 'ぬ', 'ヌ', 'na', 23),
					('ne', 'ね', 'ネ', 'na', 24),
					('no', 'の', 'ノ', 'na', 25),
					('ha', 'は', 'ハ', 'ha', 26),
					('hi', 'ひ', 'ヒ', 'ha', 27),
					('fu', 'ふ', 'フ', 'ha', 28),
					('he', 'へ', 'ヘ', 'ha', 29),
					('ho', 'ほ', 'ホ', 'ha', 30),
					('ma', 'ま', 'マ', 'ma', 31),
					('mi', 'み', 'ミ', 'ma', 32),
					('mu', 'む', 'ム', 'ma', 33),
					('me', 'め', 'メ', 'ma', 34),
					('mo', 'も', 'モ', 'ma', 35),
					('ya', 'や', 'ヤ', 'ya', 36),
					('yu', 'ゆ', 'ユ', 'ya', 37),
					('yo', 'よ', 'ヨ', 'ya', 38),
					('ra', 'ら', 'ラ', 'ra', 39),
					('ri', 'り', 'リ', 'ra', 40),
					('ru', 'る', 'ル', 'ra', 41),
					('re', 'れ', 'レ', 'ra', 42),
					('ro', 'ろ', 'ロ', 'ra', 43),
					('wa', 'わ', 'ワ', 'wa', 44),
					('wo', 'を', 'ヲ', 'wa', 45),
					('n', 'ん', 'ン', 'n', 46)
			) as t(romaji, hiragana, katakana, row_group, sort_order)
	loop
		if not exists (
			select 1
				from public.kana
				where script = 'hiragana'
					and character = r.hiragana
		) then
			insert into public.learning_items (item_type)
				values ('kana')
				returning id into v_item_id;

			insert into public.kana (
				learning_item_id,
				character,
				romaji,
				script,
				row_group,
				sort_order
			) values (
				v_item_id,
				r.hiragana,
				r.romaji,
				'hiragana',
				r.row_group,
				r.sort_order
			);
		end if;

		if not exists (
			select 1
				from public.kana
				where script = 'katakana'
					and character = r.katakana
		) then
			insert into public.learning_items (item_type)
				values ('kana')
				returning id into v_item_id;

			insert into public.kana (
				learning_item_id,
				character,
				romaji,
				script,
				row_group,
				sort_order
			) values (
				v_item_id,
				r.katakana,
				r.romaji,
				'katakana',
				r.row_group,
				r.sort_order
			);
		end if;
	end loop;
end $$;

-- ===========================================================================
-- 2. Kanji y sus lecturas
-- ===========================================================================
--
-- Una lectura principal on'yomi y otra kun'yomi por kanji, cuando existen.

do $$
declare
	r record;
	v_item_id uuid;
	v_kanji_id uuid;
begin
	for r in
		select *
			from (
				values
					('日', 'día, sol', 4, 5, 'ニチ', 'ひ'),
					('本', 'libro, origen', 5, 5, 'ホン', 'もと'),
					('人', 'persona', 2, 5, 'ジン', 'ひと'),
					('大', 'grande', 3, 5, 'ダイ', 'おお'),
					('小', 'pequeño', 3, 5, 'ショウ', 'ちい'),
					('高', 'alto, caro', 10, 5, 'コウ', 'たか'),
					('安', 'barato, tranquilo', 6, 5, 'アン', 'やす'),
					('新', 'nuevo', 13, 5, 'シン', 'あたら'),
					('古', 'viejo', 5, 5, 'コ', 'ふる'),
					('水', 'agua', 4, 5, 'スイ', 'みず'),
					('食', 'comer, comida', 9, 5, 'ショク', 'たべる'),
					('飲', 'beber', 12, 5, 'イン', 'のむ'),
					('見', 'ver', 7, 5, 'ケン', 'みる'),
					('行', 'ir', 6, 5, 'コウ', 'いく'),
					('買', 'comprar', 12, 5, 'バイ', 'かう'),
					('読', 'leer', 14, 5, 'ドク', 'よむ'),
					('書', 'escribir', 10, 5, 'ショ', 'かく'),
					('聞', 'escuchar, preguntar', 14, 5, 'ブン', 'きく'),
					('話', 'hablar, conversación', 13, 5, 'ワ', 'はなす'),
					('学', 'estudiar, aprendizaje', 8, 5, 'ガク', 'まなぶ'),
					('生', 'vida, nacer', 5, 5, 'セイ', 'いきる'),
					('先', 'antes, delante', 6, 5, 'セン', 'さき'),
					('校', 'escuela', 10, 5, 'コウ', null),
					('時', 'tiempo, hora', 10, 5, 'ジ', 'とき'),
					('間', 'intervalo, entre', 12, 5, 'カン', 'あいだ'),
					('名', 'nombre', 6, 5, 'メイ', 'な'),
					('前', 'delante, antes', 9, 5, 'ゼン', 'まえ'),
					('車', 'coche', 7, 5, 'シャ', 'くるま'),
					('電', 'electricidad', 17, 5, 'デン', null),
					('駅', 'estación', 14, 5, 'エキ', null)
			) as t(character, meaning, stroke_count, jlpt_level, on_yomi, kun_yomi)
	loop
		select id
			into v_kanji_id
			from public.kanji
			where character = r.character;

		if v_kanji_id is null then
			insert into public.learning_items (item_type)
				values ('kanji')
				returning id into v_item_id;

			insert into public.kanji (
				learning_item_id,
				character,
				meaning_summary,
				jlpt_level,
				stroke_count
			) values (
				v_item_id,
				r.character,
				r.meaning,
				r.jlpt_level,
				r.stroke_count
			) returning id into v_kanji_id;
		end if;

		if r.on_yomi is not null then
			insert into public.kanji_readings (kanji_id, reading, reading_type, is_primary)
				values (v_kanji_id, r.on_yomi, 'on', true)
			on conflict (kanji_id, reading) do nothing;
		end if;

		if r.kun_yomi is not null then
			insert into public.kanji_readings (kanji_id, reading, reading_type, is_primary)
				values (v_kanji_id, r.kun_yomi, 'kun', true)
			on conflict (kanji_id, reading) do nothing;
		end if;
	end loop;
end $$;

-- ===========================================================================
-- 3. Vocabulario y su relación con los kanji
-- ===========================================================================
--
-- La última columna son los kanji que aparecen en la palabra. Se enlazan solo
-- los que existen en `kanji`: el resto se aprende por lectura, sin relación.

do $$
declare
	r record;
	i integer;
	v_item_id uuid;
	v_vocab_id uuid;
	v_kanji_id uuid;
begin
	for r in
		select *
			from (
				values
					('食べる', 'たべる', 'comer', 'verbo', 5, '食'),
					('飲む', 'のむ', 'beber', 'verbo', 5, '飲'),
					('水', 'みず', 'agua', 'sustantivo', 5, '水'),
					('本', 'ほん', 'libro', 'sustantivo', 5, '本'),
					('大きい', 'おおきい', 'grande', 'adjetivo', 5, '大'),
					('小さい', 'ちいさい', 'pequeño', 'adjetivo', 5, '小'),
					('学校', 'がっこう', 'escuela', 'sustantivo', 5, '学校'),
					('先生', 'せんせい', 'profesor', 'sustantivo', 5, '先生'),
					('学生', 'がくせい', 'estudiante', 'sustantivo', 5, '学生'),
					('行く', 'いく', 'ir', 'verbo', 5, '行'),
					('見る', 'みる', 'ver', 'verbo', 5, '見'),
					('今日', 'きょう', 'hoy', 'sustantivo', 5, '今日'),
					('友達', 'ともだち', 'amigo', 'sustantivo', 5, '友達'),
					('高い', 'たかい', 'alto, caro', 'adjetivo', 5, '高'),
					('日本', 'にほん', 'Japón', 'sustantivo', 5, '日本'),
					('日本語', 'にほんご', 'japonés (idioma)', 'sustantivo', 5, '日本語'),
					('人', 'ひと', 'persona', 'sustantivo', 5, '人'),
					('私', 'わたし', 'yo', 'pronombre', 5, '私'),
					('時間', 'じかん', 'tiempo, hora', 'sustantivo', 5, '時間'),
					('名前', 'なまえ', 'nombre', 'sustantivo', 5, '名前'),
					('何', 'なに', 'qué', 'pronombre', 5, '何'),
					('朝', 'あさ', 'mañana (parte del día)', 'sustantivo', 5, '朝'),
					('夜', 'よる', 'noche', 'sustantivo', 5, '夜'),
					('食べ物', 'たべもの', 'comida', 'sustantivo', 5, '食物'),
					('飲み物', 'のみもの', 'bebida', 'sustantivo', 5, '飲物'),
					('車', 'くるま', 'coche', 'sustantivo', 5, '車'),
					('電車', 'でんしゃ', 'tren', 'sustantivo', 5, '電車'),
					('駅', 'えき', 'estación', 'sustantivo', 5, '駅'),
					('家', 'いえ', 'casa', 'sustantivo', 5, '家'),
					('会社', 'かいしゃ', 'empresa', 'sustantivo', 5, '会社'),
					('仕事', 'しごと', 'trabajo', 'sustantivo', 5, '仕事'),
					('買う', 'かう', 'comprar', 'verbo', 5, '買'),
					('読む', 'よむ', 'leer', 'verbo', 5, '読'),
					('書く', 'かく', 'escribir', 'verbo', 5, '書'),
					('聞く', 'きく', 'escuchar, preguntar', 'verbo', 5, '聞'),
					('話す', 'はなす', 'hablar', 'verbo', 5, '話'),
					('新しい', 'あたらしい', 'nuevo', 'adjetivo', 5, '新'),
					('古い', 'ふるい', 'viejo', 'adjetivo', 5, '古'),
					('安い', 'やすい', 'barato', 'adjetivo', 5, '安'),
					('多い', 'おおい', 'muchos', 'adjetivo', 5, '多'),
					('少ない', 'すくない', 'pocos', 'adjetivo', 5, '少'),
					('長い', 'ながい', 'largo', 'adjetivo', 5, '長'),
					('短い', 'みじかい', 'corto', 'adjetivo', 5, '短'),
					('白い', 'しろい', 'blanco', 'adjetivo', 5, '白'),
					('黒い', 'くろい', 'negro', 'adjetivo', 5, '黒'),
					('赤い', 'あかい', 'rojo', 'adjetivo', 5, '赤'),
					('青い', 'あおい', 'azul', 'adjetivo', 5, '青'),
					('月曜日', 'げつようび', 'lunes', 'sustantivo', 5, '月曜日'),
					('日曜日', 'にちようび', 'domingo', 'sustantivo', 5, '日曜日'),
					('お金', 'おかね', 'dinero', 'sustantivo', 5, '金'),
					('天気', 'てんき', 'tiempo (clima)', 'sustantivo', 5, '天気'),
					('山', 'やま', 'montaña', 'sustantivo', 5, '山'),
					('川', 'かわ', 'río', 'sustantivo', 5, '川')
			) as t(written_form, reading, meaning, part_of_speech, jlpt_level, kanji_chars)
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

		-- Relaciona la palabra con cada kanji suyo que ya exista.
		for i in 1..char_length(r.kanji_chars) loop
			select id
				into v_kanji_id
				from public.kanji
				where character = substr(r.kanji_chars, i, 1);

			if v_kanji_id is not null then
				insert into public.vocabulary_kanji (vocabulary_id, kanji_id)
					values (v_vocab_id, v_kanji_id)
				on conflict do nothing;
			end if;
		end loop;
	end loop;
end $$;

-- ===========================================================================
-- 4. Gramática y frases de ejemplo
-- ===========================================================================

do $$
declare
	r record;
	v_item_id uuid;
	v_grammar_id uuid;
begin
	for r in
		select *
			from (
				values
					(
						'です: afirmar con cortesía',
						'です equivale a «ser» o «estar» y cierra una frase afirmativa en registro cortés. No cambia según el sujeto: basta con poner です detrás del nombre o del adjetivo.',
						'N + です',
						5
					),
					(
						'は: marcar el tema',
						'La partícula は (se lee «wa») señala de qué se habla, el tema de la frase. Lo que va después comenta ese tema.',
						'Tema + は + ...',
						5
					),
					(
						'を: marcar el objeto directo',
						'La partícula を (se lee «o») marca lo que recibe directamente la acción del verbo.',
						'Objeto + を + verbo',
						5
					),
					(
						'ます: presente cortés de los verbos',
						'La forma en ます es el presente (y futuro) cortés de los verbos. Es la forma segura para empezar a hablar.',
						'Verbo + ます',
						5
					),
					(
						'か: preguntar',
						'Al final de una frase, か la convierte en pregunta. No hace falta cambiar el orden de las palabras.',
						'Oración + か',
						5
					),
					(
						'の: posesión y pertenencia',
						'の une dos nombres: el primero determina o posee al segundo, como «de» en español.',
						'N1 + の + N2',
						5
					)
			) as t(title, explanation, pattern, jlpt_level)
	loop
		select id
			into v_grammar_id
			from public.grammar_points
			where title = r.title;

		if v_grammar_id is null then
			insert into public.learning_items (item_type)
				values ('grammar')
				returning id into v_item_id;

			insert into public.grammar_points (
				learning_item_id,
				title,
				explanation,
				pattern,
				jlpt_level
			) values (
				v_item_id,
				r.title,
				r.explanation,
				r.pattern,
				r.jlpt_level
			) returning id into v_grammar_id;
		end if;
	end loop;

	-- Frases de ejemplo.
	for r in
		select *
			from (
				values
					('私は学生です。', 'わたしはがくせいです。', 'Yo soy estudiante.'),
					('これは本です。', 'これはほんです。', 'Esto es un libro.'),
					('水を飲みます。', 'みずをのみます。', 'Bebo agua.'),
					('本を読みます。', 'ほんをよみます。', 'Leo un libro.'),
					('あなたは学生ですか。', 'あなたはがくせいですか。', '¿Eres estudiante?'),
					('これは私の本です。', 'これはわたしのほんです。', 'Este es mi libro.'),
					('友達の車です。', 'ともだちのくるまです。', 'Es el coche de un amigo.')
			) as t(japanese_text, reading_text, spanish_translation)
	loop
		insert into public.example_sentences (
			japanese_text,
			spanish_translation,
			reading_text,
			source
		) values (
			r.japanese_text,
			r.spanish_translation,
			r.reading_text,
			'seed'
		)
		on conflict (japanese_text) do nothing;
	end loop;

	-- Relaciona cada frase con los puntos gramaticales que ilustra.
	for r in
		select *
			from (
				values
					('です: afirmar con cortesía', '私は学生です。'),
					('です: afirmar con cortesía', 'これは本です。'),
					('は: marcar el tema', '私は学生です。'),
					('を: marcar el objeto directo', '水を飲みます。'),
					('を: marcar el objeto directo', '本を読みます。'),
					('ます: presente cortés de los verbos', '水を飲みます。'),
					('ます: presente cortés de los verbos', '本を読みます。'),
					('か: preguntar', 'あなたは学生ですか。'),
					('の: posesión y pertenencia', 'これは私の本です。'),
					('の: posesión y pertenencia', '友達の車です。')
			) as t(grammar_title, japanese_text)
	loop
		insert into public.grammar_examples (grammar_point_id, example_sentence_id)
		select gp.id, es.id
			from public.grammar_points gp
				join public.example_sentences es
					on es.japanese_text = r.japanese_text
			where gp.title = r.grammar_title
		on conflict do nothing;
	end loop;

	-- Relaciona cada frase con las palabras que usa, para mostrarlas como ejemplo.
	for r in
		select *
			from (
				values
					('水', '水を飲みます。'),
					('本', 'これは本です。'),
					('本', '本を読みます。'),
					('本', 'これは私の本です。'),
					('学生', '私は学生です。'),
					('学生', 'あなたは学生ですか。'),
					('私', 'これは私の本です。'),
					('友達', '友達の車です。'),
					('車', '友達の車です。')
			) as t(written_form, japanese_text)
	loop
		insert into public.vocabulary_examples (vocabulary_id, example_sentence_id)
		select v.id, es.id
			from public.vocabulary v
				join public.example_sentences es
					on es.japanese_text = r.japanese_text
			where v.written_form = r.written_form
		on conflict do nothing;
	end loop;
end $$;

-- ===========================================================================
-- 5. Curso, lecciones y elementos de cada lección
-- ===========================================================================

do $$
declare
	r record;
	v_course_id uuid;
	v_item_id uuid;
begin
	insert into public.courses (slug, title, description, level, sort_order, published)
	values (
		'japones-desde-cero',
		'Japonés desde cero',
		'Kana, primeras palabras, kanji básicos y las primeras frases.',
		'N5',
		1,
		true
	)
	on conflict (slug) do update
		set title = excluded.title,
			description = excluded.description,
			level = excluded.level,
			sort_order = excluded.sort_order,
			published = excluded.published
	returning id into v_course_id;

	-- Las lecciones de kana se fusionaron en una por silabario: el gojūon se
	-- estudia entero de una vez, en cuadrícula, con quince preguntas por lección.
	-- Se retiran las antiguas para no dejar contenido duplicado; sus elementos,
	-- ejercicios y progreso se van con ellas (borrado en cascada). Las tarjetas
	-- ya creadas se conservan, porque apuntan al elemento, no a la lección.
	delete from public.lessons
		where course_id = v_course_id
			and slug in (
				'hiragana-1',
				'hiragana-2',
				'hiragana-3',
				'katakana-1',
				'katakana-2',
				'katakana-3'
			);

	-- Lecciones.
	for r in
		select *
			from (
				values
					('hiragana', 'Hiragana: el silabario completo', 1),
					('katakana', 'Katakana: el silabario completo', 2),
					('primeras-palabras', 'Primeras palabras', 3),
					('comer-y-beber', 'Comer y beber', 4),
					('la-escuela', 'La escuela', 5),
					('la-frase-japonesa', 'La frase japonesa', 6)
			) as t(slug, title, sort_order)
	loop
		insert into public.lessons (course_id, slug, title, sort_order, published)
		values (v_course_id, r.slug, r.title, r.sort_order, true)
		on conflict (course_id, slug) do update
			set title = excluded.title,
				sort_order = excluded.sort_order,
				published = excluded.published;
	end loop;

	-- Elementos de las lecciones de kana: el silabario entero, en orden.
	for r in
		select *
			from (
				values
					('hiragana', 'hiragana'),
					('katakana', 'katakana')
			) as t(lesson_slug, script)
	loop
		insert into public.lesson_items (lesson_id, learning_item_id, presentation_type, sort_order)
		select l.id, k.learning_item_id, 'vocabulary', k.sort_order
			from public.lessons l
				join public.kana k
					on k.script = r.script
			where l.course_id = v_course_id
				and l.slug = r.lesson_slug
		on conflict (lesson_id, learning_item_id) do update
			set presentation_type = excluded.presentation_type,
				sort_order = excluded.sort_order;
	end loop;

	-- Elementos de las lecciones de vocabulario, kanji y gramática.
	for r in
		select *
			from (
				values
					('primeras-palabras', 'vocabulary', '水', 1),
					('primeras-palabras', 'vocabulary', '本', 2),
					('primeras-palabras', 'vocabulary', '人', 3),
					('primeras-palabras', 'vocabulary', '私', 4),
					('primeras-palabras', 'vocabulary', '大きい', 5),
					('primeras-palabras', 'vocabulary', '小さい', 6),
					('primeras-palabras', 'vocabulary', '高い', 7),
					('primeras-palabras', 'vocabulary', '山', 8),
					('primeras-palabras', 'vocabulary', '川', 9),
					('comer-y-beber', 'vocabulary', '食べる', 1),
					('comer-y-beber', 'vocabulary', '飲む', 2),
					('comer-y-beber', 'vocabulary', '食べ物', 3),
					('comer-y-beber', 'vocabulary', '飲み物', 4),
					('comer-y-beber', 'vocabulary', '水', 5),
					('comer-y-beber', 'kanji', '食', 6),
					('comer-y-beber', 'kanji', '飲', 7),
					('la-escuela', 'vocabulary', '学校', 1),
					('la-escuela', 'vocabulary', '先生', 2),
					('la-escuela', 'vocabulary', '学生', 3),
					('la-escuela', 'vocabulary', '日本語', 4),
					('la-escuela', 'vocabulary', '本', 5),
					('la-escuela', 'kanji', '学', 6),
					('la-escuela', 'kanji', '生', 7),
					('la-escuela', 'kanji', '先', 8),
					('la-escuela', 'kanji', '校', 9),
					('la-frase-japonesa', 'grammar', 'です: afirmar con cortesía', 1),
					('la-frase-japonesa', 'grammar', 'は: marcar el tema', 2),
					('la-frase-japonesa', 'grammar', 'を: marcar el objeto directo', 3),
					('la-frase-japonesa', 'grammar', 'ます: presente cortés de los verbos', 4),
					('la-frase-japonesa', 'grammar', 'か: preguntar', 5),
					('la-frase-japonesa', 'grammar', 'の: posesión y pertenencia', 6),
					('la-frase-japonesa', 'vocabulary', '学生', 7),
					('la-frase-japonesa', 'vocabulary', '本', 8),
					('la-frase-japonesa', 'vocabulary', '水', 9),
					('la-frase-japonesa', 'vocabulary', '私', 10)
			) as t(lesson_slug, kind, item_key, sort_order)
	loop
		v_item_id := null;

		if r.kind = 'vocabulary' then
			select learning_item_id
				into v_item_id
				from public.vocabulary
				where written_form = r.item_key;
		elsif r.kind = 'kanji' then
			select learning_item_id
				into v_item_id
				from public.kanji
				where character = r.item_key;
		elsif r.kind = 'grammar' then
			select learning_item_id
				into v_item_id
				from public.grammar_points
				where title = r.item_key;
		end if;

		if v_item_id is not null then
			insert into public.lesson_items (lesson_id, learning_item_id, presentation_type, sort_order)
			select l.id,
				v_item_id,
				case when r.kind = 'grammar' then 'explanation' else 'vocabulary' end,
				r.sort_order
				from public.lessons l
				where l.course_id = v_course_id
					and l.slug = r.lesson_slug
			on conflict (lesson_id, learning_item_id) do update
				set presentation_type = excluded.presentation_type,
					sort_order = excluded.sort_order;
		end if;
	end loop;
end $$;

-- ===========================================================================
-- 6. Ejercicios
-- ===========================================================================

-- Preguntas cortas para practicar lo que enseña cada lección. Las de opción
-- múltiple traen sus opciones; las de escritura, la lista de respuestas
-- aceptadas en `answer_config`. El `item_kind`/`item_key` enlaza el ejercicio
-- con el elemento de aprendizaje que practica, cuando lo hay.
do $$
declare
	r record;
	v_course_id uuid;
	v_lesson_id uuid;
	v_item_id uuid;
	v_exercise_id uuid;
	r_script record;
	i integer;
	j integer;
	v_script text;
	v_target_char text;
	v_target_romaji text;
	v_target_row text;
	v_distractor_chars text[];
	v_distractor_romajis text[];
	v_options text[];
	v_correct text;
	v_prompt text;
	v_option text;
	v_correct_position integer;
	v_option_index integer;
begin
	select id
		into v_course_id
		from public.courses
		where slug = 'japones-desde-cero';

	-- Enunciados de los ejercicios que no son de kana (esos se generan después).
	for r in
		select *
			from (
				values
					('primeras-palabras', 1, 'multiple_choice', '¿Qué significa 水?', 'vocabulary', '水', null, null::jsonb),
					('primeras-palabras', 2, 'text_input', 'Escribe en español el significado de 本.', 'vocabulary', '本', null, '{"accept": ["libro", "el libro"]}'::jsonb),
					('primeras-palabras', 3, 'text_input', 'Escribe en español el significado de 人.', 'vocabulary', '人', null, '{"accept": ["persona"]}'::jsonb),
					('comer-y-beber', 1, 'multiple_choice', '¿Qué significa 食べる?', 'vocabulary', '食べる', null, null::jsonb),
					('comer-y-beber', 2, 'text_input', 'Escribe en español el significado de 飲む.', 'vocabulary', '飲む', null, '{"accept": ["beber", "tomar"]}'::jsonb),
					('la-escuela', 1, 'multiple_choice', '¿Qué significa 学校?', 'vocabulary', '学校', null, null::jsonb),
					('la-frase-japonesa', 1, 'multiple_choice', '¿Qué partícula marca el objeto directo?', 'grammar', 'を: marcar el objeto directo', null, null::jsonb)
			) as t(lesson_slug, sort_order, exercise_type, prompt, item_kind, item_key, item_script, answer_config)
	loop
		select id
			into v_lesson_id
			from public.lessons
			where course_id = v_course_id
				and slug = r.lesson_slug;

		v_item_id := null;

		if r.item_kind = 'vocabulary' then
			select learning_item_id
				into v_item_id
				from public.vocabulary
				where written_form = r.item_key;
		elsif r.item_kind = 'kanji' then
			select learning_item_id
				into v_item_id
				from public.kanji
				where character = r.item_key;
		elsif r.item_kind = 'grammar' then
			select learning_item_id
				into v_item_id
				from public.grammar_points
				where title = r.item_key;
		elsif r.item_kind = 'kana' then
			select learning_item_id
				into v_item_id
				from public.kana
				where character = r.item_key
					and script = r.item_script;
		end if;

		insert into public.exercises (
			lesson_id,
			sort_order,
			exercise_type,
			prompt,
			learning_item_id,
			answer_config
		)
		values (
			v_lesson_id,
			r.sort_order,
			r.exercise_type,
			r.prompt,
			v_item_id,
			r.answer_config
		)
		on conflict (lesson_id, sort_order) do update
			set exercise_type = excluded.exercise_type,
				prompt = excluded.prompt,
				learning_item_id = excluded.learning_item_id,
				answer_config = excluded.answer_config;
	end loop;

	-- Opciones de los ejercicios de opción múltiple que no son de kana.
	for r in
		select *
			from (
				values
					('primeras-palabras', 1, 1, 'agua', true),
					('primeras-palabras', 1, 2, 'fuego', false),
					('primeras-palabras', 1, 3, 'libro', false),
					('primeras-palabras', 1, 4, 'persona', false),
					('comer-y-beber', 1, 1, 'comer', true),
					('comer-y-beber', 1, 2, 'beber', false),
					('comer-y-beber', 1, 3, 'leer', false),
					('comer-y-beber', 1, 4, 'escribir', false),
					('la-escuela', 1, 1, 'escuela', true),
					('la-escuela', 1, 2, 'casa', false),
					('la-escuela', 1, 3, 'tienda', false),
					('la-escuela', 1, 4, 'ciudad', false),
					('la-frase-japonesa', 1, 1, 'を', true),
					('la-frase-japonesa', 1, 2, 'は', false),
					('la-frase-japonesa', 1, 3, 'が', false),
					('la-frase-japonesa', 1, 4, 'に', false)
			) as t(lesson_slug, exercise_order, option_order, option_text, is_correct)
	loop
		select e.id
			into v_exercise_id
			from public.exercises e
				join public.lessons l
					on l.id = e.lesson_id
			where l.course_id = v_course_id
				and l.slug = r.lesson_slug
				and e.sort_order = r.exercise_order;

		if v_exercise_id is not null then
			insert into public.exercise_options (
				exercise_id,
				sort_order,
				option_text,
				is_correct
			)
			values (
				v_exercise_id,
				r.option_order,
				r.option_text,
				r.is_correct
			)
			on conflict (exercise_id, sort_order) do update
				set option_text = excluded.option_text,
					is_correct = excluded.is_correct;
		end if;
	end loop;

	-- Ejercicios de kana: quince por silabario, generados del propio contenido.
	-- Alternan «carácter → romaji» y «romaji → carácter», y los distractores se
	-- toman primero de la misma fila del gojūon, que son los más parecidos y por
	-- tanto los más útiles para practicar.
	for r_script in
		select unnest(array['hiragana', 'katakana']) as script
	loop
		v_script := r_script.script;

		select id
			into v_lesson_id
			from public.lessons
			where course_id = v_course_id
				and slug = v_script;

		for i in 1..15 loop
			-- Se recorre el silabario de tres en tres para cubrir filas distintas.
			select character, romaji, row_group, learning_item_id
				into v_target_char, v_target_romaji, v_target_row, v_item_id
				from public.kana
				where script = v_script
				order by sort_order
				offset (((i - 1) * 3) % 46)
				limit 1;

			-- Tres distractores: primero de la misma fila, luego del resto.
			select array_agg(d.character order by d.ord),
					array_agg(d.romaji order by d.ord)
				into v_distractor_chars, v_distractor_romajis
				from (
					select character,
						romaji,
						row_number() over (
							order by (row_group = v_target_row) desc, sort_order
						) as ord
						from public.kana
						where script = v_script
							and character <> v_target_char
				) d
				where d.ord <= 3;

			if i % 2 = 1 then
				v_prompt := format('¿Qué romaji corresponde a %s?', v_target_char);
				v_correct := v_target_romaji;
				v_options := v_distractor_romajis;
			else
				v_prompt := format('¿Qué %s corresponde al sonido «%s»?', v_script, v_target_romaji);
				v_correct := v_target_char;
				v_options := v_distractor_chars;
			end if;

			insert into public.exercises (
				lesson_id,
				sort_order,
				exercise_type,
				prompt,
				learning_item_id,
				answer_config
			)
			values (
				v_lesson_id,
				i,
				'multiple_choice',
				v_prompt,
				v_item_id,
				null
			)
			on conflict (lesson_id, sort_order) do update
				set exercise_type = excluded.exercise_type,
					prompt = excluded.prompt,
					learning_item_id = excluded.learning_item_id,
					answer_config = excluded.answer_config
			returning id into v_exercise_id;

			-- La respuesta correcta va rotando de posición para que no esté
			-- siempre en el mismo sitio.
			v_correct_position := ((i - 1) % 4) + 1;
			v_option_index := 0;

			for j in 1..4 loop
				if j = v_correct_position then
					v_option := v_correct;
				else
					v_option_index := v_option_index + 1;
					v_option := v_options[v_option_index];
				end if;

				insert into public.exercise_options (
					exercise_id,
					sort_order,
					option_text,
					is_correct
				)
				values (
					v_exercise_id,
					j,
					v_option,
					j = v_correct_position
				)
				on conflict (exercise_id, sort_order) do update
					set option_text = excluded.option_text,
						is_correct = excluded.is_correct;
			end loop;
		end loop;
	end loop;
end $$;
