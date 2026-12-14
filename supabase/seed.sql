-- Fase 3 — Contenido inicial del curso.
--
-- Un conjunto pequeño y coherente, escrito para revisarlo: kana completa
-- (hiragana y katakana), kanji básicos, vocabulario N5, unos pocos puntos de
-- gramática, un curso con sus lecciones y textos cortos de lectura. Todo nace en estado `draft`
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
--   - `20261126100000_create_reading_tables.sql`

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
					('今', 'ahora', 4, 5, 'コン', 'いま'),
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
					('駅', 'estación', 14, 5, 'エキ', null),
					('毎', 'cada', 6, 5, 'マイ', null),
					('起', 'levantarse, ocurrir', 10, 5, 'キ', 'おきる'),
					('寝', 'dormir', 13, 5, 'シン', 'ねる'),
					('勉', 'esfuerzo', 10, 5, 'ベン', null),
					('強', 'fuerte', 11, 5, 'キョウ', 'つよ'),
					('図', 'plano, dibujo', 7, 5, 'ズ', null),
					('館', 'edificio', 16, 5, 'カン', null),
					('店', 'tienda', 8, 5, 'テン', 'みせ'),
					('果', 'fruto', 8, 5, 'カ', null),
					('楽', 'divertido, cómodo', 13, 5, 'ガク', 'たの'),
					('好', 'gustar', 6, 5, 'コウ', 'す'),
					('物', 'cosa', 8, 5, 'ブツ', 'もの'),
					('公', 'público', 4, 5, 'コウ', null),
					('園', 'jardín', 13, 5, 'エン', null),
					('散', 'dispersar, pasear', 12, 5, 'サン', 'ち'),
					('歩', 'caminar', 8, 5, 'ホ', 'ある'),
					('映', 'proyectar', 9, 5, 'エイ', 'うつ'),
					('画', 'imagen', 8, 5, 'ガ', null),
					('野', 'campo', 11, 5, 'ヤ', null),
					('菜', 'verdura', 11, 5, 'サイ', null),
					('牛', 'vaca', 4, 5, 'ギュウ', 'うし'),
					('乳', 'leche', 8, 5, 'ニュウ', 'ちち'),
					('卵', 'huevo', 7, 5, 'ラン', 'たまご'),
					('朝', 'mañana', 12, 5, 'チョウ', 'あさ'),
					('昼', 'mediodía', 9, 5, 'チュウ', 'ひる'),
					('週', 'semana', 11, 5, 'シュウ', null),
					('末', 'final', 5, 5, 'マツ', 'すえ'),
					-- Kanji del vocabulario que faltaban en el catálogo.
					('友', 'amigo', 4, 5, 'ユウ', 'とも'),
					('達', 'llegar, alcanzar', 12, 3, 'タツ', 'たち'),
					('語', 'idioma, palabra', 14, 5, 'ゴ', 'かたる'),
					('私', 'yo, privado', 7, 4, 'シ', 'わたし'),
					('何', 'qué', 7, 5, 'カ', 'なに'),
					('夜', 'noche', 8, 4, 'ヤ', 'よる'),
					('家', 'casa', 10, 4, 'カ', 'いえ'),
					('会', 'reunirse, asociación', 6, 4, 'カイ', 'あう'),
					('社', 'empresa, santuario', 7, 4, 'シャ', 'やしろ'),
					('仕', 'servir, hacer', 5, 4, 'シ', 'つかえる'),
					('事', 'cosa, asunto', 8, 4, 'ジ', 'こと'),
					('多', 'mucho', 6, 4, 'タ', 'おお'),
					('少', 'poco', 4, 4, 'ショウ', 'すく'),
					('長', 'largo', 8, 5, 'チョウ', 'なが'),
					('短', 'corto', 12, 2, 'タン', 'みじか'),
					('白', 'blanco', 5, 5, 'ハク', 'しろ'),
					('黒', 'negro', 11, 4, 'コク', 'くろ'),
					('赤', 'rojo', 7, 4, 'セキ', 'あか'),
					('青', 'azul', 8, 4, 'セイ', 'あお'),
					('月', 'mes, luna', 4, 5, 'ゲツ', 'つき'),
					('曜', 'día de la semana', 18, 4, 'ヨウ', null),
					('金', 'oro, dinero', 8, 5, 'キン', 'かね'),
					('天', 'cielo', 4, 5, 'テン', 'あま'),
					('気', 'espíritu, aire', 6, 5, 'キ', 'き'),
					('山', 'montaña', 3, 5, 'サン', 'やま'),
					('川', 'río', 3, 5, 'セン', 'かわ'),
					('族', 'familia, tribu', 11, 4, 'ゾク', null),
					('父', 'padre', 4, 5, 'フ', 'ちち'),
					('母', 'madre', 5, 5, 'ボ', 'はは'),
					('兄', 'hermano mayor', 5, 4, 'ケイ', 'あに'),
					('姉', 'hermana mayor', 8, 4, 'シ', 'あね'),
					('弟', 'hermano menor', 7, 4, 'テイ', 'おとうと'),
					('妹', 'hermana menor', 8, 4, 'マイ', 'いもうと'),
					('子', 'niño', 3, 5, 'シ', 'こ'),
					('供', 'acompañar, ofrecer', 8, 3, 'キョウ', 'とも'),
					('両', 'ambos', 6, 3, 'リョウ', null),
					('親', 'padre o madre, pariente', 16, 4, 'シン', 'おや'),
					('元', 'origen', 4, 4, 'ゲン', 'もと'),
					('雨', 'lluvia', 8, 5, 'ウ', 'あめ'),
					('雪', 'nieve', 11, 3, 'セツ', 'ゆき'),
					('晴', 'despejarse', 12, 3, 'セイ', 'はれる'),
					('曇', 'nublarse', 16, 2, 'ドン', 'くもる'),
					('風', 'viento', 9, 4, 'フウ', 'かぜ'),
					('暑', 'caluroso', 12, 1, 'ショ', 'あつ'),
					('寒', 'frío', 12, 3, 'カン', 'さむ'),
					('涼', 'fresco', 11, 2, 'リョウ', 'すず'),
					('暖', 'cálido', 13, 1, 'ダン', 'あたたか'),
					('来', 'venir', 7, 5, 'ライ', 'くる'),
					('昨', 'ayer', 9, 3, 'サク', null),
					('明', 'brillante, siguiente', 8, 4, 'メイ', 'あかるい'),
					('午', 'mediodía', 4, 5, 'ゴ', 'うま'),
					('後', 'después, detrás', 9, 5, 'ゴ', 'あと'),
					('外', 'fuera', 5, 5, 'ガイ', 'そと'),
					('旅', 'viaje', 10, 4, 'リョ', 'たび'),
					('京', 'capital', 8, 4, 'キョウ', 'みやこ'),
					('都', 'capital, metrópolis', 11, 3, 'ト', 'みやこ'),
					('東', 'este', 8, 5, 'トウ', 'ひがし'),
					('空', 'cielo, vacío', 8, 4, 'クウ', 'そら'),
					('港', 'puerto', 12, 3, 'コウ', 'みなと'),
					('飛', 'volar', 9, 3, 'ヒ', 'とぶ'),
					('機', 'máquina', 16, 3, 'キ', 'はた'),
					('自', 'uno mismo', 6, 4, 'ジ', 'みずから'),
					('転', 'girar', 11, 4, 'テン', 'ころがる'),
					('道', 'camino', 12, 4, 'ドウ', 'みち'),
					('橋', 'puente', 16, 2, 'キョウ', 'はし'),
					('海', 'mar', 9, 4, 'カイ', 'うみ'),
					('写', 'copiar, fotografiar', 5, 4, 'シャ', 'うつす'),
					('真', 'verdad', 10, 4, 'シン', 'ま'),
					('寺', 'templo', 6, 2, 'ジ', 'てら'),
					('上', 'arriba', 3, 5, 'ジョウ', 'うえ'),
					('台', 'base, plataforma', 5, 4, 'ダイ', null),
					('所', 'lugar', 8, 3, 'ショ', 'ところ'),
					('窓', 'ventana', 11, 3, 'ソウ', 'まど'),
					('部', 'parte, sección', 11, 3, 'ブ', null),
					('屋', 'tejado, tienda', 9, 4, 'オク', 'や'),
					('庭', 'jardín', 10, 3, 'テイ', 'にわ'),
					('料', 'material, tarifa', 10, 4, 'リョウ', null),
					('理', 'razón, lógica', 11, 4, 'リ', 'ことわり'),
					('茶', 'té', 9, 4, 'チャ', null),
					('音', 'sonido', 9, 4, 'オン', 'おと'),
					('花', 'flor', 7, 4, 'カ', 'はな'),
					('木', 'árbol', 4, 5, 'ボク', 'き'),
					('星', 'estrella', 9, 2, 'セイ', 'ほし'),
					('犬', 'perro', 4, 4, 'ケン', 'いぬ'),
					('猫', 'gato', 11, 3, 'ビョウ', 'ねこ'),
					('鳥', 'pájaro', 11, 4, 'チョウ', 'とり'),
					('歌', 'canción, cantar', 14, 4, 'カ', 'うたう'),
					('静', 'tranquilo', 14, 3, 'セイ', 'しずか'),
					('有', 'tener, existir', 6, 4, 'ユウ', 'ある'),
					('近', 'cerca', 7, 4, 'キン', 'ちか'),
					('遠', 'lejos', 13, 3, 'エン', 'とお'),
					('広', 'amplio', 5, 4, 'コウ', 'ひろ'),
					('狭', 'estrecho', 9, 1, 'キョウ', 'せま'),
					('重', 'pesado', 9, 4, 'ジュウ', 'おも'),
					('軽', 'ligero', 12, 2, 'ケイ', 'かる'),
					('若', 'joven', 8, 3, 'ジャク', 'わか'),
					('働', 'trabajar', 13, 3, 'ドウ', 'はたらく'),
					('作', 'hacer', 7, 4, 'サク', 'つくる'),
					('洗', 'lavar', 9, 3, 'セン', 'あらう'),
					('開', 'abrir', 12, 4, 'カイ', 'あける'),
					('閉', 'cerrar', 11, 3, 'ヘイ', 'しめる'),
					('乗', 'subir, montar', 9, 3, 'ジョウ', 'のる'),
					('降', 'bajar', 10, 3, 'コウ', 'おりる'),
					('走', 'correr', 7, 4, 'ソウ', 'はしる'),
					('泳', 'nadar', 8, 3, 'エイ', 'およぐ'),
					('休', 'descansar', 6, 5, 'キュウ', 'やすむ'),
					('住', 'vivir, residir', 7, 4, 'ジュウ', 'すむ'),
					('知', 'saber', 8, 4, 'チ', 'しる'),
					('分', 'entender, parte', 4, null, 'ブン', 'わかる'),
					('教', 'enseñar', 11, 4, 'キョウ', 'おしえる'),
					('貸', 'prestar', 12, 4, 'タイ', 'かす'),
					('借', 'pedir prestado', 10, 4, 'シャク', 'かりる'),
					('待', 'esperar', 9, 4, 'タイ', 'まつ'),
					('使', 'usar', 8, 4, 'シ', 'つかう'),
					('止', 'parar', 4, 4, 'シ', 'やむ'),
					('撮', 'fotografiar', 15, 1, 'サツ', 'とる'),
					('夕', 'tarde', 3, 4, 'セキ', 'ゆう'),
					('員', 'miembro', 10, 4, 'イン', null),
					('動', 'moverse', 11, 4, 'ドウ', 'うごく'),
					('代', 'generación, sustituir', 5, 4, 'ダイ', 'かわる'),
					('口', 'boca', 3, 4, 'コウ', 'くち'),
					('遊', 'jugar', 12, 3, 'ユウ', 'あそぶ'),
					('座', 'sentarse', 10, 3, 'ザ', 'すわる'),
					('辞', 'palabra, renunciar', 13, 3, 'ジ', 'やめる'),
					('言', 'decir', 7, 4, 'ゲン', 'いう'),
					('葉', 'hoja, palabra', 12, 3, 'ヨウ', 'は'),
					('冬', 'invierno', 5, 4, 'トウ', 'ふゆ'),
					('春', 'primavera', 9, 4, 'シュン', 'はる'),
					('冷', 'frío (al tacto)', 7, 3, 'レイ', 'つめ'),
					('厚', 'grueso', 9, 2, 'コウ', 'あつ'),
					('服', 'ropa', 8, 4, 'フク', null),
					('着', 'vestir, ponerse', 12, 4, 'チャク', 'きる'),
					('吹', 'soplar', 7, 3, 'スイ', 'ふく'),
					('池', 'estanque', 6, 2, 'チ', 'いけ'),
					('持', 'tener, sostener', 9, 4, 'ジ', 'もつ'),
					('中', 'interior, medio', 4, 5, 'チュウ', 'なか'),
					('町', 'pueblo, ciudad', 7, 4, 'チョウ', 'まち'),
					('村', 'aldea', 7, 2, 'ソン', 'むら'),
					('病', 'enfermedad', 10, 4, 'ビョウ', 'やむ'),
					('院', 'institución', 10, 4, 'イン', null),
					('銀', 'plata', 14, 4, 'ギン', null),
					('郵', 'correo', 11, 2, 'ユウ', null),
					('便', 'conveniencia, correo', 9, 3, 'ベン', 'たより'),
					('局', 'oficina, estación', 7, 3, 'キョク', null),
					('交', 'mezclar, cruzar', 6, 3, 'コウ', 'まじわる'),
					('番', 'número, turno', 12, 3, 'バン', null),
					('喫', 'consumir, beber', 12, 2, 'キツ', 'のむ'),
					('建', 'construir', 9, 4, 'ケン', 'たてる'),
					('地', 'tierra, suelo', 6, 4, 'チ', null),
					('体', 'cuerpo', 7, 4, 'タイ', 'からだ'),
					('頭', 'cabeza', 16, 3, 'トウ', 'あたま'),
					('目', 'ojo', 5, 4, 'モク', 'め'),
					('耳', 'oreja', 6, 3, 'ジ', 'みみ'),
					('手', 'mano', 4, 4, 'シュ', 'て'),
					('足', 'pie, pierna', 7, 4, 'ソク', 'あし'),
					('歯', 'diente', 12, 3, 'シ', 'は'),
					('薬', 'medicina', 16, 3, 'ヤク', 'くすり'),
					('医', 'médico', 7, 4, 'イ', null),
					('者', 'persona', 8, 4, 'シャ', 'もの'),
					('痛', 'doloroso', 12, 3, 'ツウ', 'いた'),
					('腹', 'vientre', 13, 3, 'フク', 'はら'),
					('喉', 'garganta', 12, null, 'コウ', 'のど'),
					('邪', 'mal, maldad', 8, 1, 'ジャ', 'よこしま'),
					('肉', 'carne', 6, 4, 'ニク', null),
					('魚', 'pez, pescado', 11, 4, 'ギョ', 'さかな'),
					('米', 'arroz', 6, 3, 'ベイ', 'こめ'),
					('塩', 'sal', 13, 2, 'エン', 'しお'),
					('砂', 'arena', 9, 2, 'サ', 'すな'),
					('糖', 'azúcar', 16, 1, 'トウ', null),
					('醤', 'salsa (miso)', 17, null, 'ショウ', 'ひしお'),
					('油', 'aceite', 8, 2, 'ユ', 'あぶら'),
					('弁', 'discurso, válvula', 5, 1, 'ベン', null),
					('当', 'acertar, apropiado', 6, 3, 'トウ', 'あたる'),
					('味', 'sabor', 8, 4, 'ミ', 'あじ'),
					('噌', 'miso', 14, null, 'ソウ', null),
					('汁', 'sopa, jugo', 5, 1, 'ジュウ', 'しる'),
					('寿', 'longevidad', 7, null, 'ジュ', 'ことぶき'),
					('司', 'dirigir', 5, 1, 'シ', 'つかさどる'),
					('菓', 'dulce, pastel', 11, 2, 'カ', null),
					('甘', 'dulce', 5, 2, 'カン', 'あま'),
					('辛', 'picante', 7, 2, 'シン', 'から'),
					('苦', 'amargo', 8, 3, 'ク', 'にがい'),
					('堂', 'sala, salón', 11, 4, 'ドウ', null),
					('忙', 'ocupado', 6, 3, 'ボウ', 'いそが'),
					('暇', 'tiempo libre', 13, 1, 'カ', 'ひま'),
					('早', 'temprano', 6, 4, 'ソウ', 'はや'),
					('遅', 'tarde, lento', 12, 3, 'チ', 'おそ'),
					('帰', 'volver', 10, 4, 'キ', 'かえる'),
					('留', 'quedarse, detener', 10, 3, 'リュウ', 'とめる'),
					('授', 'impartir', 11, 1, 'ジュ', 'さずける'),
					('業', 'trabajo, industria', 13, 4, 'ギョウ', 'わざ'),
					('宿', 'alojamiento', 11, 3, 'シュク', 'やど'),
					('題', 'tema, título', 18, 4, 'ダイ', null),
					('試', 'probar, examen', 13, 4, 'シ', 'ためす'),
					('験', 'prueba, verificación', 18, 4, 'ケン', null),
					('質', 'cualidad, pregunta', 15, 4, 'シツ', null),
					('問', 'preguntar', 11, 4, 'モン', 'とう'),
					('答', 'responder', 12, 4, 'トウ', 'こたえる'),
					('習', 'aprender', 11, 4, 'シュウ', 'ならう'),
					('覚', 'memorizar', 12, 3, 'カク', 'おぼえる'),
					('忘', 'olvidar', 7, 3, 'ボウ', 'わすれる'),
					('練', 'practicar', 14, 2, 'レン', 'ねる'),
					('意', 'mente, intención', 13, 4, 'イ', null),
					('文', 'texto, literatura', 4, 4, 'ブン', 'ふみ'),
					('法', 'ley, método', 8, 3, 'ホウ', 'のり'),
					('発', 'emitir, salir', 9, 4, 'ハツ', null),
					('漢', 'China, kanji', 13, 4, 'カン', null),
					('字', 'carácter', 6, 4, 'ジ', 'あざ'),
					('難', 'difícil', 18, 3, 'ナン', 'むずか'),
					('思', 'pensar', 9, 4, 'シ', 'おもう'),
					('趣', 'interés, afición', 15, 1, 'シュ', 'おもむき'),
					('描', 'dibujar', 11, 1, 'ビョウ', 'かく'),
					('踊', 'bailar', 14, 2, 'ヨウ', 'おどる'),
					('釣', 'pescar', 11, 1, 'チョウ', 'つる'),
					('携', 'llevar, portar', 13, 1, 'ケイ', 'たずさえる'),
					('帯', 'cinturón, llevar', 10, 2, 'タイ', 'おび'),
					('運', 'transportar, suerte', 12, 4, 'ウン', 'はこぶ'),
					('送', 'enviar', 9, 4, 'ソウ', 'おくる')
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
					('川', 'かわ', 'río', 'sustantivo', 5, '川'),
					('毎日', 'まいにち', 'cada día', 'sustantivo', 5, '毎日'),
					('起きる', 'おきる', 'levantarse', 'verbo', 5, '起'),
					('寝る', 'ねる', 'dormir', 'verbo', 5, '寝'),
					('勉強する', 'べんきょうする', 'estudiar', 'verbo', 5, '勉強'),
					('図書館', 'としょかん', 'biblioteca', 'sustantivo', 5, '図書館'),
					('公園', 'こうえん', 'parque', 'sustantivo', 5, '公園'),
					('散歩する', 'さんぽする', 'pasear', 'verbo', 5, '散歩'),
					('映画', 'えいが', 'película', 'sustantivo', 5, '映画'),
					('映画館', 'えいがかん', 'cine', 'sustantivo', 5, '映画館'),
					('店', 'みせ', 'tienda', 'sustantivo', 5, '店'),
					('買い物', 'かいもの', 'compras', 'sustantivo', 5, '買物'),
					('果物', 'くだもの', 'fruta', 'sustantivo', 5, '果物'),
					('野菜', 'やさい', 'verdura', 'sustantivo', 5, '野菜'),
					('牛乳', 'ぎゅうにゅう', 'leche', 'sustantivo', 5, '牛乳'),
					('パン', 'パン', 'pan', 'sustantivo', 5, ''),
					('卵', 'たまご', 'huevo', 'sustantivo', 5, '卵'),
					('おいしい', 'おいしい', 'delicioso', 'adjetivo', 5, ''),
					('楽しい', 'たのしい', 'divertido', 'adjetivo', 5, '楽'),
					('好き', 'すき', 'gustar', 'adjetivo', 5, '好'),
					('朝ごはん', 'あさごはん', 'desayuno', 'sustantivo', 5, '朝'),
					('昼ごはん', 'ひるごはん', 'almuerzo', 'sustantivo', 5, '昼'),
					('晩ごはん', 'ばんごはん', 'cena', 'sustantivo', 5, ''),
					('週末', 'しゅうまつ', 'fin de semana', 'sustantivo', 5, '週末'),
					('家族', 'かぞく', 'familia', 'sustantivo', 5, '家族'),
					('父', 'ちち', 'padre', 'sustantivo', 5, '父'),
					('母', 'はは', 'madre', 'sustantivo', 5, '母'),
					('兄', 'あに', 'hermano mayor', 'sustantivo', 5, '兄'),
					('姉', 'あね', 'hermana mayor', 'sustantivo', 5, '姉'),
					('弟', 'おとうと', 'hermano menor', 'sustantivo', 5, '弟'),
					('妹', 'いもうと', 'hermana menor', 'sustantivo', 5, '妹'),
					('子供', 'こども', 'niño, hijo', 'sustantivo', 5, '子供'),
					('両親', 'りょうしん', 'padres', 'sustantivo', 5, '両親'),
					('私たち', 'わたしたち', 'nosotros', 'pronombre', 5, '私たち'),
					('元気', 'げんき', 'sano, enérgico', 'adjetivo', 5, '元気'),
					('雨', 'あめ', 'lluvia', 'sustantivo', 5, '雨'),
					('雪', 'ゆき', 'nieve', 'sustantivo', 5, '雪'),
					('晴れ', 'はれ', 'tiempo soleado', 'sustantivo', 5, '晴'),
					('曇り', 'くもり', 'tiempo nublado', 'sustantivo', 5, '曇'),
					('風', 'かぜ', 'viento', 'sustantivo', 5, '風'),
					('暑い', 'あつい', 'caluroso', 'adjetivo', 5, '暑'),
					('寒い', 'さむい', 'frío', 'adjetivo', 5, '寒'),
					('涼しい', 'すずしい', 'fresco', 'adjetivo', 5, '涼'),
					('暖かい', 'あたたかい', 'cálido', 'adjetivo', 5, '暖'),
					('先週', 'せんしゅう', 'semana pasada', 'sustantivo', 5, '先週'),
					('来週', 'らいしゅう', 'semana que viene', 'sustantivo', 5, '来週'),
					('昨日', 'きのう', 'ayer', 'sustantivo', 5, '昨日'),
					('明日', 'あした', 'mañana (día siguiente)', 'sustantivo', 5, '明日'),
					('午前', 'ごぜん', 'mañana (a.m.)', 'sustantivo', 5, '午前'),
					('午後', 'ごご', 'tarde (p.m.)', 'sustantivo', 5, '午後'),
					('今', 'いま', 'ahora', 'sustantivo', 5, '今'),
					('日', 'ひ', 'día', 'sustantivo', 5, '日'),
					('少し', 'すこし', 'un poco', 'adverbio', 5, '少'),
					('外', 'そと', 'fuera', 'sustantivo', 5, '外'),
					('旅行', 'りょこう', 'viaje', 'sustantivo', 5, '旅行'),
					('京都', 'きょうと', 'Kioto', 'sustantivo', 5, '京都'),
					('東京', 'とうきょう', 'Tokio', 'sustantivo', 5, '東京'),
					('空港', 'くうこう', 'aeropuerto', 'sustantivo', 5, '空港'),
					('飛行機', 'ひこうき', 'avión', 'sustantivo', 5, '飛行機'),
					('自転車', 'じてんしゃ', 'bicicleta', 'sustantivo', 5, '自転車'),
					('道', 'みち', 'camino', 'sustantivo', 5, '道'),
					('橋', 'はし', 'puente', 'sustantivo', 5, '橋'),
					('海', 'うみ', 'mar', 'sustantivo', 5, '海'),
					('写真', 'しゃしん', 'foto', 'sustantivo', 5, '写真'),
					('寺', 'てら', 'templo', 'sustantivo', 5, '寺'),
					('上', 'うえ', 'arriba', 'sustantivo', 5, '上'),
					('台所', 'だいどころ', 'cocina', 'sustantivo', 5, '台所'),
					('窓', 'まど', 'ventana', 'sustantivo', 5, '窓'),
					('部屋', 'へや', 'habitación', 'sustantivo', 5, '部屋'),
					('庭', 'にわ', 'jardín', 'sustantivo', 5, '庭'),
					('料理', 'りょうり', 'cocina, plato', 'sustantivo', 5, '料理'),
					('お茶', 'おちゃ', 'té', 'sustantivo', 5, '茶'),
					('音', 'おと', 'sonido', 'sustantivo', 5, '音'),
					('花', 'はな', 'flor', 'sustantivo', 5, '花'),
					('木', 'き', 'árbol', 'sustantivo', 5, '木'),
					('空', 'そら', 'cielo', 'sustantivo', 5, '空'),
					('星', 'ほし', 'estrella', 'sustantivo', 5, '星'),
					('月', 'つき', 'luna', 'sustantivo', 5, '月'),
					('犬', 'いぬ', 'perro', 'sustantivo', 5, '犬'),
					('猫', 'ねこ', 'gato', 'sustantivo', 5, '猫'),
					('鳥', 'とり', 'pájaro', 'sustantivo', 5, '鳥'),
					('音楽', 'おんがく', 'música', 'sustantivo', 5, '音楽'),
					('歌', 'うた', 'canción', 'sustantivo', 5, '歌'),
					('静か', 'しずか', 'tranquilo', 'adjetivo', 5, '静'),
					('にぎやか', 'にぎやか', 'animado', 'adjetivo', 5, ''),
					('きれい', 'きれい', 'bonito, limpio', 'adjetivo', 5, ''),
					('有名', 'ゆうめい', 'famoso', 'adjetivo', 5, '有名'),
					('近い', 'ちかい', 'cerca', 'adjetivo', 5, '近'),
					('遠い', 'とおい', 'lejos', 'adjetivo', 5, '遠'),
					('広い', 'ひろい', 'amplio', 'adjetivo', 5, '広'),
					('狭い', 'せまい', 'estrecho', 'adjetivo', 5, '狭'),
					('重い', 'おもい', 'pesado', 'adjetivo', 5, '重'),
					('軽い', 'かるい', 'ligero', 'adjetivo', 5, '軽'),
					('若い', 'わかい', 'joven', 'adjetivo', 5, '若'),
					('大好き', 'だいすき', 'encantar', 'adjetivo', 5, '大好'),
					('働く', 'はたらく', 'trabajar', 'verbo', 5, '働'),
					('作る', 'つくる', 'hacer, preparar', 'verbo', 5, '作'),
					('洗う', 'あらう', 'lavar', 'verbo', 5, '洗'),
					('開ける', 'あける', 'abrir', 'verbo', 5, '開'),
					('閉める', 'しめる', 'cerrar', 'verbo', 5, '閉'),
					('乗る', 'のる', 'subir (a un vehículo)', 'verbo', 5, '乗'),
					('降りる', 'おりる', 'bajar', 'verbo', 5, '降'),
					('歩く', 'あるく', 'caminar', 'verbo', 5, '歩'),
					('走る', 'はしる', 'correr', 'verbo', 5, '走'),
					('泳ぐ', 'およぐ', 'nadar', 'verbo', 5, '泳'),
					('休む', 'やすむ', 'descansar', 'verbo', 5, '休'),
					('住む', 'すむ', 'vivir, residir', 'verbo', 5, '住'),
					('知る', 'しる', 'saber', 'verbo', 5, '知'),
					('分かる', 'わかる', 'entender', 'verbo', 5, '分'),
					('教える', 'おしえる', 'enseñar', 'verbo', 5, '教'),
					('貸す', 'かす', 'prestar', 'verbo', 5, '貸'),
					('借りる', 'かりる', 'pedir prestado', 'verbo', 5, '借'),
					('会う', 'あう', 'encontrarse con', 'verbo', 5, '会'),
					('待つ', 'まつ', 'esperar', 'verbo', 5, '待'),
					('使う', 'つかう', 'usar', 'verbo', 5, '使'),
					('止む', 'やむ', 'parar (de llover)', 'verbo', 5, '止'),
					('かかる', 'かかる', 'tardar', 'verbo', 5, ''),
					('撮る', 'とる', 'hacer (una foto)', 'verbo', 5, '撮'),
					('見える', 'みえる', 'verse', 'verbo', 5, '見'),
					('毎朝', 'まいあさ', 'cada mañana', 'sustantivo', 5, '毎朝'),
					('毎週', 'まいしゅう', 'cada semana', 'sustantivo', 5, '毎週'),
					('今週', 'こんしゅう', 'esta semana', 'sustantivo', 5, '今週'),
					('今朝', 'けさ', 'esta mañana', 'sustantivo', 5, '今朝'),
					('一日', 'いちにち', 'un día', 'sustantivo', 5, '日'),
					('大学生', 'だいがくせい', 'estudiante universitario', 'sustantivo', 5, '大学生'),
					('高校生', 'こうこうせい', 'estudiante de instituto', 'sustantivo', 5, '高校生'),
					('小学生', 'しょうがくせい', 'estudiante de primaria', 'sustantivo', 5, '小学生'),
					('大学', 'だいがく', 'universidad', 'sustantivo', 5, '大学'),
					('高校', 'こうこう', 'instituto', 'sustantivo', 5, '高校'),
					('小学校', 'しょうがっこう', 'escuela primaria', 'sustantivo', 5, '小学校'),
					('日本人', 'にほんじん', 'persona japonesa', 'sustantivo', 5, '日本人'),
					('新聞', 'しんぶん', 'periódico', 'sustantivo', 5, '新聞'),
					('古本', 'ふるほん', 'libro de segunda mano', 'sustantivo', 5, '古本'),
					('朝食', 'ちょうしょく', 'desayuno', 'sustantivo', 5, '朝食'),
					('昼食', 'ちゅうしょく', 'almuerzo', 'sustantivo', 5, '昼食'),
					('夕食', 'ゆうしょく', 'cena', 'sustantivo', 5, '夕食'),
					('店員', 'てんいん', 'dependiente', 'sustantivo', 5, '店員'),
					('読み物', 'よみもの', 'lectura', 'sustantivo', 5, '読物'),
					('動物', 'どうぶつ', 'animal', 'sustantivo', 5, '動物'),
					('見物', 'けんぶつ', 'turismo, visita', 'sustantivo', 5, '見物'),
					('見学', 'けんがく', 'visita de estudios', 'sustantivo', 5, '見学'),
					('見せる', 'みせる', 'mostrar', 'verbo', 5, '見'),
					('聞こえる', 'きこえる', 'oírse', 'verbo', 5, '聞'),
					('時計', 'とけい', 'reloj', 'sustantivo', 5, '時'),
					('時代', 'じだい', 'época', 'sustantivo', 5, '時代'),
					('大人', 'おとな', 'adulto', 'sustantivo', 5, '大人'),
					('一人', 'ひとり', 'una persona', 'sustantivo', 5, '人'),
					('二人', 'ふたり', 'dos personas', 'sustantivo', 5, '人'),
					('人口', 'じんこう', 'población', 'sustantivo', 5, '人口'),
					('生きる', 'いきる', 'vivir', 'verbo', 5, '生'),
					('生まれる', 'うまれる', 'nacer', 'verbo', 5, '生'),
					('いい', 'いい', 'bueno', 'adjetivo', 5, ''),
					('遊ぶ', 'あそぶ', 'jugar', 'verbo', 5, '遊'),
					('座る', 'すわる', 'sentarse', 'verbo', 5, '座'),
					('来る', 'くる', 'venir', 'verbo', 5, '来'),
					('辞書', 'じしょ', 'diccionario', 'sustantivo', 5, '辞書'),
					('言葉', 'ことば', 'palabra', 'sustantivo', 5, '言葉'),
					('冬', 'ふゆ', 'invierno', 'sustantivo', 5, '冬'),
					('春', 'はる', 'primavera', 'sustantivo', 5, '春'),
					('冷たい', 'つめたい', 'frío (al tacto)', 'adjetivo', 5, '冷'),
					('厚い', 'あつい', 'grueso', 'adjetivo', 5, '厚'),
					('服', 'ふく', 'ropa', 'sustantivo', 5, '服'),
					('着る', 'きる', 'ponerse (ropa)', 'verbo', 5, '着'),
					('吹く', 'ふく', 'soplar', 'verbo', 5, '吹'),
					('池', 'いけ', 'estanque', 'sustantivo', 5, '池'),
					('気持ち', 'きもち', 'sensación, ánimo', 'sustantivo', 5, '気持'),
					('中', 'なか', 'interior', 'sustantivo', 5, '中'),
					('ベンチ', 'ベンチ', 'banco (asiento)', 'sustantivo', 5, ''),
					('一匹', 'いっぴき', 'un animal pequeño', 'sustantivo', 5, ''),
					-- Quinta ampliación: la ciudad y los lugares.
					('町', 'まち', 'ciudad, pueblo', 'sustantivo', 5, '町'),
					('村', 'むら', 'pueblo (aldea)', 'sustantivo', 5, '村'),
					('病院', 'びょういん', 'hospital', 'sustantivo', 5, '病院'),
					('銀行', 'ぎんこう', 'banco (entidad)', 'sustantivo', 5, '銀行'),
					('郵便局', 'ゆうびんきょく', 'oficina de correos', 'sustantivo', 5, '郵便局'),
					('交番', 'こうばん', 'puesto de policía', 'sustantivo', 5, '交番'),
					('スーパー', 'スーパー', 'supermercado', 'sustantivo', 5, ''),
					('コンビニ', 'コンビニ', 'tienda de conveniencia', 'sustantivo', 5, ''),
					('レストラン', 'レストラン', 'restaurante', 'sustantivo', 5, ''),
					('喫茶店', 'きっさてん', 'cafetería', 'sustantivo', 5, '喫茶店'),
					('ビル', 'ビル', 'edificio de oficinas', 'sustantivo', 5, ''),
					('建物', 'たてもの', 'edificio', 'sustantivo', 5, '建物'),
					('地図', 'ちず', 'mapa', 'sustantivo', 5, '地図'),
					('港', 'みなと', 'puerto', 'sustantivo', 5, '港'),
					-- La salud y el cuerpo.
					('体', 'からだ', 'cuerpo', 'sustantivo', 5, '体'),
					('頭', 'あたま', 'cabeza', 'sustantivo', 5, '頭'),
					('目', 'め', 'ojo', 'sustantivo', 5, '目'),
					('耳', 'みみ', 'oreja, oído', 'sustantivo', 5, '耳'),
					('口', 'くち', 'boca', 'sustantivo', 5, '口'),
					('手', 'て', 'mano', 'sustantivo', 5, '手'),
					('足', 'あし', 'pie, pierna', 'sustantivo', 5, '足'),
					('歯', 'は', 'diente', 'sustantivo', 5, '歯'),
					('病気', 'びょうき', 'enfermedad', 'sustantivo', 5, '病気'),
					('薬', 'くすり', 'medicina, medicamento', 'sustantivo', 5, '薬'),
					('医者', 'いしゃ', 'médico', 'sustantivo', 5, '医者'),
					('痛い', 'いたい', 'doloroso, que duele', 'adjetivo', 5, '痛'),
					('お腹', 'おなか', 'estómago, barriga', 'sustantivo', 5, '腹'),
					('喉', 'のど', 'garganta', 'sustantivo', 5, '喉'),
					('風邪', 'かぜ', 'resfriado', 'sustantivo', 5, '風邪'),
					-- La comida japonesa.
					('肉', 'にく', 'carne', 'sustantivo', 5, '肉'),
					('魚', 'さかな', 'pescado, pez', 'sustantivo', 5, '魚'),
					('米', 'こめ', 'arroz (crudo)', 'sustantivo', 5, '米'),
					('塩', 'しお', 'sal', 'sustantivo', 5, '塩'),
					('砂糖', 'さとう', 'azúcar', 'sustantivo', 5, '砂糖'),
					('醤油', 'しょうゆ', 'salsa de soja', 'sustantivo', 5, '醤油'),
					('弁当', 'べんとう', 'fiambrera, bentō', 'sustantivo', 5, '弁当'),
					('味噌汁', 'みそしる', 'sopa de miso', 'sustantivo', 5, '味噌汁'),
					('寿司', 'すし', 'sushi', 'sustantivo', 5, '寿司'),
					('天ぷら', 'てんぷら', 'tempura', 'sustantivo', 5, '天'),
					('お菓子', 'おかし', 'dulces, golosinas', 'sustantivo', 5, '菓子'),
					('甘い', 'あまい', 'dulce', 'adjetivo', 5, '甘'),
					('辛い', 'からい', 'picante', 'adjetivo', 5, '辛'),
					('苦い', 'にがい', 'amargo', 'adjetivo', 5, '苦'),
					('食堂', 'しょくどう', 'comedor', 'sustantivo', 5, '食堂'),
					-- El trabajo.
					('会社員', 'かいしゃいん', 'empleado de empresa', 'sustantivo', 5, '会社員'),
					('忙しい', 'いそがしい', 'ocupado', 'adjetivo', 5, '忙'),
					('暇', 'ひま', 'libre (de tiempo)', 'adjetivo', 5, '暇'),
					('早い', 'はやい', 'temprano', 'adjetivo', 5, '早'),
					('遅い', 'おそい', 'tarde, lento', 'adjetivo', 5, '遅'),
					('帰る', 'かえる', 'volver, regresar', 'verbo', 5, '帰'),
					-- Los estudios.
					('留学生', 'りゅうがくせい', 'estudiante extranjero', 'sustantivo', 5, '留学生'),
					('授業', 'じゅぎょう', 'clase, lección', 'sustantivo', 5, '授業'),
					('宿題', 'しゅくだい', 'deberes', 'sustantivo', 5, '宿題'),
					('試験', 'しけん', 'examen', 'sustantivo', 5, '試験'),
					('質問', 'しつもん', 'pregunta', 'sustantivo', 5, '質問'),
					('答える', 'こたえる', 'responder', 'verbo', 5, '答'),
					('習う', 'ならう', 'aprender (de alguien)', 'verbo', 5, '習'),
					('覚える', 'おぼえる', 'memorizar, recordar', 'verbo', 5, '覚'),
					('忘れる', 'わすれる', 'olvidar', 'verbo', 5, '忘'),
					('練習', 'れんしゅう', 'práctica', 'sustantivo', 5, '練習'),
					('意味', 'いみ', 'significado', 'sustantivo', 5, '意味'),
					('文法', 'ぶんぽう', 'gramática', 'sustantivo', 5, '文法'),
					('発音', 'はつおん', 'pronunciación', 'sustantivo', 5, '発音'),
					('漢字', 'かんじ', 'kanji', 'sustantivo', 5, '漢字'),
					('難しい', 'むずかしい', 'difícil', 'adjetivo', 5, '難'),
					('思う', 'おもう', 'pensar, creer', 'verbo', 5, '思'),
					-- Los hobbies y la tecnología.
					('趣味', 'しゅみ', 'afición', 'sustantivo', 5, '趣味'),
					('歌う', 'うたう', 'cantar', 'verbo', 5, '歌'),
					('描く', 'かく', 'dibujar', 'verbo', 5, '描'),
					('踊る', 'おどる', 'bailar', 'verbo', 5, '踊'),
					('釣り', 'つり', 'pesca', 'sustantivo', 5, '釣'),
					('ゲーム', 'ゲーム', 'juego, videojuego', 'sustantivo', 5, ''),
					('テレビ', 'テレビ', 'televisión', 'sustantivo', 5, ''),
					('ラジオ', 'ラジオ', 'radio', 'sustantivo', 5, ''),
					('パソコン', 'パソコン', 'ordenador', 'sustantivo', 5, ''),
					('電話', 'でんわ', 'teléfono', 'sustantivo', 5, '電話'),
					('携帯', 'けいたい', 'móvil', 'sustantivo', 5, '携帯'),
					('メール', 'メール', 'correo electrónico', 'sustantivo', 5, ''),
					('運動', 'うんどう', 'ejercicio, deporte', 'sustantivo', 5, '運動'),
					('送る', 'おくる', 'enviar', 'verbo', 5, '送'),
					-- La ropa.
					('コート', 'コート', 'abrigo', 'sustantivo', 5, '')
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
					),
					(
						'へ: dirección',
						'La partícula へ (se lee «e») indica hacia dónde se va. Se usa con verbos de movimiento como 行きます.',
						'Lugar + へ + verbo de movimiento',
						5
					),
					(
						'で: lugar de la acción',
						'La partícula で marca el lugar donde ocurre una acción.',
						'Lugar + で + verbo',
						5
					),
					(
						'と: y, con',
						'La partícula と une dos nombres («y») o indica la compañía («con»).',
						'N1 + と + N2',
						5
					),
					(
						'が: marcar el sujeto',
						'La partícula が marca el sujeto de la frase, sobre todo con verbos como あります, います o 好きです.',
						'Sujeto + が + ...',
						5
					),
					(
						'ましょう: invitar',
						'La forma ましょう invita a hacer algo juntos: «vamos a…».',
						'Verbo + ましょう',
						5
					),
					(
						'も: también',
						'La partícula も sustituye a は o a が para decir «también». No se acumula con ellas: si aparece も, no hace falta は.',
						'N + も + ...',
						5
					),
					(
						'から: desde o porque',
						'から marca el punto de partida de un trayecto o de un tiempo («desde»). Unida a una oración, también introduce la causa («porque»).',
						'N + から / Oración + から',
						5
					),
					(
						'まで: hasta',
						'まで marca el límite de un trayecto o de un tiempo: el punto en el que algo termina.',
						'N + まで',
						5
					),
					(
						'が: pero',
						'Al unir dos frases, が introduce un contraste suave, como «pero» en español. La segunda parte suele ser la más importante.',
						'Oración + が + Oración',
						5
					),
					(
						'ね y よ: partículas finales',
						'ね busca la confirmación del oyente («¿verdad?») y よ le aporta una información que quizá no conoce.',
						'... + ね / ... + よ',
						5
					),
					(
						'これ, それ, あれ: demostrativos',
						'これ (esto), それ (eso) y あれ (aquello) señalan cosas según la distancia con el hablante y el oyente.',
						'これ / それ / あれ + は + ...',
						5
					),
					(
						'います y あります: existencia',
						'います se usa con personas y animales; あります, con cosas y plantas. El lugar lleva に y lo que existe lleva が.',
						'Lugar + に + N + が + います / あります',
						5
					),
					(
						'てください: pedir',
						'La forma て del verbo seguida de ください pide amablemente una acción: «haz…, por favor».',
						'Verbo (て) + ください',
						5
					),
					(
						'ています: acción en curso',
						'La forma て + います describe lo que ocurre ahora mismo o un estado que continúa.',
						'Verbo (て) + います',
						5
					),
					(
						'な: adjetivo + nombre',
						'Los adjetivos de tipo な llevan な cuando van delante de un nombre: 静かな部屋.',
						'Adjetivo な + N',
						5
					),
					(
						'たい: querer hacer',
						'La base de la forma ます seguida de たい expresa el deseo del hablante: «quiero hacer…».',
						'Verbo (base ます) + たい',
						5
					),
					(
						'かった: pasado de los adjetivos い',
						'El pasado de un adjetivo い sustituye la い final por かった: 寒い → 寒かった.',
						'Adjetivo い → かった',
						5
					),
					(
						'に: tiempo y lugar',
						'La partícula に marca un momento concreto (la hora, el día) y, con あります o います, el lugar donde existe algo. No se usa con todos los verbos: para el lugar de una acción se prefiere で.',
						'Tiempo + に / Lugar + に + あります・います',
						5
					),
					(
						'で: medio o herramienta',
						'La partícula で también indica el medio con el que se hace algo: el transporte, una herramienta o un idioma.',
						'Medio + で + verbo',
						5
					),
					(
						'を: recorrido',
						'Con verbos de movimiento, を señala el lugar por el que se pasa o se recorre, no el objeto de la acción.',
						'Lugar + を + verbo de movimiento',
						5
					),
					(
						'から...まで: desde...hasta',
						'から marca el inicio y まで el final de un trayecto o de un periodo. Pueden aparecer juntos en la misma frase.',
						'Inicio + から + final + まで',
						5
					),
					(
						'より: comparación',
						'より introduce el segundo término de una comparación: «A es más … que B».',
						'A は B より + adjetivo',
						5
					),
					(
						'だけ: solo',
						'だけ limita lo que lo precede: «solo», «únicamente». Se coloca después del nombre o de la cantidad.',
						'N + だけ',
						5
					),
					(
						'ながら: mientras',
						'La base de la forma ます seguida de ながら expresa dos acciones simultáneas del mismo sujeto. La acción principal va al final.',
						'Verbo (base ます) + ながら + acción principal',
						5
					),
					(
						'てから: después de',
						'La forma て seguida de から indica que la segunda acción ocurre después de la primera.',
						'Verbo (て) + から + acción posterior',
						5
					),
					(
						'ないでください: no hacer',
						'La forma ない del verbo seguida de でください pide que no se haga algo: «no hagas…, por favor».',
						'Verbo (ない) + でください',
						5
					),
					(
						'ませんか: invitar',
						'La forma negativa ません seguida de か propone una actividad de forma amable: «¿no …?». Es una invitación, no una pregunta negativa.',
						'Verbo + ませんか',
						5
					),
					(
						'ことがある: experiencia',
						'La forma ta del verbo seguida de ことがある expresa que se ha tenido una experiencia: «he … alguna vez».',
						'Verbo (ta) + ことがある',
						5
					),
					(
						'つもり: intención',
						'つもり expresa la intención del hablante: «tener pensado». Se usa con la forma diccionario del verbo.',
						'Verbo (diccionario) + つもりです',
						5
					),
					(
						'て: conectar acciones',
						'La forma て del verbo enlaza dos acciones del mismo sujeto y las presenta en orden. La segunda acción es la principal.',
						'Verbo (て) + acción siguiente',
						5
					),
					(
						'てもいい: permiso',
						'La forma て seguida de もいいです pide o concede permiso: «¿puedo…?», «puedes…».',
						'Verbo (て) + もいいですか',
						5
					),
					(
						'てはいけない: prohibición',
						'La forma て seguida de はいけません expresa una prohibición: «no se debe…», «no hagas…».',
						'Verbo (て) + はいけません',
						5
					),
					(
						'なければならない: obligación',
						'La forma ない sin la い final seguida de ければなりません expresa obligación: «tener que…».',
						'Verbo (ない) + ければなりません',
						5
					),
					(
						'ので: causa objetiva',
						'ので introduce una causa de forma más objetiva y suave que から: «como…», «porque…».',
						'Oración + ので + consecuencia',
						5
					),
					(
						'のに: aunque',
						'のに presenta un contraste con cierta sorpresa o queja: «aunque…», «a pesar de que…».',
						'Oración + のに + resultado inesperado',
						5
					),
					(
						'しか...ない: solo',
						'しか sustituye a が o a を y exige una forma negativa al final. Significa «solo», «nada más que».',
						'N + しか + verbo negativo',
						5
					),
					(
						'すぎる: demasiado',
						'La base de la forma ます de un verbo o la raíz de un adjetivo seguida de すぎる indica exceso: «demasiado».',
						'Verbo (base ます) / adjetivo + すぎる',
						5
					),
					(
						'そう: parece',
						'La raíz de un adjetivo o la base de la forma ます de un verbo seguida de そう expresa apariencia: «parece…».',
						'Raíz + そうです',
						5
					),
					(
						'と思う: creer que',
						'と思う introduce una opinión o una suposición del hablante: «creo que…». La oración que la precede va en forma llana.',
						'Oración (llana) + と思います',
						5
					),
					(
						'前に y 後で: antes y después',
						'前に sigue a la forma diccionario del verbo («antes de…»); 後で sigue a la forma ta del verbo o a un nombre con の («después de…»).',
						'Verbo (diccionario) + 前に / Verbo (ta) + 後で',
						5
					),
					(
						'とき: cuando',
						'とき sigue a una oración en forma llana o a un nombre con の y sitúa la acción en el momento en que ocurre algo: «cuando…».',
						'Oración (llana) + とき',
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
					('友達の車です。', 'ともだちのくるまです。', 'Es el coche de un amigo.'),
					('毎日、学校へ行きます。', 'まいにち、がっこうへいきます。', 'Todos los días voy a la escuela.'),
					('図書館で勉強します。', 'としょかんでべんきょうします。', 'Estudio en la biblioteca.'),
					('パンと卵を買います。', 'ぱんとたまごをかいます。', 'Compro pan y huevos.'),
					('友達が来ます。', 'ともだちがきます。', 'Viene un amigo.'),
					('一緒に映画を見ましょう。', 'いっしょにえいがをみましょう。', 'Vamos a ver una película juntos.'),
					('朝ごはんを食べます。', 'あさごはんをたべます。', 'Desayuno.'),
					('公園を散歩します。', 'こうえんをさんぽします。', 'Paseo por el parque.'),
					('週末は家で寝ます。', 'しゅうまつはうちでねます。', 'El fin de semana duermo en casa.'),
					('私も学生です。', 'わたしもがくせいです。', 'Yo también soy estudiante.'),
					('朝から雨です。', 'あさからあめです。', 'Llueve desde la mañana.'),
					('駅まで歩きます。', 'えきまであるきます。', 'Camino hasta la estación.'),
					('この本は古いですが、好きです。', 'このほんはふるいですが、すきです。', 'Este libro es viejo, pero me gusta.'),
					('今日は寒いですね。', 'きょうはさむいですね。', 'Hoy hace frío, ¿verdad?'),
					('これは私の本ですよ。', 'これはわたしのほんですよ。', 'Esto es mi libro, ¿sabes?'),
					('これは何ですか。', 'これはなんですか。', '¿Qué es esto?'),
					('あれは学校です。', 'あれはがっこうです。', 'Aquello es una escuela.'),
					('公園に犬がいます。', 'こうえんにいぬがいます。', 'Hay un perro en el parque.'),
					('机の上に本があります。', 'つくえのうえにほんがあります。', 'Hay un libro sobre la mesa.'),
					('水を飲んでください。', 'みずをのんでください。', 'Bebe agua, por favor.'),
					('今、本を読んでいます。', 'いま、ほんをよんでいます。', 'Ahora estoy leyendo un libro.'),
					('静かな部屋です。', 'しずかなへやです。', 'Es una habitación tranquila.'),
					('水が飲みたいです。', 'みずがのみたいです。', 'Quiero beber agua.'),
					('昨日は寒かったです。', 'きのうはさむかったです。', 'Ayer hizo frío.'),
					('この店は有名です。', 'このみせはゆうめいです。', 'Esta tienda es famosa.'),
					('毎朝、七時に起きます。', 'まいあさ、しちじにおきます。', 'Cada mañana me levanto a las siete.'),
					('図書館は駅の近くにあります。', 'としょかんはえきのちかくにあります。', 'La biblioteca está cerca de la estación.'),
					('電車で学校へ行きます。', 'でんしゃでがっこうへいきます。', 'Voy a la escuela en tren.'),
					('公園を歩きます。', 'こうえんをあるきます。', 'Camino por el parque.'),
					('朝から夜まで働きます。', 'あさからよるまではたらきます。', 'Trabajo desde la mañana hasta la noche.'),
					('この本はあの本より安いです。', 'このほんはあのほんよりやすいです。', 'Este libro es más barato que aquel.'),
					('水だけ飲みます。', 'みずだけのみます。', 'Solo bebo agua.'),
					('音楽を聞きながら勉強します。', 'おんがくをききながらべんきょうします。', 'Estudio mientras escucho música.'),
					('朝ごはんを食べてから、学校へ行きます。', 'あさごはんをたべてから、がっこうへいきます。', 'Después de desayunar, voy a la escuela.'),
					('ここで写真を撮らないでください。', 'ここでしゃしんをとらないでください。', 'No hagas fotos aquí, por favor.'),
					('一緒にお茶を飲みませんか。', 'いっしょにおちゃをのみませんか。', '¿No tomamos un té juntos?'),
					('京都へ行ったことがあります。', 'きょうとへいったことがあります。', 'He ido a Kioto.'),
					('来年、日本へ行くつもりです。', 'らいねん、にほんへいくつもりです。', 'El año que viene tengo la intención de ir a Japón.'),
					('今朝はパンと卵を食べました。', 'けさはぱんとたまごをたべました。', 'Esta mañana comí pan y huevos.'),
					('この時計は新しいです。', 'このとけいはあたらしいです。', 'Este reloj es nuevo.'),
					('兄は大学生です。', 'あにはだいがくせいです。', 'Mi hermano mayor es universitario.'),
					('妹は小学生です。', 'いもうとはしょうがくせいです。', 'Mi hermana menor es estudiante de primaria.'),
					('毎朝、新聞を読みます。', 'まいあさ、しんぶんをよみます。', 'Cada mañana leo el periódico.'),
					('古本を買いました。', 'ふるほんをかいました。', 'Compré un libro de segunda mano.'),
					('朝食はパンです。', 'ちょうしょくはぱんです。', 'El desayuno es pan.'),
					('昼食は家で食べます。', 'ちゅうしょくはうちでたべます。', 'Como en casa al mediodía.'),
					('家族と夕食を食べます。', 'かぞくとゆうしょくをたべます。', 'Ceno con mi familia.'),
					('店員に聞きます。', 'てんいんにききます。', 'Pregunto al dependiente.'),
					('動物が好きです。', 'どうぶつがすきです。', 'Me gustan los animales.'),
					('京都を見物しました。', 'きょうとをけんぶつしました。', 'Visité Kioto.'),
					('工場を見学しました。', 'こうじょうをけんがくしました。', 'Visité una fábrica.'),
					('写真を見せてください。', 'しゃしんをみせてください。', 'Muéstrame la foto, por favor.'),
					('音が聞こえます。', 'おとがきこえます。', 'Se oye un sonido.'),
					('大人は二人です。', 'おとなはふたりです。', 'Hay dos adultos.'),
					('一人で行きます。', 'ひとりでいきます。', 'Voy solo.'),
					('二人で行きます。', 'ふたりでいきます。', 'Vamos los dos.'),
					('この町の人口は多いです。', 'このまちのじんこうはおおいです。', 'La población de esta ciudad es grande.'),
					('東京で生まれました。', 'とうきょうでうまれました。', 'Nací en Tokio.'),
					('天気がいいです。', 'てんきがいいです。', 'Hace buen tiempo.'),
					('公園で遊びます。', 'こうえんであそびます。', 'Juego en el parque.'),
					('ベンチに座ります。', 'ベンチにすわります。', 'Me siento en un banco.'),
					('辞書を使います。', 'じしょをつかいます。', 'Uso el diccionario.'),
					('言葉が分かります。', 'ことばがわかります。', 'Entiendo las palabras.'),
					('冬は寒いです。', 'ふゆはさむいです。', 'El invierno es frío.'),
					('春が好きです。', 'はるがすきです。', 'Me gusta la primavera.'),
					('冷たい水を飲みます。', 'つめたいみずをのみます。', 'Bebo agua fría.'),
					('厚い本を読みます。', 'あついほんをよみます。', 'Leo un libro grueso.'),
					('新しい服を買います。', 'あたらしいふくをかいます。', 'Compro ropa nueva.'),
					('服を着ます。', 'ふくをきます。', 'Me pongo la ropa.'),
					('風が吹きます。', 'かぜがふきます。', 'Sopla el viento.'),
					('公園に池があります。', 'こうえんにいけがあります。', 'Hay un estanque en el parque.'),
					('気持ちがいいです。', 'きもちがいいです。', 'Es agradable.'),
					('中に本があります。', 'なかにほんがあります。', 'Hay libros dentro.'),
					('犬が一匹います。', 'いぬがいっぴきいます。', 'Hay un perro.'),
					('毎週、図書館へ行きます。', 'まいしゅう、としょかんへいきます。', 'Voy a la biblioteca cada semana.'),
					('一日中、勉強しました。', 'いちにちじゅう、べんきょうしました。', 'Estudié todo el día.'),
					('日本人の友達がいます。', 'にほんじんのともだちがいます。', 'Tengo un amigo japonés.'),
					('読み物を読みます。', 'よみものをよみます。', 'Leo una lectura.'),
					('見物は楽しいです。', 'けんぶつはたのしいです。', 'El turismo es divertido.'),
					('時計を見ます。', 'とけいをみます。', 'Miro el reloj.'),
					('長く生きたいです。', 'ながくいきたいです。', 'Quiero vivir mucho tiempo.'),
					('春が来ます。', 'はるがきます。', 'Llega la primavera.'),
					('池の近くを歩きます。', 'いけのちかくをあるきます。', 'Camino cerca del estanque.'),
					-- Quinta ampliación: gramática nueva.
					('朝ごはんを食べて、学校へ行きます。', 'あさごはんをたべて、がっこうへいきます。', 'Desayuno y voy a la escuela.'),
					('家に帰って、宿題をします。', 'いえにかえって、しゅくだいをします。', 'Vuelvo a casa y hago los deberes.'),
					('ここに座ってもいいですか。', 'ここにすわってもいいですか。', '¿Puedo sentarme aquí?'),
					('この辞書を使ってもいいですよ。', 'このじしょをつかってもいいですよ。', 'Puedes usar este diccionario.'),
					('ここで写真を撮ってはいけません。', 'ここでしゃしんをとってはいけません。', 'No se pueden hacer fotos aquí.'),
					('授業中に話してはいけません。', 'じゅぎょうちゅうにはなしてはいけません。', 'No se debe hablar durante la clase.'),
					('明日は早く起きなければなりません。', 'あしたははやくおきなければなりません。', 'Mañana tengo que levantarme temprano.'),
					('毎日、漢字を練習しなければなりません。', 'まいにち、かんじをれんしゅうしなければなりません。', 'Tengo que practicar kanji todos los días.'),
					('今日は寒いので、コートを着ます。', 'きょうはさむいので、こーとをきます。', 'Como hoy hace frío, me pongo el abrigo.'),
					('雨が降っているので、家にいます。', 'あめがふっているので、いえにいます。', 'Como está lloviendo, me quedo en casa.'),
					('一生懸命勉強したのに、試験は難しかったです。', 'いっしょうけんめいべんきょうしたのに、しけんはむずかしかったです。', 'Aunque estudié con ganas, el examen fue difícil.'),
					('薬を飲んだのに、まだ痛いです。', 'くすりをのんだのに、まだいたいです。', 'Aunque tomé la medicina, todavía me duele.'),
					('冷蔵庫に卵しかありません。', 'れいぞうこにたまごしかありません。', 'En la nevera solo hay huevos.'),
					('私は日本語しか話せません。', 'わたしはにほんごしかはなせません。', 'Solo puedo hablar japonés.'),
					('この料理は辛すぎます。', 'このりょうりはからすぎます。', 'Este plato está demasiado picante.'),
					('昨日は働きすぎました。', 'きのうははたらきすぎました。', 'Ayer trabajé demasiado.'),
					('このケーキはおいしそうです。', 'このけーきはおいしそうです。', 'Esta tarta parece deliciosa.'),
					('雨が降りそうです。', 'あめがふりそうです。', 'Parece que va a llover.'),
					('明日は晴れると思います。', 'あしたははれるとおもいます。', 'Creo que mañana hará sol.'),
					('この文法は難しいと思います。', 'このぶんぽうはむずかしいとおもいます。', 'Creo que esta gramática es difícil.'),
					('寝る前に、本を読みます。', 'ねるまえに、ほんをよみます。', 'Antes de dormir, leo un libro.'),
					('食事の後で、薬を飲みます。', 'しょくじのあとで、くすりをのみます。', 'Después de la comida, tomo la medicina.'),
					('子供のとき、よく公園で遊びました。', 'こどものとき、よくこうえんであそびました。', 'Cuando era niño, jugaba a menudo en el parque.'),
					('分からないとき、先生に聞きます。', 'わからないとき、せんせいにききます。', 'Cuando no entiendo algo, pregunto al profesor.'),
					-- Quinta ampliación: contexto para el vocabulario nuevo.
					('病院は駅の近くにあります。', 'びょういんはえきのちかくにあります。', 'El hospital está cerca de la estación.'),
					('郵便局で手紙を送ります。', 'ゆうびんきょくでてがみをおくります。', 'Envío una carta en la oficina de correos.'),
					('交番で道を聞きます。', 'こうばんでみちをききます。', 'Pregunto el camino en el puesto de policía.'),
					('スーパーで肉と魚を買います。', 'すーぱーでにくとさかなをかいます。', 'Compro carne y pescado en el supermercado.'),
					('喫茶店でコーヒーを飲みます。', 'きっさてんでこーひーをのみます。', 'Bebo café en la cafetería.'),
					('ビルの上から町が見えます。', 'びるのうえからまちがみえます。', 'Desde lo alto del edificio se ve la ciudad.'),
					('頭が痛いです。', 'あたまがいたいです。', 'Me duele la cabeza.'),
					('足が痛いです。', 'あしがいたいです。', 'Me duelen los pies.'),
					('歯が痛いです。', 'はがいたいです。', 'Me duele un diente.'),
					('病気のとき、薬を飲みます。', 'びょうきのとき、くすりをのみます。', 'Cuando estoy enfermo, tomo medicina.'),
					('医者に聞きます。', 'いしゃにききます。', 'Pregunto al médico.'),
					('風邪で学校を休みます。', 'かぜでがっこうをやすみます。', 'Por un resfriado, falto a la escuela.'),
					('肉を食べます。', 'にくをたべます。', 'Como carne.'),
					('魚を焼きます。', 'さかなをやきます。', 'Aso pescado.'),
					('米と塩を買います。', 'こめとしおをかいます。', 'Compro arroz y sal.'),
					('弁当を作ります。', 'べんとうをつくります。', 'Preparo una fiambrera.'),
					('味噌汁を飲みます。', 'みそしるをのみます。', 'Tomo sopa de miso.'),
					('甘いお菓子が好きです。', 'あまいおかしがすきです。', 'Me gustan los dulces.'),
					('父は会社員です。', 'ちちはかいしゃいんです。', 'Mi padre es empleado de empresa.'),
					('今日は忙しいです。', 'きょうはいそがしいです。', 'Hoy estoy ocupado.'),
					('明日は暇です。', 'あしたはひまです。', 'Mañana estoy libre.'),
					('朝は早いです。', 'あさははやいです。', 'La mañana es temprana.'),
					('六時に帰ります。', 'ろくじにかえります。', 'Vuelvo a las seis.'),
					('留学生が来ます。', 'りゅうがくせいがきます。', 'Viene un estudiante extranjero.'),
					('宿題をします。', 'しゅくだいをします。', 'Hago los deberes.'),
					('先生に質問します。', 'せんせいにしつもんします。', 'Hago una pregunta al profesor.'),
					('漢字を覚えます。', 'かんじをおぼえます。', 'Memorizo kanji.'),
					('毎日、発音を練習します。', 'まいにち、はつおんをれんしゅうします。', 'Practico la pronunciación todos los días.'),
					('趣味は音楽です。', 'しゅみはおんがくです。', 'Mi afición es la música.'),
					('歌を歌います。', 'うたをうたいます。', 'Canto una canción.'),
					('ゲームをします。', 'げーむをします。', 'Juego a videojuegos.'),
					('テレビを見ます。', 'てれびをみます。', 'Veo la televisión.'),
					('パソコンを使います。', 'ぱそこんをつかいます。', 'Uso el ordenador.'),
					('メールを送ります。', 'めーるをおくります。', 'Envío un correo electrónico.')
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
					('の: posesión y pertenencia', '友達の車です。'),
					('へ: dirección', '毎日、学校へ行きます。'),
					('で: lugar de la acción', '図書館で勉強します。'),
					('で: lugar de la acción', '週末は家で寝ます。'),
					('と: y, con', 'パンと卵を買います。'),
					('が: marcar el sujeto', '友達が来ます。'),
					('ましょう: invitar', '一緒に映画を見ましょう。'),
					('を: marcar el objeto directo', '朝ごはんを食べます。'),
					('を: marcar el objeto directo', '公園を散歩します。'),
					('ます: presente cortés de los verbos', '毎日、学校へ行きます。'),
					('ます: presente cortés de los verbos', '図書館で勉強します。'),
					('ます: presente cortés de los verbos', 'パンと卵を買います。'),
					('ます: presente cortés de los verbos', '朝ごはんを食べます。'),
					('ます: presente cortés de los verbos', '公園を散歩します。'),
					('ます: presente cortés de los verbos', '週末は家で寝ます。'),
					('も: también', '私も学生です。'),
					('から: desde o porque', '朝から雨です。'),
					('まで: hasta', '駅まで歩きます。'),
					('が: pero', 'この本は古いですが、好きです。'),
					('ね y よ: partículas finales', '今日は寒いですね。'),
					('ね y よ: partículas finales', 'これは私の本ですよ。'),
					('これ, それ, あれ: demostrativos', 'これは何ですか。'),
					('これ, それ, あれ: demostrativos', 'あれは学校です。'),
					('います y あります: existencia', '公園に犬がいます。'),
					('います y あります: existencia', '机の上に本があります。'),
					('てください: pedir', '水を飲んでください。'),
					('ています: acción en curso', '今、本を読んでいます。'),
					('な: adjetivo + nombre', '静かな部屋です。'),
					('たい: querer hacer', '水が飲みたいです。'),
					('かった: pasado de los adjetivos い', '昨日は寒かったです。'),
					('です: afirmar con cortesía', 'この店は有名です。'),
					('に: tiempo y lugar', '毎朝、七時に起きます。'),
					('に: tiempo y lugar', '図書館は駅の近くにあります。'),
					('で: medio o herramienta', '電車で学校へ行きます。'),
					('を: recorrido', '公園を歩きます。'),
					('から...まで: desde...hasta', '朝から夜まで働きます。'),
					('より: comparación', 'この本はあの本より安いです。'),
					('だけ: solo', '水だけ飲みます。'),
					('ながら: mientras', '音楽を聞きながら勉強します。'),
					('てから: después de', '朝ごはんを食べてから、学校へ行きます。'),
					('ないでください: no hacer', 'ここで写真を撮らないでください。'),
					('ませんか: invitar', '一緒にお茶を飲みませんか。'),
					('ことがある: experiencia', '京都へ行ったことがあります。'),
					('つもり: intención', '来年、日本へ行くつもりです。'),
					('で: lugar de la acción', '東京で生まれました。'),
					-- Quinta ampliación: ejemplos de los puntos nuevos.
					('て: conectar acciones', '朝ごはんを食べて、学校へ行きます。'),
					('て: conectar acciones', '家に帰って、宿題をします。'),
					('てもいい: permiso', 'ここに座ってもいいですか。'),
					('てもいい: permiso', 'この辞書を使ってもいいですよ。'),
					('てはいけない: prohibición', 'ここで写真を撮ってはいけません。'),
					('てはいけない: prohibición', '授業中に話してはいけません。'),
					('なければならない: obligación', '明日は早く起きなければなりません。'),
					('なければならない: obligación', '毎日、漢字を練習しなければなりません。'),
					('ので: causa objetiva', '今日は寒いので、コートを着ます。'),
					('ので: causa objetiva', '雨が降っているので、家にいます。'),
					('のに: aunque', '一生懸命勉強したのに、試験は難しかったです。'),
					('のに: aunque', '薬を飲んだのに、まだ痛いです。'),
					('しか...ない: solo', '冷蔵庫に卵しかありません。'),
					('しか...ない: solo', '私は日本語しか話せません。'),
					('すぎる: demasiado', 'この料理は辛すぎます。'),
					('すぎる: demasiado', '昨日は働きすぎました。'),
					('そう: parece', 'このケーキはおいしそうです。'),
					('そう: parece', '雨が降りそうです。'),
					('と思う: creer que', '明日は晴れると思います。'),
					('と思う: creer que', 'この文法は難しいと思います。'),
					('前に y 後で: antes y después', '寝る前に、本を読みます。'),
					('前に y 後で: antes y después', '食事の後で、薬を飲みます。'),
					('とき: cuando', '子供のとき、よく公園で遊びました。'),
					('とき: cuando', '分からないとき、先生に聞きます。'),
					-- Los ejemplos de contexto también ilustran gramática ya vista.
					('に: tiempo y lugar', '病院は駅の近くにあります。'),
					('います y あります: existencia', '病院は駅の近くにあります。'),
					('で: lugar de la acción', '交番で道を聞きます。'),
					('で: lugar de la acción', 'スーパーで肉と魚を買います。'),
					('と: y, con', 'スーパーで肉と魚を買います。'),
					('で: lugar de la acción', '喫茶店でコーヒーを飲みます。'),
					('から: desde o porque', 'ビルの上から町が見えます。'),
					('とき: cuando', '病気のとき、薬を飲みます。'),
					('が: marcar el sujeto', '甘いお菓子が好きです。'),
					('を: marcar el objeto directo', '毎日、発音を練習します。'),
					('に: tiempo y lugar', '六時に帰ります。'),
					('を: marcar el objeto directo', 'テレビを見ます。'),
					('を: marcar el objeto directo', 'メールを送ります。')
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
					('車', '友達の車です。'),
					('学校', '毎日、学校へ行きます。'),
					('図書館', '図書館で勉強します。'),
					('パン', 'パンと卵を買います。'),
					('卵', 'パンと卵を買います。'),
					('友達', '友達が来ます。'),
					('映画', '一緒に映画を見ましょう。'),
					('朝ごはん', '朝ごはんを食べます。'),
					('公園', '公園を散歩します。'),
					('散歩する', '公園を散歩します。'),
					('週末', '週末は家で寝ます。'),
					('家', '週末は家で寝ます。'),
					('寝る', '週末は家で寝ます。'),
					('学生', '私も学生です。'),
					('雨', '朝から雨です。'),
					('駅', '駅まで歩きます。'),
					('歩く', '駅まで歩きます。'),
					('本', 'この本は古いですが、好きです。'),
					('古い', 'この本は古いですが、好きです。'),
					('好き', 'この本は古いですが、好きです。'),
					('寒い', '今日は寒いですね。'),
					('本', 'これは私の本ですよ。'),
					('私', 'これは私の本ですよ。'),
					('学校', 'あれは学校です。'),
					('公園', '公園に犬がいます。'),
					('犬', '公園に犬がいます。'),
					('上', '机の上に本があります。'),
					('本', '机の上に本があります。'),
					('水', '水を飲んでください。'),
					('飲む', '水を飲んでください。'),
					('今', '今、本を読んでいます。'),
					('本', '今、本を読んでいます。'),
					('読む', '今、本を読んでいます。'),
					('静か', '静かな部屋です。'),
					('部屋', '静かな部屋です。'),
					('水', '水が飲みたいです。'),
					('昨日', '昨日は寒かったです。'),
					('寒い', '昨日は寒かったです。'),
					('店', 'この店は有名です。'),
					('有名', 'この店は有名です。'),
					('毎朝', '毎朝、七時に起きます。'),
					('図書館', '図書館は駅の近くにあります。'),
					('駅', '図書館は駅の近くにあります。'),
					('電車', '電車で学校へ行きます。'),
					('学校', '電車で学校へ行きます。'),
					('公園', '公園を歩きます。'),
					('歩く', '公園を歩きます。'),
					('朝', '朝から夜まで働きます。'),
					('夜', '朝から夜まで働きます。'),
					('働く', '朝から夜まで働きます。'),
					('本', 'この本はあの本より安いです。'),
					('安い', 'この本はあの本より安いです。'),
					('水', '水だけ飲みます。'),
					('飲む', '水だけ飲みます。'),
					('音楽', '音楽を聞きながら勉強します。'),
					('聞く', '音楽を聞きながら勉強します。'),
					('勉強する', '音楽を聞きながら勉強します。'),
					('朝ごはん', '朝ごはんを食べてから、学校へ行きます。'),
					('食べる', '朝ごはんを食べてから、学校へ行きます。'),
					('写真', 'ここで写真を撮らないでください。'),
					('撮る', 'ここで写真を撮らないでください。'),
					('お茶', '一緒にお茶を飲みませんか。'),
					('飲む', '一緒にお茶を飲みませんか。'),
					('京都', '京都へ行ったことがあります。'),
					('行く', '京都へ行ったことがあります。'),
					('日本', '来年、日本へ行くつもりです。'),
					('行く', '来年、日本へ行くつもりです。'),
					('今朝', '今朝はパンと卵を食べました。'),
					('パン', '今朝はパンと卵を食べました。'),
					('卵', '今朝はパンと卵を食べました。'),
					('食べる', '今朝はパンと卵を食べました。'),
					('時計', 'この時計は新しいです。'),
					('新しい', 'この時計は新しいです。'),
					('大学生', '兄は大学生です。'),
					('小学生', '妹は小学生です。'),
					('新聞', '毎朝、新聞を読みます。'),
					('毎朝', '毎朝、新聞を読みます。'),
					('読む', '毎朝、新聞を読みます。'),
					('古本', '古本を買いました。'),
					('買う', '古本を買いました。'),
					('朝食', '朝食はパンです。'),
					('パン', '朝食はパンです。'),
					('昼食', '昼食は家で食べます。'),
					('家', '昼食は家で食べます。'),
					('食べる', '昼食は家で食べます。'),
					('夕食', '家族と夕食を食べます。'),
					('家族', '家族と夕食を食べます。'),
					('食べる', '家族と夕食を食べます。'),
					('店員', '店員に聞きます。'),
					('聞く', '店員に聞きます。'),
					('動物', '動物が好きです。'),
					('好き', '動物が好きです。'),
					('見物', '京都を見物しました。'),
					('京都', '京都を見物しました。'),
					('見学', '工場を見学しました。'),
					('見せる', '写真を見せてください。'),
					('写真', '写真を見せてください。'),
					('聞こえる', '音が聞こえます。'),
					('音', '音が聞こえます。'),
					('大人', '大人は二人です。'),
					('二人', '大人は二人です。'),
					('一人', '一人で行きます。'),
					('行く', '一人で行きます。'),
					('二人', '二人で行きます。'),
					('行く', '二人で行きます。'),
					('人口', 'この町の人口は多いです。'),
					('多い', 'この町の人口は多いです。'),
					('生まれる', '東京で生まれました。'),
					('東京', '東京で生まれました。'),
					('天気', '天気がいいです。'),
					('いい', '天気がいいです。'),
					('公園', '公園で遊びます。'),
					('遊ぶ', '公園で遊びます。'),
					('ベンチ', 'ベンチに座ります。'),
					('座る', 'ベンチに座ります。'),
					('辞書', '辞書を使います。'),
					('使う', '辞書を使います。'),
					('言葉', '言葉が分かります。'),
					('分かる', '言葉が分かります。'),
					('冬', '冬は寒いです。'),
					('寒い', '冬は寒いです。'),
					('春', '春が好きです。'),
					('好き', '春が好きです。'),
					('冷たい', '冷たい水を飲みます。'),
					('水', '冷たい水を飲みます。'),
					('飲む', '冷たい水を飲みます。'),
					('厚い', '厚い本を読みます。'),
					('本', '厚い本を読みます。'),
					('読む', '厚い本を読みます。'),
					('服', '新しい服を買います。'),
					('新しい', '新しい服を買います。'),
					('買う', '新しい服を買います。'),
					('着る', '服を着ます。'),
					('服', '服を着ます。'),
					('吹く', '風が吹きます。'),
					('風', '風が吹きます。'),
					('池', '公園に池があります。'),
					('公園', '公園に池があります。'),
					('気持ち', '気持ちがいいです。'),
					('いい', '気持ちがいいです。'),
					('中', '中に本があります。'),
					('本', '中に本があります。'),
					('一匹', '犬が一匹います。'),
					('犬', '犬が一匹います。'),
					('毎週', '毎週、図書館へ行きます。'),
					('図書館', '毎週、図書館へ行きます。'),
					('一日', '一日中、勉強しました。'),
					('日本人', '日本人の友達がいます。'),
					('友達', '日本人の友達がいます。'),
					('読み物', '読み物を読みます。'),
					('読む', '読み物を読みます。'),
					('見物', '見物は楽しいです。'),
					('楽しい', '見物は楽しいです。'),
					('時計', '時計を見ます。'),
					('見る', '時計を見ます。'),
					('生きる', '長く生きたいです。'),
					('春', '春が来ます。'),
					('来る', '春が来ます。'),
					('池', '池の近くを歩きます。'),
					('歩く', '池の近くを歩きます。'),
					-- Quinta ampliación: palabras nuevas en sus ejemplos.
					('朝ごはん', '朝ごはんを食べて、学校へ行きます。'),
					('食べる', '朝ごはんを食べて、学校へ行きます。'),
					('学校', '朝ごはんを食べて、学校へ行きます。'),
					('行く', '朝ごはんを食べて、学校へ行きます。'),
					('家', '家に帰って、宿題をします。'),
					('帰る', '家に帰って、宿題をします。'),
					('宿題', '家に帰って、宿題をします。'),
					('座る', 'ここに座ってもいいですか。'),
					('辞書', 'この辞書を使ってもいいですよ。'),
					('使う', 'この辞書を使ってもいいですよ。'),
					('写真', 'ここで写真を撮ってはいけません。'),
					('撮る', 'ここで写真を撮ってはいけません。'),
					('授業', '授業中に話してはいけません。'),
					('話す', '授業中に話してはいけません。'),
					('明日', '明日は早く起きなければなりません。'),
					('早い', '明日は早く起きなければなりません。'),
					('起きる', '明日は早く起きなければなりません。'),
					('毎日', '毎日、漢字を練習しなければなりません。'),
					('漢字', '毎日、漢字を練習しなければなりません。'),
					('練習', '毎日、漢字を練習しなければなりません。'),
					('今日', '今日は寒いので、コートを着ます。'),
					('寒い', '今日は寒いので、コートを着ます。'),
					('コート', '今日は寒いので、コートを着ます。'),
					('着る', '今日は寒いので、コートを着ます。'),
					('雨', '雨が降っているので、家にいます。'),
					('家', '雨が降っているので、家にいます。'),
					('勉強する', '一生懸命勉強したのに、試験は難しかったです。'),
					('試験', '一生懸命勉強したのに、試験は難しかったです。'),
					('難しい', '一生懸命勉強したのに、試験は難しかったです。'),
					('薬', '薬を飲んだのに、まだ痛いです。'),
					('飲む', '薬を飲んだのに、まだ痛いです。'),
					('痛い', '薬を飲んだのに、まだ痛いです。'),
					('卵', '冷蔵庫に卵しかありません。'),
					('日本語', '私は日本語しか話せません。'),
					('話す', '私は日本語しか話せません。'),
					('料理', 'この料理は辛すぎます。'),
					('辛い', 'この料理は辛すぎます。'),
					('働く', '昨日は働きすぎました。'),
					('おいしい', 'このケーキはおいしそうです。'),
					('雨', '雨が降りそうです。'),
					('明日', '明日は晴れると思います。'),
					('思う', '明日は晴れると思います。'),
					('文法', 'この文法は難しいと思います。'),
					('難しい', 'この文法は難しいと思います。'),
					('思う', 'この文法は難しいと思います。'),
					('寝る', '寝る前に、本を読みます。'),
					('本', '寝る前に、本を読みます。'),
					('読む', '寝る前に、本を読みます。'),
					('薬', '食事の後で、薬を飲みます。'),
					('飲む', '食事の後で、薬を飲みます。'),
					('子供', '子供のとき、よく公園で遊びました。'),
					('公園', '子供のとき、よく公園で遊びました。'),
					('遊ぶ', '子供のとき、よく公園で遊びました。'),
					('分かる', '分からないとき、先生に聞きます。'),
					('先生', '分からないとき、先生に聞きます。'),
					('聞く', '分からないとき、先生に聞きます。'),
					('病院', '病院は駅の近くにあります。'),
					('駅', '病院は駅の近くにあります。'),
					('郵便局', '郵便局で手紙を送ります。'),
					('送る', '郵便局で手紙を送ります。'),
					('交番', '交番で道を聞きます。'),
					('道', '交番で道を聞きます。'),
					('聞く', '交番で道を聞きます。'),
					('スーパー', 'スーパーで肉と魚を買います。'),
					('肉', 'スーパーで肉と魚を買います。'),
					('魚', 'スーパーで肉と魚を買います。'),
					('買う', 'スーパーで肉と魚を買います。'),
					('喫茶店', '喫茶店でコーヒーを飲みます。'),
					('飲む', '喫茶店でコーヒーを飲みます。'),
					('ビル', 'ビルの上から町が見えます。'),
					('上', 'ビルの上から町が見えます。'),
					('町', 'ビルの上から町が見えます。'),
					('見える', 'ビルの上から町が見えます。'),
					('頭', '頭が痛いです。'),
					('痛い', '頭が痛いです。'),
					('足', '足が痛いです。'),
					('痛い', '足が痛いです。'),
					('歯', '歯が痛いです。'),
					('痛い', '歯が痛いです。'),
					('病気', '病気のとき、薬を飲みます。'),
					('薬', '病気のとき、薬を飲みます。'),
					('飲む', '病気のとき、薬を飲みます。'),
					('医者', '医者に聞きます。'),
					('聞く', '医者に聞きます。'),
					('風邪', '風邪で学校を休みます。'),
					('学校', '風邪で学校を休みます。'),
					('休む', '風邪で学校を休みます。'),
					('肉', '肉を食べます。'),
					('食べる', '肉を食べます。'),
					('魚', '魚を焼きます。'),
					('米', '米と塩を買います。'),
					('塩', '米と塩を買います。'),
					('買う', '米と塩を買います。'),
					('弁当', '弁当を作ります。'),
					('作る', '弁当を作ります。'),
					('味噌汁', '味噌汁を飲みます。'),
					('飲む', '味噌汁を飲みます。'),
					('甘い', '甘いお菓子が好きです。'),
					('お菓子', '甘いお菓子が好きです。'),
					('好き', '甘いお菓子が好きです。'),
					('父', '父は会社員です。'),
					('会社員', '父は会社員です。'),
					('今日', '今日は忙しいです。'),
					('忙しい', '今日は忙しいです。'),
					('明日', '明日は暇です。'),
					('暇', '明日は暇です。'),
					('朝', '朝は早いです。'),
					('早い', '朝は早いです。'),
					('帰る', '六時に帰ります。'),
					('留学生', '留学生が来ます。'),
					('来る', '留学生が来ます。'),
					('宿題', '宿題をします。'),
					('先生', '先生に質問します。'),
					('質問', '先生に質問します。'),
					('漢字', '漢字を覚えます。'),
					('覚える', '漢字を覚えます。'),
					('毎日', '毎日、発音を練習します。'),
					('発音', '毎日、発音を練習します。'),
					('練習', '毎日、発音を練習します。'),
					('趣味', '趣味は音楽です。'),
					('音楽', '趣味は音楽です。'),
					('歌', '歌を歌います。'),
					('歌う', '歌を歌います。'),
					('ゲーム', 'ゲームをします。'),
					('テレビ', 'テレビを見ます。'),
					('見る', 'テレビを見ます。'),
					('パソコン', 'パソコンを使います。'),
					('使う', 'パソコンを使います。'),
					('メール', 'メールを送ります。'),
					('送る', 'メールを送ります。')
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
					('la-frase-japonesa', 'La frase japonesa', 6),
					('la-vida-diaria', 'La vida diaria', 7),
					('la-familia', 'La familia', 8),
					('el-tiempo', 'El tiempo', 9),
					('de-viaje', 'De viaje', 10),
					('la-ciudad', 'La ciudad', 11),
					('la-salud', 'La salud y el cuerpo', 12),
					('la-comida-japonesa', 'La comida japonesa', 13),
					('el-trabajo', 'El trabajo', 14),
					('los-estudios', 'Los estudios', 15),
					('los-hobbies', 'Los hobbies y la tecnología', 16)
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
					('la-frase-japonesa', 'vocabulary', '私', 10),
					('la-vida-diaria', 'vocabulary', '毎日', 1),
					('la-vida-diaria', 'vocabulary', '起きる', 2),
					('la-vida-diaria', 'vocabulary', '寝る', 3),
					('la-vida-diaria', 'vocabulary', '朝ごはん', 4),
					('la-vida-diaria', 'vocabulary', '図書館', 5),
					('la-vida-diaria', 'vocabulary', '公園', 6),
					('la-vida-diaria', 'vocabulary', '買い物', 7),
					('la-vida-diaria', 'vocabulary', '映画', 8),
					('la-vida-diaria', 'grammar', 'へ: dirección', 9),
					('la-vida-diaria', 'grammar', 'で: lugar de la acción', 10),
					('la-vida-diaria', 'grammar', 'と: y, con', 11),
					('la-vida-diaria', 'grammar', 'が: marcar el sujeto', 12),
					('la-vida-diaria', 'grammar', 'ましょう: invitar', 13),
					('la-familia', 'vocabulary', '家族', 1),
					('la-familia', 'vocabulary', '父', 2),
					('la-familia', 'vocabulary', '母', 3),
					('la-familia', 'vocabulary', '兄', 4),
					('la-familia', 'vocabulary', '姉', 5),
					('la-familia', 'vocabulary', '弟', 6),
					('la-familia', 'vocabulary', '妹', 7),
					('la-familia', 'vocabulary', '子供', 8),
					('la-familia', 'vocabulary', '両親', 9),
					('la-familia', 'vocabulary', '元気', 10),
					('la-familia', 'vocabulary', '働く', 11),
					('la-familia', 'vocabulary', '作る', 12),
					('la-familia', 'vocabulary', '料理', 13),
					('la-familia', 'vocabulary', '犬', 14),
					('la-familia', 'vocabulary', '猫', 15),
					('la-familia', 'grammar', 'も: también', 16),
					('la-familia', 'grammar', 'います y あります: existencia', 17),
					('el-tiempo', 'vocabulary', '雨', 1),
					('el-tiempo', 'vocabulary', '雪', 2),
					('el-tiempo', 'vocabulary', '晴れ', 3),
					('el-tiempo', 'vocabulary', '曇り', 4),
					('el-tiempo', 'vocabulary', '風', 5),
					('el-tiempo', 'vocabulary', '暑い', 6),
					('el-tiempo', 'vocabulary', '寒い', 7),
					('el-tiempo', 'vocabulary', '涼しい', 8),
					('el-tiempo', 'vocabulary', '暖かい', 9),
					('el-tiempo', 'vocabulary', '先週', 10),
					('el-tiempo', 'vocabulary', '来週', 11),
					('el-tiempo', 'vocabulary', '昨日', 12),
					('el-tiempo', 'vocabulary', '明日', 13),
					('el-tiempo', 'vocabulary', '午前', 14),
					('el-tiempo', 'vocabulary', '午後', 15),
					('el-tiempo', 'grammar', 'から: desde o porque', 16),
					('el-tiempo', 'grammar', 'まで: hasta', 17),
					('el-tiempo', 'vocabulary', 'コート', 18),
					('de-viaje', 'vocabulary', '旅行', 1),
					('de-viaje', 'vocabulary', '京都', 2),
					('de-viaje', 'vocabulary', '東京', 3),
					('de-viaje', 'vocabulary', '空港', 4),
					('de-viaje', 'vocabulary', '飛行機', 5),
					('de-viaje', 'vocabulary', '自転車', 6),
					('de-viaje', 'vocabulary', '道', 7),
					('de-viaje', 'vocabulary', '橋', 8),
					('de-viaje', 'vocabulary', '海', 9),
					('de-viaje', 'vocabulary', '写真', 10),
					('de-viaje', 'vocabulary', '寺', 11),
					('de-viaje', 'vocabulary', '上', 12),
					('de-viaje', 'vocabulary', '歩く', 13),
					('de-viaje', 'vocabulary', '見える', 14),
					('de-viaje', 'vocabulary', 'かかる', 15),
					('de-viaje', 'vocabulary', '撮る', 16),
					('de-viaje', 'grammar', 'これ, それ, あれ: demostrativos', 17),
					('de-viaje', 'grammar', 'ね y よ: partículas finales', 18),
					-- Quinta ampliación.
					('la-ciudad', 'vocabulary', '町', 1),
					('la-ciudad', 'vocabulary', '村', 2),
					('la-ciudad', 'vocabulary', '病院', 3),
					('la-ciudad', 'vocabulary', '銀行', 4),
					('la-ciudad', 'vocabulary', '郵便局', 5),
					('la-ciudad', 'vocabulary', '交番', 6),
					('la-ciudad', 'vocabulary', 'スーパー', 7),
					('la-ciudad', 'vocabulary', 'コンビニ', 8),
					('la-ciudad', 'vocabulary', 'レストラン', 9),
					('la-ciudad', 'vocabulary', '喫茶店', 10),
					('la-ciudad', 'vocabulary', 'ビル', 11),
					('la-ciudad', 'vocabulary', '建物', 12),
					('la-ciudad', 'vocabulary', '地図', 13),
					('la-ciudad', 'vocabulary', '港', 14),
					('la-ciudad', 'grammar', 'で: medio o herramienta', 15),
					('la-ciudad', 'grammar', 'から...まで: desde...hasta', 16),
					('la-salud', 'vocabulary', '体', 1),
					('la-salud', 'vocabulary', '頭', 2),
					('la-salud', 'vocabulary', '目', 3),
					('la-salud', 'vocabulary', '耳', 4),
					('la-salud', 'vocabulary', '口', 5),
					('la-salud', 'vocabulary', '手', 6),
					('la-salud', 'vocabulary', '足', 7),
					('la-salud', 'vocabulary', '歯', 8),
					('la-salud', 'vocabulary', '病気', 9),
					('la-salud', 'vocabulary', '薬', 10),
					('la-salud', 'vocabulary', '医者', 11),
					('la-salud', 'vocabulary', '痛い', 12),
					('la-salud', 'vocabulary', 'お腹', 13),
					('la-salud', 'vocabulary', '喉', 14),
					('la-salud', 'vocabulary', '風邪', 15),
					('la-salud', 'grammar', 'なければならない: obligación', 16),
					('la-salud', 'grammar', 'のに: aunque', 17),
					('la-salud', 'grammar', '前に y 後で: antes y después', 18),
					('la-comida-japonesa', 'vocabulary', '肉', 1),
					('la-comida-japonesa', 'vocabulary', '魚', 2),
					('la-comida-japonesa', 'vocabulary', '米', 3),
					('la-comida-japonesa', 'vocabulary', '塩', 4),
					('la-comida-japonesa', 'vocabulary', '砂糖', 5),
					('la-comida-japonesa', 'vocabulary', '醤油', 6),
					('la-comida-japonesa', 'vocabulary', '弁当', 7),
					('la-comida-japonesa', 'vocabulary', '味噌汁', 8),
					('la-comida-japonesa', 'vocabulary', '寿司', 9),
					('la-comida-japonesa', 'vocabulary', '天ぷら', 10),
					('la-comida-japonesa', 'vocabulary', 'お菓子', 11),
					('la-comida-japonesa', 'vocabulary', '甘い', 12),
					('la-comida-japonesa', 'vocabulary', '辛い', 13),
					('la-comida-japonesa', 'vocabulary', '苦い', 14),
					('la-comida-japonesa', 'vocabulary', '食堂', 15),
					('la-comida-japonesa', 'grammar', 'すぎる: demasiado', 16),
					('la-comida-japonesa', 'grammar', 'しか...ない: solo', 17),
					('el-trabajo', 'vocabulary', '会社員', 1),
					('el-trabajo', 'vocabulary', '忙しい', 2),
					('el-trabajo', 'vocabulary', '暇', 3),
					('el-trabajo', 'vocabulary', '早い', 4),
					('el-trabajo', 'vocabulary', '遅い', 5),
					('el-trabajo', 'vocabulary', '帰る', 6),
					('el-trabajo', 'vocabulary', '会社', 7),
					('el-trabajo', 'vocabulary', '仕事', 8),
					('el-trabajo', 'vocabulary', '働く', 9),
					('el-trabajo', 'grammar', 'て: conectar acciones', 10),
					('el-trabajo', 'grammar', 'ので: causa objetiva', 11),
					('los-estudios', 'vocabulary', '留学生', 1),
					('los-estudios', 'vocabulary', '授業', 2),
					('los-estudios', 'vocabulary', '宿題', 3),
					('los-estudios', 'vocabulary', '試験', 4),
					('los-estudios', 'vocabulary', '質問', 5),
					('los-estudios', 'vocabulary', '答える', 6),
					('los-estudios', 'vocabulary', '習う', 7),
					('los-estudios', 'vocabulary', '覚える', 8),
					('los-estudios', 'vocabulary', '忘れる', 9),
					('los-estudios', 'vocabulary', '練習', 10),
					('los-estudios', 'vocabulary', '意味', 11),
					('los-estudios', 'vocabulary', '文法', 12),
					('los-estudios', 'vocabulary', '発音', 13),
					('los-estudios', 'vocabulary', '漢字', 14),
					('los-estudios', 'vocabulary', '難しい', 15),
					('los-estudios', 'vocabulary', '思う', 16),
					('los-estudios', 'grammar', 'と思う: creer que', 17),
					('los-estudios', 'grammar', 'とき: cuando', 18),
					('los-hobbies', 'vocabulary', '趣味', 1),
					('los-hobbies', 'vocabulary', '歌う', 2),
					('los-hobbies', 'vocabulary', '描く', 3),
					('los-hobbies', 'vocabulary', '踊る', 4),
					('los-hobbies', 'vocabulary', '釣り', 5),
					('los-hobbies', 'vocabulary', 'ゲーム', 6),
					('los-hobbies', 'vocabulary', 'テレビ', 7),
					('los-hobbies', 'vocabulary', 'ラジオ', 8),
					('los-hobbies', 'vocabulary', 'パソコン', 9),
					('los-hobbies', 'vocabulary', '電話', 10),
					('los-hobbies', 'vocabulary', '携帯', 11),
					('los-hobbies', 'vocabulary', 'メール', 12),
					('los-hobbies', 'vocabulary', '運動', 13),
					('los-hobbies', 'vocabulary', '送る', 14),
					('los-hobbies', 'grammar', 'てもいい: permiso', 15),
					('los-hobbies', 'grammar', 'てはいけない: prohibición', 16),
					('los-hobbies', 'grammar', 'そう: parece', 17)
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
					('la-frase-japonesa', 1, 'multiple_choice', '¿Qué partícula marca el objeto directo?', 'grammar', 'を: marcar el objeto directo', null, null::jsonb),
					('la-vida-diaria', 1, 'multiple_choice', '¿Qué significa 毎日?', 'vocabulary', '毎日', null, null::jsonb),
					('la-vida-diaria', 2, 'multiple_choice', '¿Qué partícula indica dirección?', 'grammar', 'へ: dirección', null, null::jsonb),
					('la-vida-diaria', 3, 'text_input', 'Escribe en español el significado de 図書館.', 'vocabulary', '図書館', null, '{"accept": ["biblioteca", "la biblioteca"]}'::jsonb),
					('la-vida-diaria', 4, 'multiple_choice', '¿Qué significa 寝る?', 'vocabulary', '寝る', null, null::jsonb),
					('la-vida-diaria', 5, 'multiple_choice', '¿Qué partícula marca el lugar de la acción?', 'grammar', 'で: lugar de la acción', null, null::jsonb),
					('la-familia', 1, 'multiple_choice', '¿Qué significa 家族?', 'vocabulary', '家族', null, null::jsonb),
					('la-familia', 2, 'multiple_choice', '¿Qué partícula significa «también»?', 'grammar', 'も: también', null, null::jsonb),
					('la-familia', 3, 'text_input', 'Escribe en español el significado de 犬.', 'vocabulary', '犬', null, '{"accept":["perro","el perro"]}'::jsonb),
					('la-familia', 4, 'multiple_choice', '¿Qué significa 働く?', 'vocabulary', '働く', null, null::jsonb),
					('el-tiempo', 1, 'multiple_choice', '¿Qué significa 雨?', 'vocabulary', '雨', null, null::jsonb),
					('el-tiempo', 2, 'multiple_choice', '¿Qué partícula indica «desde»?', 'grammar', 'から: desde o porque', null, null::jsonb),
					('el-tiempo', 3, 'text_input', 'Escribe en español el significado de 寒い.', 'vocabulary', '寒い', null, '{"accept":["frío","frio","hace frío","hace frio"]}'::jsonb),
					('el-tiempo', 4, 'multiple_choice', '¿Qué significa 午後?', 'vocabulary', '午後', null, null::jsonb),
					('de-viaje', 1, 'multiple_choice', '¿Qué significa 旅行?', 'vocabulary', '旅行', null, null::jsonb),
					('de-viaje', 2, 'multiple_choice', '¿Qué partícula indica «hasta»?', 'grammar', 'まで: hasta', null, null::jsonb),
					('de-viaje', 3, 'text_input', 'Escribe en español el significado de 写真.', 'vocabulary', '写真', null, '{"accept":["foto","fotografía","fotografia","la foto"]}'::jsonb),
					('de-viaje', 4, 'multiple_choice', '¿Qué significa 橋?', 'vocabulary', '橋', null, null::jsonb),
					-- Quinta ampliación.
					('la-ciudad', 1, 'multiple_choice', '¿Qué significa 病院?', 'vocabulary', '病院', null, null::jsonb),
					('la-ciudad', 2, 'multiple_choice', '¿Qué significa 郵便局?', 'vocabulary', '郵便局', null, null::jsonb),
					('la-ciudad', 3, 'text_input', 'Escribe en español el significado de 地図.', 'vocabulary', '地図', null, '{"accept":["mapa","el mapa"]}'::jsonb),
					('la-ciudad', 4, 'multiple_choice', '¿Qué partícula indica el medio de transporte?', 'grammar', 'で: medio o herramienta', null, null::jsonb),
					('la-salud', 1, 'multiple_choice', '¿Qué significa 薬?', 'vocabulary', '薬', null, null::jsonb),
					('la-salud', 2, 'multiple_choice', '¿Qué significa 医者?', 'vocabulary', '医者', null, null::jsonb),
					('la-salud', 3, 'text_input', 'Escribe en español el significado de 頭.', 'vocabulary', '頭', null, '{"accept":["cabeza","la cabeza"]}'::jsonb),
					('la-salud', 4, 'multiple_choice', '¿Qué forma expresa obligación?', 'grammar', 'なければならない: obligación', null, null::jsonb),
					('la-comida-japonesa', 1, 'multiple_choice', '¿Qué significa 弁当?', 'vocabulary', '弁当', null, null::jsonb),
					('la-comida-japonesa', 2, 'multiple_choice', '¿Qué significa 甘い?', 'vocabulary', '甘い', null, null::jsonb),
					('la-comida-japonesa', 3, 'text_input', 'Escribe en español el significado de 魚.', 'vocabulary', '魚', null, '{"accept":["pescado","el pescado","pez"]}'::jsonb),
					('la-comida-japonesa', 4, 'multiple_choice', '¿Qué forma expresa «demasiado»?', 'grammar', 'すぎる: demasiado', null, null::jsonb),
					('el-trabajo', 1, 'multiple_choice', '¿Qué significa 会社員?', 'vocabulary', '会社員', null, null::jsonb),
					('el-trabajo', 2, 'multiple_choice', '¿Qué significa 忙しい?', 'vocabulary', '忙しい', null, null::jsonb),
					('el-trabajo', 3, 'text_input', 'Escribe en español el significado de 帰る.', 'vocabulary', '帰る', null, '{"accept":["volver","regresar","volver a casa","regresar a casa"]}'::jsonb),
					('el-trabajo', 4, 'multiple_choice', '¿Qué forma une dos acciones en orden?', 'grammar', 'て: conectar acciones', null, null::jsonb),
					('los-estudios', 1, 'multiple_choice', '¿Qué significa 宿題?', 'vocabulary', '宿題', null, null::jsonb),
					('los-estudios', 2, 'multiple_choice', '¿Qué significa 覚える?', 'vocabulary', '覚える', null, null::jsonb),
					('los-estudios', 3, 'text_input', 'Escribe en español el significado de 試験.', 'vocabulary', '試験', null, '{"accept":["examen","el examen","prueba"]}'::jsonb),
					('los-estudios', 4, 'multiple_choice', '¿Qué significa 漢字?', 'vocabulary', '漢字', null, null::jsonb),
					('los-hobbies', 1, 'multiple_choice', '¿Qué significa 趣味?', 'vocabulary', '趣味', null, null::jsonb),
					('los-hobbies', 2, 'multiple_choice', '¿Qué significa 電話?', 'vocabulary', '電話', null, null::jsonb),
					('los-hobbies', 3, 'text_input', 'Escribe en español el significado de 歌う.', 'vocabulary', '歌う', null, '{"accept":["cantar"]}'::jsonb),
					('los-hobbies', 4, 'multiple_choice', '¿Qué forma expresa permiso?', 'grammar', 'てもいい: permiso', null, null::jsonb)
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
					('la-frase-japonesa', 1, 4, 'に', false),
					('la-vida-diaria', 1, 1, 'cada día', true),
					('la-vida-diaria', 1, 2, 'cada semana', false),
					('la-vida-diaria', 1, 3, 'cada mes', false),
					('la-vida-diaria', 1, 4, 'cada año', false),
					('la-vida-diaria', 2, 1, 'へ', true),
					('la-vida-diaria', 2, 2, 'を', false),
					('la-vida-diaria', 2, 3, 'の', false),
					('la-vida-diaria', 2, 4, 'か', false),
					('la-vida-diaria', 4, 1, 'dormir', true),
					('la-vida-diaria', 4, 2, 'levantarse', false),
					('la-vida-diaria', 4, 3, 'comer', false),
					('la-vida-diaria', 4, 4, 'estudiar', false),
					('la-vida-diaria', 5, 1, 'で', true),
					('la-vida-diaria', 5, 2, 'へ', false),
					('la-vida-diaria', 5, 3, 'と', false),
					('la-vida-diaria', 5, 4, 'が', false),
					('la-familia', 1, 1, 'familia', true),
					('la-familia', 1, 2, 'casa', false),
					('la-familia', 1, 3, 'escuela', false),
					('la-familia', 1, 4, 'trabajo', false),
					('la-familia', 2, 1, 'も', true),
					('la-familia', 2, 2, 'は', false),
					('la-familia', 2, 3, 'を', false),
					('la-familia', 2, 4, 'に', false),
					('la-familia', 4, 1, 'trabajar', true),
					('la-familia', 4, 2, 'estudiar', false),
					('la-familia', 4, 3, 'comer', false),
					('la-familia', 4, 4, 'dormir', false),
					('el-tiempo', 1, 1, 'lluvia', true),
					('el-tiempo', 1, 2, 'nieve', false),
					('el-tiempo', 1, 3, 'viento', false),
					('el-tiempo', 1, 4, 'sol', false),
					('el-tiempo', 2, 1, 'から', true),
					('el-tiempo', 2, 2, 'まで', false),
					('el-tiempo', 2, 3, 'も', false),
					('el-tiempo', 2, 4, 'が', false),
					('el-tiempo', 4, 1, 'tarde (p.m.)', true),
					('el-tiempo', 4, 2, 'mañana (a.m.)', false),
					('el-tiempo', 4, 3, 'noche', false),
					('el-tiempo', 4, 4, 'mediodía', false),
					('de-viaje', 1, 1, 'viaje', true),
					('de-viaje', 1, 2, 'trabajo', false),
					('de-viaje', 1, 3, 'compra', false),
					('de-viaje', 1, 4, 'paseo', false),
					('de-viaje', 2, 1, 'まで', true),
					('de-viaje', 2, 2, 'から', false),
					('de-viaje', 2, 3, 'も', false),
					('de-viaje', 2, 4, 'が', false),
					('de-viaje', 4, 1, 'puente', true),
					('de-viaje', 4, 2, 'camino', false),
					('de-viaje', 4, 3, 'estación', false),
					('de-viaje', 4, 4, 'río', false),
					-- Quinta ampliación.
					('la-ciudad', 1, 1, 'hospital', true),
					('la-ciudad', 1, 2, 'banco', false),
					('la-ciudad', 1, 3, 'oficina de correos', false),
					('la-ciudad', 1, 4, 'tienda', false),
					('la-ciudad', 2, 1, 'oficina de correos', true),
					('la-ciudad', 2, 2, 'hospital', false),
					('la-ciudad', 2, 3, 'puesto de policía', false),
					('la-ciudad', 2, 4, 'supermercado', false),
					('la-ciudad', 4, 1, 'で', true),
					('la-ciudad', 4, 2, 'へ', false),
					('la-ciudad', 4, 3, 'を', false),
					('la-ciudad', 4, 4, 'から', false),
					('la-salud', 1, 1, 'medicina', true),
					('la-salud', 1, 2, 'agua', false),
					('la-salud', 1, 3, 'dolor', false),
					('la-salud', 1, 4, 'enfermedad', false),
					('la-salud', 2, 1, 'médico', true),
					('la-salud', 2, 2, 'profesor', false),
					('la-salud', 2, 3, 'estudiante', false),
					('la-salud', 2, 4, 'dependiente', false),
					('la-salud', 4, 1, 'なければなりません', true),
					('la-salud', 4, 2, 'てもいいです', false),
					('la-salud', 4, 3, 'てはいけません', false),
					('la-salud', 4, 4, 'そうです', false),
					('la-comida-japonesa', 1, 1, 'fiambrera', true),
					('la-comida-japonesa', 1, 2, 'sopa', false),
					('la-comida-japonesa', 1, 3, 'postre', false),
					('la-comida-japonesa', 1, 4, 'bebida', false),
					('la-comida-japonesa', 2, 1, 'dulce', true),
					('la-comida-japonesa', 2, 2, 'picante', false),
					('la-comida-japonesa', 2, 3, 'amargo', false),
					('la-comida-japonesa', 2, 4, 'salado', false),
					('la-comida-japonesa', 4, 1, 'すぎます', true),
					('la-comida-japonesa', 4, 2, 'そうです', false),
					('la-comida-japonesa', 4, 3, 'しか', false),
					('la-comida-japonesa', 4, 4, 'ので', false),
					('el-trabajo', 1, 1, 'empleado de empresa', true),
					('el-trabajo', 1, 2, 'estudiante', false),
					('el-trabajo', 1, 3, 'médico', false),
					('el-trabajo', 1, 4, 'profesor', false),
					('el-trabajo', 2, 1, 'ocupado', true),
					('el-trabajo', 2, 2, 'libre', false),
					('el-trabajo', 2, 3, 'temprano', false),
					('el-trabajo', 2, 4, 'tarde', false),
					('el-trabajo', 4, 1, 'la forma て', true),
					('el-trabajo', 4, 2, 'la forma ます', false),
					('el-trabajo', 4, 3, 'la forma ない', false),
					('el-trabajo', 4, 4, 'la forma た', false),
					('los-estudios', 1, 1, 'deberes', true),
					('los-estudios', 1, 2, 'examen', false),
					('los-estudios', 1, 3, 'clase', false),
					('los-estudios', 1, 4, 'pregunta', false),
					('los-estudios', 2, 1, 'memorizar', true),
					('los-estudios', 2, 2, 'olvidar', false),
					('los-estudios', 2, 3, 'enseñar', false),
					('los-estudios', 2, 4, 'responder', false),
					('los-estudios', 4, 1, 'kanji', true),
					('los-estudios', 4, 2, 'hiragana', false),
					('los-estudios', 4, 3, 'katakana', false),
					('los-estudios', 4, 4, 'romaji', false),
					('los-hobbies', 1, 1, 'afición', true),
					('los-hobbies', 1, 2, 'trabajo', false),
					('los-hobbies', 1, 3, 'deporte', false),
					('los-hobbies', 1, 4, 'música', false),
					('los-hobbies', 2, 1, 'teléfono', true),
					('los-hobbies', 2, 2, 'ordenador', false),
					('los-hobbies', 2, 3, 'televisión', false),
					('los-hobbies', 2, 4, 'radio', false),
					('los-hobbies', 4, 1, 'てもいいです', true),
					('los-hobbies', 4, 2, 'てはいけません', false),
					('los-hobbies', 4, 3, 'なければなりません', false),
					('los-hobbies', 4, 4, 'すぎます', false)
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

-- ===========================================================================
-- 7. Lectura graduada
-- ===========================================================================
--
-- Textos cortos con sus frases y los tokens de cada frase. Los textos y las
-- frases se actualizan por su clave natural (slug y orden), así que volver a
-- ejecutar el seed solo reescribe los tokens, que no contienen datos de usuario.
--
-- Cada token guarda lo que se ve (`surface`), su lectura para el furigana y su
-- significado. `learning_item_id` es opcional: las partículas y los signos no
-- son elementos de aprendizaje, pero sí necesitan explicación.
do $$
declare
	r record;
	v_text_id uuid;
	v_sentence_id uuid;
	v_item_id uuid;
begin
	-- Textos.
	for r in
		select *
			from (
				values
					('mi-dia', 'Mi día', 'Un día sencillo: levantarse, desayunar y estudiar.', 5, 1),
					('en-la-escuela', 'En la escuela', 'La rutina de una estudiante en la escuela.', 5, 2),
					('de-compras', 'De compras', 'Comprar comida en la tienda del barrio.', 5, 3),
					('el-fin-de-semana', 'El fin de semana', 'Un plan tranquilo para el sábado.', 5, 4),
					('mi-familia', 'Mi familia', 'Un texto sencillo sobre la familia y la rutina de casa. Unos 5 minutos.', 5, 5),
					('un-dia-de-lluvia', 'Un día de lluvia', 'Qué hacer en casa cuando llueve. Un texto de unos 5 minutos.', 5, 6),
					('viaje-a-kioto', 'Viaje a Kioto', 'Un viaje corto en tren, con templos y comida. Un texto de unos 5 minutos.', 5, 7),
					('el-desayuno', 'El desayuno', 'La primera comida del día en una casa japonesa.', 5, 8),
					('un-paseo-por-el-parque', 'Un paseo por el parque', 'Una mañana tranquila entre árboles, niños y perros.', 5, 9),
					('la-biblioteca', 'La biblioteca', 'Libros, diccionarios y palabras nuevas.', 5, 10),
					('el-invierno', 'El invierno', 'Ropa de abrigo, té caliente y noches estrelladas.', 5, 11)
			) as t(slug, title, description, jlpt_level, sort_order)
	loop
		insert into public.reading_texts (
			slug,
			title,
			description,
			jlpt_level,
			sort_order,
			published
		) values (
			r.slug,
			r.title,
			r.description,
			r.jlpt_level,
			r.sort_order,
			true
		)
		on conflict (slug) do update
			set title = excluded.title,
				description = excluded.description,
				jlpt_level = excluded.jlpt_level,
				sort_order = excluded.sort_order,
				published = excluded.published
		returning id into v_text_id;
	end loop;

	-- Frases. Al actualizar una frase se conserva su `id`, y con él las frases
	-- que el usuario haya guardado.
	for r in
		select *
			from (
				values
					('mi-dia', 1, '毎日、六時に起きます。', 'まいにち、ろくじにおきます。', 'Todos los días me levanto a las seis.'),
					('mi-dia', 2, '朝ごはんを食べます。', 'あさごはんをたべます。', 'Desayuno.'),
					('mi-dia', 3, 'それから、図書館で勉強します。', 'それから、としょかんでべんきょうします。', 'Después, estudio en la biblioteca.'),
					('mi-dia', 4, '夜は十一時に寝ます。', 'よるはじゅういちじにねます。', 'Por la noche duermo a las once.'),
					('en-la-escuela', 1, '私は学生です。', 'わたしはがくせいです。', 'Soy estudiante.'),
					('en-la-escuela', 2, '毎朝、学校へ行きます。', 'まいあさ、がっこうへいきます。', 'Cada mañana voy a la escuela.'),
					('en-la-escuela', 3, '学校で日本語を勉強します。', 'がっこうでにほんごをべんきょうします。', 'Estudio japonés en la escuela.'),
					('en-la-escuela', 4, '友達と話します。', 'ともだちとはなします。', 'Hablo con un amigo.'),
					('de-compras', 1, '今日、店へ買い物に行きます。', 'きょう、みせへかいものにいきます。', 'Hoy voy a la tienda a hacer la compra.'),
					('de-compras', 2, 'パンと卵と牛乳を買います。', 'ぱんとたまごとぎゅうにゅうをかいます。', 'Compro pan, huevos y leche.'),
					('de-compras', 3, '果物と野菜も買います。', 'くだものとやさいもかいます。', 'También compro fruta y verdura.'),
					('de-compras', 4, '店のパンはおいしいです。', 'みせのぱんはおいしいです。', 'El pan de la tienda está delicioso.'),
					('el-fin-de-semana', 1, '週末は公園を散歩します。', 'しゅうまつはこうえんをさんぽします。', 'El fin de semana paseo por el parque.'),
					('el-fin-de-semana', 2, 'それから、友達と映画を見ます。', 'それから、ともだちとえいがをみます。', 'Después veo una película con un amigo.'),
					('el-fin-de-semana', 3, '映画館の近くに安い店があります。', 'えいがかんのちかくにやすいみせがあります。', 'Cerca del cine hay una tienda barata.'),
					('el-fin-de-semana', 4, '一緒に昼ごはんを食べましょう。', 'いっしょにひるごはんをたべましょう。', 'Comamos juntos el almuerzo.'),
					('mi-familia', 1, '私の家族は四人です。', 'わたしのかぞくはよにんです。', 'Mi familia es de cuatro personas.'),
					('mi-familia', 2, '父と母と妹がいます。', 'ちちとははといもうとがいます。', 'Están mi padre, mi madre y mi hermana menor.'),
					('mi-familia', 3, '父は会社で働きます。', 'ちちはかいしゃではたらきます。', 'Mi padre trabaja en una empresa.'),
					('mi-familia', 4, '母は家で料理を作ります。', 'はははうちでりょうりをつくります。', 'Mi madre cocina en casa.'),
					('mi-familia', 5, '妹は学校で日本語を勉強します。', 'いもうとはがっこうでにほんごをべんきょうします。', 'Mi hermana estudia japonés en la escuela.'),
					('mi-familia', 6, '私は毎朝、犬と公園を散歩します。', 'わたしはまいあさ、いぬとこうえんをさんぽします。', 'Yo paseo al perro por el parque cada mañana.'),
					('mi-familia', 7, '犬の名前はモモです。', 'いぬのなまえはももです。', 'El perro se llama Momo.'),
					('mi-familia', 8, '家族はみんな元気です。', 'かぞくはみんなげんきです。', 'Toda la familia está bien.'),
					('mi-familia', 9, '日曜日は一緒に昼ごはんを食べます。', 'にちようびはいっしょにひるごはんをたべます。', 'Los domingos comemos juntos el almuerzo.'),
					('mi-familia', 10, '私は家族が好きです。', 'わたしはかぞくがすきです。', 'Me gusta mi familia.'),
					('un-dia-de-lluvia', 1, '今日は朝から雨です。', 'きょうはあさからあめです。', 'Hoy llueve desde la mañana.'),
					('un-dia-de-lluvia', 2, '外は少し寒いです。', 'そとはすこしさむいです。', 'Fuera hace un poco de frío.'),
					('un-dia-de-lluvia', 3, '私は家で本を読みます。', 'わたしはうちでほんをよみます。', 'Leo un libro en casa.'),
					('un-dia-de-lluvia', 4, '母は台所でお茶を作ります。', 'はははだいどころでおちゃをつくります。', 'Mi madre prepara té en la cocina.'),
					('un-dia-de-lluvia', 5, '妹は窓の外を見ます。', 'いもうとはまどのそとをみます。', 'Mi hermana mira por la ventana.'),
					('un-dia-de-lluvia', 6, '雨の音は静かです。', 'あめのおとはしずかです。', 'El sonido de la lluvia es tranquilo.'),
					('un-dia-de-lluvia', 7, '午後、雨が止みました。', 'ごご、あめがやみました。', 'Por la tarde, paró de llover.'),
					('un-dia-de-lluvia', 8, '私は犬と散歩します。', 'わたしはいぬとさんぽします。', 'Paseo con el perro.'),
					('un-dia-de-lluvia', 9, '公園の花はきれいです。', 'こうえんのはなはきれいです。', 'Las flores del parque son bonitas.'),
					('un-dia-de-lluvia', 10, '雨の日も好きです。', 'あめのひもすきです。', 'También me gustan los días de lluvia.'),
					('viaje-a-kioto', 1, '先週、家族と京都へ旅行に行きました。', 'せんしゅう、かぞくときょうとへりょこうにいきました。', 'La semana pasada fui de viaje a Kioto con mi familia.'),
					('viaje-a-kioto', 2, '京都まで電車で二時間かかりました。', 'きょうとまででんしゃでにじかんかかりました。', 'Hasta Kioto tardamos dos horas en tren.'),
					('viaje-a-kioto', 3, '駅はとてもにぎやかです。', 'えきはとてもにぎやかです。', 'La estación está muy animada.'),
					('viaje-a-kioto', 4, '古い寺と新しい店がたくさんあります。', 'ふるいでらとあたらしいみせがたくさんあります。', 'Hay muchos templos antiguos y tiendas nuevas.'),
					('viaje-a-kioto', 5, '私たちは写真をたくさん撮りました。', 'わたしたちはしゃしんをたくさんとりました。', 'Hicimos muchas fotos.'),
					('viaje-a-kioto', 6, 'お昼は京都で有名な料理を食べました。', 'おひるはきょうとでゆうめいなりょうりをたべました。', 'Al mediodía comimos una comida famosa de Kioto.'),
					('viaje-a-kioto', 7, '料理はとてもおいしかったです。', 'りょうりはとてもおいしかったです。', 'La comida estaba muy deliciosa.'),
					('viaje-a-kioto', 8, '午後は川の近くを歩きました。', 'ごごはかわのちかくをあるきました。', 'Por la tarde caminamos cerca del río.'),
					('viaje-a-kioto', 9, '橋の上から山が見えました。', 'はしのうえからやまがみえました。', 'Desde el puente se veían las montañas.'),
					('viaje-a-kioto', 10, 'また京都へ行きたいです。', 'またきょうとへいきたいです。', 'Quiero volver a ir a Kioto.'),
					('el-desayuno', 1, '毎朝、七時に起きます。', 'まいあさ、しちじにおきます。', 'Cada mañana me levanto a las siete.'),
					('el-desayuno', 2, '今朝はパンと卵を食べました。', 'けさはぱんとたまごをたべました。', 'Esta mañana comí pan y huevos.'),
					('el-desayuno', 3, 'それから、牛乳を飲みます。', 'それから、ぎゅうにゅうをのみます。', 'Después, bebo leche.'),
					('el-desayuno', 4, '母はお茶を飲みます。', 'はははおちゃをのみます。', 'Mi madre bebe té.'),
					('el-desayuno', 5, '朝ごはんはとてもおいしいです。', 'あさごはんはとてもおいしいです。', 'El desayuno está muy delicioso.'),
					('el-desayuno', 6, '私は朝ごはんが大好きです。', 'わたしはあさごはんがだいすきです。', 'Me encanta el desayuno.'),
					('un-paseo-por-el-parque', 1, '今日は天気がいいです。', 'きょうはてんきがいいです。', 'Hoy hace buen tiempo.'),
					('un-paseo-por-el-parque', 2, '私は公園へ散歩に行きます。', 'わたしはこうえんへさんぽにいきます。', 'Voy a pasear al parque.'),
					('un-paseo-por-el-parque', 3, '公園には木と花がたくさんあります。', 'こうえんにはきとはながたくさんあります。', 'En el parque hay muchos árboles y flores.'),
					('un-paseo-por-el-parque', 4, '子供たちが池の近くで遊んでいます。', 'こどもたちがいけのちかくであそんでいます。', 'Los niños juegan cerca del estanque.'),
					('un-paseo-por-el-parque', 5, '犬が一匹、橋の上を歩いています。', 'いぬがいっぴき、はしのうえをあるいています。', 'Un perro camina sobre el puente.'),
					('un-paseo-por-el-parque', 6, '私はベンチに座って、本を読みます。', 'わたしはベンチにすわって、ほんをよみます。', 'Me siento en un banco y leo un libro.'),
					('un-paseo-por-el-parque', 7, '静かな公園はとても気持ちがいいです。', 'しずかなこうえんはとてもきもちがいいです。', 'El parque tranquilo es muy agradable.'),
					('un-paseo-por-el-parque', 8, 'また来週、来たいです。', 'またらいしゅう、きたいです。', 'Quiero volver la semana que viene.'),
					('la-biblioteca', 1, '私は毎週、図書館へ行きます。', 'わたしはまいしゅう、としょかんへいきます。', 'Voy a la biblioteca cada semana.'),
					('la-biblioteca', 2, '図書館は駅の近くにあります。', 'としょかんはえきのちかくにあります。', 'La biblioteca está cerca de la estación.'),
					('la-biblioteca', 3, '中には本がたくさんあります。', 'なかにはほんがたくさんあります。', 'Dentro hay muchos libros.'),
					('la-biblioteca', 4, '私は日本語の本を読みます。', 'わたしはにほんごのほんをよみます。', 'Leo libros en japonés.'),
					('la-biblioteca', 5, '時々、辞書も使います。', 'ときどき、じしょもつかいます。', 'A veces también uso el diccionario.'),
					('la-biblioteca', 6, '分からない言葉は先生に聞きます。', 'わからないことばはせんせいにききます。', 'Las palabras que no entiendo las pregunto al profesor.'),
					('la-biblioteca', 7, '図書館で友達に会いました。', 'としょかんでともだちにあいました。', 'Me encontré con un amigo en la biblioteca.'),
					('la-biblioteca', 8, '来週もまた行きたいです。', 'らいしゅうもまたいきたいです。', 'La semana que viene quiero ir otra vez.'),
					('el-invierno', 1, '日本の冬は寒いです。', 'にほんのふゆはさむいです。', 'El invierno en Japón es frío.'),
					('el-invierno', 2, '朝はとても冷たい風が吹きます。', 'あさはとてもつめたいかぜがふきます。', 'Por la mañana sopla un viento muy frío.'),
					('el-invierno', 3, '私は厚い服を着ます。', 'わたしはあついふくをきます。', 'Me pongo ropa gruesa.'),
					('el-invierno', 4, 'それから、暖かいお茶を飲みます。', 'それから、あたたかいおちゃをのみます。', 'Después bebo té caliente.'),
					('el-invierno', 5, '雪の日は家で本を読みます。', 'ゆきのひはうちでほんをよみます。', 'Los días de nieve leo en casa.'),
					('el-invierno', 6, '夜は静かで、星がきれいです。', 'よるはしずかで、ほしがきれいです。', 'Por la noche todo está tranquilo y las estrellas son bonitas.'),
					('el-invierno', 7, '家族と一緒に晩ごはんを食べます。', 'かぞくといっしょにばんごはんをたべます。', 'Ceno junto con mi familia.'),
					('el-invierno', 8, '冬も好きですが、春はもっと好きです。', 'ふゆもすきですが、はるはもっとすきです。', 'También me gusta el invierno, pero la primavera me gusta más.')
			) as t(text_slug, sort_order, japanese_text, reading_text, spanish_translation)
	loop
		select id
			into v_text_id
			from public.reading_texts
			where slug = r.text_slug;

		insert into public.reading_sentences (
			reading_text_id,
			japanese_text,
			spanish_translation,
			reading_text,
			sort_order
		) values (
			v_text_id,
			r.japanese_text,
			r.spanish_translation,
			r.reading_text,
			r.sort_order
		)
		on conflict (reading_text_id, sort_order) do update
			set japanese_text = excluded.japanese_text,
				spanish_translation = excluded.spanish_translation,
				reading_text = excluded.reading_text
		returning id into v_sentence_id;

		-- Los tokens no tienen datos de usuario: se reemplazan enteros.
		delete from public.reading_tokens
			where sentence_id = v_sentence_id;
	end loop;

	-- Tokens. La suma de `surface` debe ser exactamente la frase.
	for r in
		select *
			from (
				values
					('mi-dia', 1, 1, '毎日', 'まいにち', 'cada día', 'vocabulary', '毎日'),
					('mi-dia', 1, 2, '、', null, null, null, null),
					('mi-dia', 1, 3, '六時', 'ろくじ', 'seis en punto', null, null),
					('mi-dia', 1, 4, 'に', 'に', 'partícula de tiempo', null, null),
					('mi-dia', 1, 5, '起きます', 'おきます', 'me levanto', 'vocabulary', '起きる'),
					('mi-dia', 1, 6, '。', null, null, null, null),
					('mi-dia', 2, 1, '朝ごはん', 'あさごはん', 'desayuno', 'vocabulary', '朝ごはん'),
					('mi-dia', 2, 2, 'を', 'を', 'partícula de objeto directo', 'grammar', 'を: marcar el objeto directo'),
					('mi-dia', 2, 3, '食べます', 'たべます', 'como', 'vocabulary', '食べる'),
					('mi-dia', 2, 4, '。', null, null, null, null),
					('mi-dia', 3, 1, 'それから', 'それから', 'después, luego', null, null),
					('mi-dia', 3, 2, '、', null, null, null, null),
					('mi-dia', 3, 3, '図書館', 'としょかん', 'biblioteca', 'vocabulary', '図書館'),
					('mi-dia', 3, 4, 'で', 'で', 'partícula de lugar', 'grammar', 'で: lugar de la acción'),
					('mi-dia', 3, 5, '勉強します', 'べんきょうします', 'estudio', 'vocabulary', '勉強する'),
					('mi-dia', 3, 6, '。', null, null, null, null),
					('mi-dia', 4, 1, '夜', 'よる', 'noche', 'vocabulary', '夜'),
					('mi-dia', 4, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('mi-dia', 4, 3, '十一時', 'じゅういちじ', 'once en punto', null, null),
					('mi-dia', 4, 4, 'に', 'に', 'partícula de tiempo', null, null),
					('mi-dia', 4, 5, '寝ます', 'ねます', 'duermo', 'vocabulary', '寝る'),
					('mi-dia', 4, 6, '。', null, null, null, null),
					('en-la-escuela', 1, 1, '私', 'わたし', 'yo', 'vocabulary', '私'),
					('en-la-escuela', 1, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('en-la-escuela', 1, 3, '学生', 'がくせい', 'estudiante', 'vocabulary', '学生'),
					('en-la-escuela', 1, 4, 'です', 'です', 'ser, estar (cortés)', 'grammar', 'です: afirmar con cortesía'),
					('en-la-escuela', 1, 5, '。', null, null, null, null),
					('en-la-escuela', 2, 1, '毎朝', 'まいあさ', 'cada mañana', null, null),
					('en-la-escuela', 2, 2, '、', null, null, null, null),
					('en-la-escuela', 2, 3, '学校', 'がっこう', 'escuela', 'vocabulary', '学校'),
					('en-la-escuela', 2, 4, 'へ', 'へ', 'partícula de dirección', 'grammar', 'へ: dirección'),
					('en-la-escuela', 2, 5, '行きます', 'いきます', 'voy', 'vocabulary', '行く'),
					('en-la-escuela', 2, 6, '。', null, null, null, null),
					('en-la-escuela', 3, 1, '学校', 'がっこう', 'escuela', 'vocabulary', '学校'),
					('en-la-escuela', 3, 2, 'で', 'で', 'partícula de lugar', 'grammar', 'で: lugar de la acción'),
					('en-la-escuela', 3, 3, '日本語', 'にほんご', 'japonés (idioma)', 'vocabulary', '日本語'),
					('en-la-escuela', 3, 4, 'を', 'を', 'partícula de objeto directo', 'grammar', 'を: marcar el objeto directo'),
					('en-la-escuela', 3, 5, '勉強します', 'べんきょうします', 'estudio', 'vocabulary', '勉強する'),
					('en-la-escuela', 3, 6, '。', null, null, null, null),
					('en-la-escuela', 4, 1, '友達', 'ともだち', 'amigo', 'vocabulary', '友達'),
					('en-la-escuela', 4, 2, 'と', 'と', 'partícula de compañía', 'grammar', 'と: y, con'),
					('en-la-escuela', 4, 3, '話します', 'はなします', 'hablo', 'vocabulary', '話す'),
					('en-la-escuela', 4, 4, '。', null, null, null, null),
					('de-compras', 1, 1, '今日', 'きょう', 'hoy', 'vocabulary', '今日'),
					('de-compras', 1, 2, '、', null, null, null, null),
					('de-compras', 1, 3, '店', 'みせ', 'tienda', 'vocabulary', '店'),
					('de-compras', 1, 4, 'へ', 'へ', 'partícula de dirección', 'grammar', 'へ: dirección'),
					('de-compras', 1, 5, '買い物', 'かいもの', 'compras', 'vocabulary', '買い物'),
					('de-compras', 1, 6, 'に', 'に', 'partícula de destino', null, null),
					('de-compras', 1, 7, '行きます', 'いきます', 'voy', 'vocabulary', '行く'),
					('de-compras', 1, 8, '。', null, null, null, null),
					('de-compras', 2, 1, 'パン', 'パン', 'pan', 'vocabulary', 'パン'),
					('de-compras', 2, 2, 'と', 'と', 'y (entre nombres)', 'grammar', 'と: y, con'),
					('de-compras', 2, 3, '卵', 'たまご', 'huevo', 'vocabulary', '卵'),
					('de-compras', 2, 4, 'と', 'と', 'y (entre nombres)', 'grammar', 'と: y, con'),
					('de-compras', 2, 5, '牛乳', 'ぎゅうにゅう', 'leche', 'vocabulary', '牛乳'),
					('de-compras', 2, 6, 'を', 'を', 'partícula de objeto directo', 'grammar', 'を: marcar el objeto directo'),
					('de-compras', 2, 7, '買います', 'かいます', 'compro', 'vocabulary', '買う'),
					('de-compras', 2, 8, '。', null, null, null, null),
					('de-compras', 3, 1, '果物', 'くだもの', 'fruta', 'vocabulary', '果物'),
					('de-compras', 3, 2, 'と', 'と', 'y (entre nombres)', 'grammar', 'と: y, con'),
					('de-compras', 3, 3, '野菜', 'やさい', 'verdura', 'vocabulary', '野菜'),
					('de-compras', 3, 4, 'も', 'も', 'partícula de «también»', null, null),
					('de-compras', 3, 5, '買います', 'かいます', 'compro', 'vocabulary', '買う'),
					('de-compras', 3, 6, '。', null, null, null, null),
					('de-compras', 4, 1, '店', 'みせ', 'tienda', 'vocabulary', '店'),
					('de-compras', 4, 2, 'の', 'の', 'partícula de pertenencia', 'grammar', 'の: posesión y pertenencia'),
					('de-compras', 4, 3, 'パン', 'パン', 'pan', 'vocabulary', 'パン'),
					('de-compras', 4, 4, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('de-compras', 4, 5, 'おいしい', 'おいしい', 'delicioso', 'vocabulary', 'おいしい'),
					('de-compras', 4, 6, 'です', 'です', 'ser, estar (cortés)', 'grammar', 'です: afirmar con cortesía'),
					('de-compras', 4, 7, '。', null, null, null, null),
					('el-fin-de-semana', 1, 1, '週末', 'しゅうまつ', 'fin de semana', 'vocabulary', '週末'),
					('el-fin-de-semana', 1, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('el-fin-de-semana', 1, 3, '公園', 'こうえん', 'parque', 'vocabulary', '公園'),
					('el-fin-de-semana', 1, 4, 'を', 'を', 'partícula de objeto directo', 'grammar', 'を: marcar el objeto directo'),
					('el-fin-de-semana', 1, 5, '散歩します', 'さんぽします', 'paseo', 'vocabulary', '散歩する'),
					('el-fin-de-semana', 1, 6, '。', null, null, null, null),
					('el-fin-de-semana', 2, 1, 'それから', 'それから', 'después, luego', null, null),
					('el-fin-de-semana', 2, 2, '、', null, null, null, null),
					('el-fin-de-semana', 2, 3, '友達', 'ともだち', 'amigo', 'vocabulary', '友達'),
					('el-fin-de-semana', 2, 4, 'と', 'と', 'partícula de compañía', 'grammar', 'と: y, con'),
					('el-fin-de-semana', 2, 5, '映画', 'えいが', 'película', 'vocabulary', '映画'),
					('el-fin-de-semana', 2, 6, 'を', 'を', 'partícula de objeto directo', 'grammar', 'を: marcar el objeto directo'),
					('el-fin-de-semana', 2, 7, '見ます', 'みます', 'veo', 'vocabulary', '見る'),
					('el-fin-de-semana', 2, 8, '。', null, null, null, null),
					('el-fin-de-semana', 3, 1, '映画館', 'えいがかん', 'cine', 'vocabulary', '映画館'),
					('el-fin-de-semana', 3, 2, 'の', 'の', 'partícula de pertenencia', 'grammar', 'の: posesión y pertenencia'),
					('el-fin-de-semana', 3, 3, '近く', 'ちかく', 'cerca', null, null),
					('el-fin-de-semana', 3, 4, 'に', 'に', 'partícula de lugar', null, null),
					('el-fin-de-semana', 3, 5, '安い', 'やすい', 'barato', 'vocabulary', '安い'),
					('el-fin-de-semana', 3, 6, '店', 'みせ', 'tienda', 'vocabulary', '店'),
					('el-fin-de-semana', 3, 7, 'が', 'が', 'partícula de sujeto', 'grammar', 'が: marcar el sujeto'),
					('el-fin-de-semana', 3, 8, 'あります', 'あります', 'hay', null, null),
					('el-fin-de-semana', 3, 9, '。', null, null, null, null),
					('el-fin-de-semana', 4, 1, '一緒に', 'いっしょに', 'juntos', null, null),
					('el-fin-de-semana', 4, 2, '昼ごはん', 'ひるごはん', 'almuerzo', 'vocabulary', '昼ごはん'),
					('el-fin-de-semana', 4, 3, 'を', 'を', 'partícula de objeto directo', 'grammar', 'を: marcar el objeto directo'),
					('el-fin-de-semana', 4, 4, '食べましょう', 'たべましょう', 'comamos', 'vocabulary', '食べる'),
					('el-fin-de-semana', 4, 5, '。', null, null, null, null),
					('mi-familia', 1, 1, '私', 'わたし', 'yo', 'vocabulary', '私'),
					('mi-familia', 1, 2, 'の', 'の', 'partícula de pertenencia', 'grammar', 'の: posesión y pertenencia'),
					('mi-familia', 1, 3, '家族', 'かぞく', 'familia', 'vocabulary', '家族'),
					('mi-familia', 1, 4, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('mi-familia', 1, 5, '四人', 'よにん', 'cuatro personas', null, null),
					('mi-familia', 1, 6, 'です', 'です', 'ser, estar (cortés)', 'grammar', 'です: afirmar con cortesía'),
					('mi-familia', 1, 7, '。', null, null, null, null),
					('mi-familia', 2, 1, '父', 'ちち', 'padre', 'vocabulary', '父'),
					('mi-familia', 2, 2, 'と', 'と', 'y (entre nombres)', 'grammar', 'と: y, con'),
					('mi-familia', 2, 3, '母', 'はは', 'madre', 'vocabulary', '母'),
					('mi-familia', 2, 4, 'と', 'と', 'y (entre nombres)', 'grammar', 'と: y, con'),
					('mi-familia', 2, 5, '妹', 'いもうと', 'hermana menor', 'vocabulary', '妹'),
					('mi-familia', 2, 6, 'が', 'が', 'partícula de sujeto', 'grammar', 'が: marcar el sujeto'),
					('mi-familia', 2, 7, 'います', 'います', 'hay (personas)', 'grammar', 'います y あります: existencia'),
					('mi-familia', 2, 8, '。', null, null, null, null),
					('mi-familia', 3, 1, '父', 'ちち', 'padre', 'vocabulary', '父'),
					('mi-familia', 3, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('mi-familia', 3, 3, '会社', 'かいしゃ', 'empresa', 'vocabulary', '会社'),
					('mi-familia', 3, 4, 'で', 'で', 'partícula de lugar', 'grammar', 'で: lugar de la acción'),
					('mi-familia', 3, 5, '働きます', 'はたらきます', 'trabajo', 'vocabulary', '働く'),
					('mi-familia', 3, 6, '。', null, null, null, null),
					('mi-familia', 4, 1, '母', 'はは', 'madre', 'vocabulary', '母'),
					('mi-familia', 4, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('mi-familia', 4, 3, '家', 'うち', 'casa', 'vocabulary', '家'),
					('mi-familia', 4, 4, 'で', 'で', 'partícula de lugar', 'grammar', 'で: lugar de la acción'),
					('mi-familia', 4, 5, '料理', 'りょうり', 'cocina, plato', 'vocabulary', '料理'),
					('mi-familia', 4, 6, 'を', 'を', 'partícula de objeto directo', 'grammar', 'を: marcar el objeto directo'),
					('mi-familia', 4, 7, '作ります', 'つくります', 'preparo, hago', 'vocabulary', '作る'),
					('mi-familia', 4, 8, '。', null, null, null, null),
					('mi-familia', 5, 1, '妹', 'いもうと', 'hermana menor', 'vocabulary', '妹'),
					('mi-familia', 5, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('mi-familia', 5, 3, '学校', 'がっこう', 'escuela', 'vocabulary', '学校'),
					('mi-familia', 5, 4, 'で', 'で', 'partícula de lugar', 'grammar', 'で: lugar de la acción'),
					('mi-familia', 5, 5, '日本語', 'にほんご', 'japonés (idioma)', 'vocabulary', '日本語'),
					('mi-familia', 5, 6, 'を', 'を', 'partícula de objeto directo', 'grammar', 'を: marcar el objeto directo'),
					('mi-familia', 5, 7, '勉強します', 'べんきょうします', 'estudio', 'vocabulary', '勉強する'),
					('mi-familia', 5, 8, '。', null, null, null, null),
					('mi-familia', 6, 1, '私', 'わたし', 'yo', 'vocabulary', '私'),
					('mi-familia', 6, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('mi-familia', 6, 3, '毎朝', 'まいあさ', 'cada mañana', null, null),
					('mi-familia', 6, 4, '、', null, null, null, null),
					('mi-familia', 6, 5, '犬', 'いぬ', 'perro', 'vocabulary', '犬'),
					('mi-familia', 6, 6, 'と', 'と', 'partícula de compañía', 'grammar', 'と: y, con'),
					('mi-familia', 6, 7, '公園', 'こうえん', 'parque', 'vocabulary', '公園'),
					('mi-familia', 6, 8, 'を', 'を', 'partícula de objeto directo', 'grammar', 'を: marcar el objeto directo'),
					('mi-familia', 6, 9, '散歩します', 'さんぽします', 'paseo', 'vocabulary', '散歩する'),
					('mi-familia', 6, 10, '。', null, null, null, null),
					('mi-familia', 7, 1, '犬', 'いぬ', 'perro', 'vocabulary', '犬'),
					('mi-familia', 7, 2, 'の', 'の', 'partícula de pertenencia', 'grammar', 'の: posesión y pertenencia'),
					('mi-familia', 7, 3, '名前', 'なまえ', 'nombre', 'vocabulary', '名前'),
					('mi-familia', 7, 4, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('mi-familia', 7, 5, 'モモ', 'もも', 'Momo (nombre)', null, null),
					('mi-familia', 7, 6, 'です', 'です', 'ser, estar (cortés)', 'grammar', 'です: afirmar con cortesía'),
					('mi-familia', 7, 7, '。', null, null, null, null),
					('mi-familia', 8, 1, '家族', 'かぞく', 'familia', 'vocabulary', '家族'),
					('mi-familia', 8, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('mi-familia', 8, 3, 'みんな', 'みんな', 'todos', null, null),
					('mi-familia', 8, 4, '元気', 'げんき', 'sano, enérgico', 'vocabulary', '元気'),
					('mi-familia', 8, 5, 'です', 'です', 'ser, estar (cortés)', 'grammar', 'です: afirmar con cortesía'),
					('mi-familia', 8, 6, '。', null, null, null, null),
					('mi-familia', 9, 1, '日曜日', 'にちようび', 'domingo', 'vocabulary', '日曜日'),
					('mi-familia', 9, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('mi-familia', 9, 3, '一緒に', 'いっしょに', 'juntos', null, null),
					('mi-familia', 9, 4, '昼ごはん', 'ひるごはん', 'almuerzo', 'vocabulary', '昼ごはん'),
					('mi-familia', 9, 5, 'を', 'を', 'partícula de objeto directo', 'grammar', 'を: marcar el objeto directo'),
					('mi-familia', 9, 6, '食べます', 'たべます', 'como', 'vocabulary', '食べる'),
					('mi-familia', 9, 7, '。', null, null, null, null),
					('mi-familia', 10, 1, '私', 'わたし', 'yo', 'vocabulary', '私'),
					('mi-familia', 10, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('mi-familia', 10, 3, '家族', 'かぞく', 'familia', 'vocabulary', '家族'),
					('mi-familia', 10, 4, 'が', 'が', 'partícula de sujeto', 'grammar', 'が: marcar el sujeto'),
					('mi-familia', 10, 5, '好き', 'すき', 'gustar', 'vocabulary', '好き'),
					('mi-familia', 10, 6, 'です', 'です', 'ser, estar (cortés)', 'grammar', 'です: afirmar con cortesía'),
					('mi-familia', 10, 7, '。', null, null, null, null),
					('un-dia-de-lluvia', 1, 1, '今日', 'きょう', 'hoy', 'vocabulary', '今日'),
					('un-dia-de-lluvia', 1, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('un-dia-de-lluvia', 1, 3, '朝', 'あさ', 'mañana (parte del día)', 'vocabulary', '朝'),
					('un-dia-de-lluvia', 1, 4, 'から', 'から', 'partícula de punto de partida', 'grammar', 'から: desde o porque'),
					('un-dia-de-lluvia', 1, 5, '雨', 'あめ', 'lluvia', 'vocabulary', '雨'),
					('un-dia-de-lluvia', 1, 6, 'です', 'です', 'ser, estar (cortés)', 'grammar', 'です: afirmar con cortesía'),
					('un-dia-de-lluvia', 1, 7, '。', null, null, null, null),
					('un-dia-de-lluvia', 2, 1, '外', 'そと', 'fuera', 'vocabulary', '外'),
					('un-dia-de-lluvia', 2, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('un-dia-de-lluvia', 2, 3, '少し', 'すこし', 'un poco', 'vocabulary', '少し'),
					('un-dia-de-lluvia', 2, 4, '寒い', 'さむい', 'frío', 'vocabulary', '寒い'),
					('un-dia-de-lluvia', 2, 5, 'です', 'です', 'ser, estar (cortés)', 'grammar', 'です: afirmar con cortesía'),
					('un-dia-de-lluvia', 2, 6, '。', null, null, null, null),
					('un-dia-de-lluvia', 3, 1, '私', 'わたし', 'yo', 'vocabulary', '私'),
					('un-dia-de-lluvia', 3, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('un-dia-de-lluvia', 3, 3, '家', 'うち', 'casa', 'vocabulary', '家'),
					('un-dia-de-lluvia', 3, 4, 'で', 'で', 'partícula de lugar', 'grammar', 'で: lugar de la acción'),
					('un-dia-de-lluvia', 3, 5, '本', 'ほん', 'libro', 'vocabulary', '本'),
					('un-dia-de-lluvia', 3, 6, 'を', 'を', 'partícula de objeto directo', 'grammar', 'を: marcar el objeto directo'),
					('un-dia-de-lluvia', 3, 7, '読みます', 'よみます', 'leo', 'vocabulary', '読む'),
					('un-dia-de-lluvia', 3, 8, '。', null, null, null, null),
					('un-dia-de-lluvia', 4, 1, '母', 'はは', 'madre', 'vocabulary', '母'),
					('un-dia-de-lluvia', 4, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('un-dia-de-lluvia', 4, 3, '台所', 'だいどころ', 'cocina', 'vocabulary', '台所'),
					('un-dia-de-lluvia', 4, 4, 'で', 'で', 'partícula de lugar', 'grammar', 'で: lugar de la acción'),
					('un-dia-de-lluvia', 4, 5, 'お茶', 'おちゃ', 'té', 'vocabulary', 'お茶'),
					('un-dia-de-lluvia', 4, 6, 'を', 'を', 'partícula de objeto directo', 'grammar', 'を: marcar el objeto directo'),
					('un-dia-de-lluvia', 4, 7, '作ります', 'つくります', 'preparo, hago', 'vocabulary', '作る'),
					('un-dia-de-lluvia', 4, 8, '。', null, null, null, null),
					('un-dia-de-lluvia', 5, 1, '妹', 'いもうと', 'hermana menor', 'vocabulary', '妹'),
					('un-dia-de-lluvia', 5, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('un-dia-de-lluvia', 5, 3, '窓', 'まど', 'ventana', 'vocabulary', '窓'),
					('un-dia-de-lluvia', 5, 4, 'の', 'の', 'partícula de pertenencia', 'grammar', 'の: posesión y pertenencia'),
					('un-dia-de-lluvia', 5, 5, '外', 'そと', 'fuera', 'vocabulary', '外'),
					('un-dia-de-lluvia', 5, 6, 'を', 'を', 'partícula de objeto directo', 'grammar', 'を: marcar el objeto directo'),
					('un-dia-de-lluvia', 5, 7, '見ます', 'みます', 'miro', 'vocabulary', '見る'),
					('un-dia-de-lluvia', 5, 8, '。', null, null, null, null),
					('un-dia-de-lluvia', 6, 1, '雨', 'あめ', 'lluvia', 'vocabulary', '雨'),
					('un-dia-de-lluvia', 6, 2, 'の', 'の', 'partícula de pertenencia', 'grammar', 'の: posesión y pertenencia'),
					('un-dia-de-lluvia', 6, 3, '音', 'おと', 'sonido', 'vocabulary', '音'),
					('un-dia-de-lluvia', 6, 4, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('un-dia-de-lluvia', 6, 5, '静か', 'しずか', 'tranquilo', 'vocabulary', '静か'),
					('un-dia-de-lluvia', 6, 6, 'です', 'です', 'ser, estar (cortés)', 'grammar', 'です: afirmar con cortesía'),
					('un-dia-de-lluvia', 6, 7, '。', null, null, null, null),
					('un-dia-de-lluvia', 7, 1, '午後', 'ごご', 'tarde (p.m.)', 'vocabulary', '午後'),
					('un-dia-de-lluvia', 7, 2, '、', null, null, null, null),
					('un-dia-de-lluvia', 7, 3, '雨', 'あめ', 'lluvia', 'vocabulary', '雨'),
					('un-dia-de-lluvia', 7, 4, 'が', 'が', 'partícula de sujeto', 'grammar', 'が: marcar el sujeto'),
					('un-dia-de-lluvia', 7, 5, '止みました', 'やみました', 'paró', 'vocabulary', '止む'),
					('un-dia-de-lluvia', 7, 6, '。', null, null, null, null),
					('un-dia-de-lluvia', 8, 1, '私', 'わたし', 'yo', 'vocabulary', '私'),
					('un-dia-de-lluvia', 8, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('un-dia-de-lluvia', 8, 3, '犬', 'いぬ', 'perro', 'vocabulary', '犬'),
					('un-dia-de-lluvia', 8, 4, 'と', 'と', 'partícula de compañía', 'grammar', 'と: y, con'),
					('un-dia-de-lluvia', 8, 5, '散歩します', 'さんぽします', 'paseo', 'vocabulary', '散歩する'),
					('un-dia-de-lluvia', 8, 6, '。', null, null, null, null),
					('un-dia-de-lluvia', 9, 1, '公園', 'こうえん', 'parque', 'vocabulary', '公園'),
					('un-dia-de-lluvia', 9, 2, 'の', 'の', 'partícula de pertenencia', 'grammar', 'の: posesión y pertenencia'),
					('un-dia-de-lluvia', 9, 3, '花', 'はな', 'flor', 'vocabulary', '花'),
					('un-dia-de-lluvia', 9, 4, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('un-dia-de-lluvia', 9, 5, 'きれい', 'きれい', 'bonito, limpio', 'vocabulary', 'きれい'),
					('un-dia-de-lluvia', 9, 6, 'です', 'です', 'ser, estar (cortés)', 'grammar', 'です: afirmar con cortesía'),
					('un-dia-de-lluvia', 9, 7, '。', null, null, null, null),
					('un-dia-de-lluvia', 10, 1, '雨', 'あめ', 'lluvia', 'vocabulary', '雨'),
					('un-dia-de-lluvia', 10, 2, 'の', 'の', 'partícula de pertenencia', 'grammar', 'の: posesión y pertenencia'),
					('un-dia-de-lluvia', 10, 3, '日', 'ひ', 'día', 'vocabulary', '日'),
					('un-dia-de-lluvia', 10, 4, 'も', 'も', 'partícula de «también»', 'grammar', 'も: también'),
					('un-dia-de-lluvia', 10, 5, '好き', 'すき', 'gustar', 'vocabulary', '好き'),
					('un-dia-de-lluvia', 10, 6, 'です', 'です', 'ser, estar (cortés)', 'grammar', 'です: afirmar con cortesía'),
					('un-dia-de-lluvia', 10, 7, '。', null, null, null, null),
					('viaje-a-kioto', 1, 1, '先週', 'せんしゅう', 'semana pasada', 'vocabulary', '先週'),
					('viaje-a-kioto', 1, 2, '、', null, null, null, null),
					('viaje-a-kioto', 1, 3, '家族', 'かぞく', 'familia', 'vocabulary', '家族'),
					('viaje-a-kioto', 1, 4, 'と', 'と', 'partícula de compañía', 'grammar', 'と: y, con'),
					('viaje-a-kioto', 1, 5, '京都', 'きょうと', 'Kioto', 'vocabulary', '京都'),
					('viaje-a-kioto', 1, 6, 'へ', 'へ', 'partícula de dirección', 'grammar', 'へ: dirección'),
					('viaje-a-kioto', 1, 7, '旅行', 'りょこう', 'viaje', 'vocabulary', '旅行'),
					('viaje-a-kioto', 1, 8, 'に', 'に', 'partícula de destino', null, null),
					('viaje-a-kioto', 1, 9, '行きました', 'いきました', 'fui', 'vocabulary', '行く'),
					('viaje-a-kioto', 1, 10, '。', null, null, null, null),
					('viaje-a-kioto', 2, 1, '京都', 'きょうと', 'Kioto', 'vocabulary', '京都'),
					('viaje-a-kioto', 2, 2, 'まで', 'まで', 'partícula de límite', 'grammar', 'まで: hasta'),
					('viaje-a-kioto', 2, 3, '電車', 'でんしゃ', 'tren', 'vocabulary', '電車'),
					('viaje-a-kioto', 2, 4, 'で', 'で', 'partícula de medio', null, null),
					('viaje-a-kioto', 2, 5, '二時間', 'にじかん', 'dos horas', null, null),
					('viaje-a-kioto', 2, 6, 'かかりました', 'かかりました', 'tardó', 'vocabulary', 'かかる'),
					('viaje-a-kioto', 2, 7, '。', null, null, null, null),
					('viaje-a-kioto', 3, 1, '駅', 'えき', 'estación', 'vocabulary', '駅'),
					('viaje-a-kioto', 3, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('viaje-a-kioto', 3, 3, 'とても', 'とても', 'muy', null, null),
					('viaje-a-kioto', 3, 4, 'にぎやか', 'にぎやか', 'animado', 'vocabulary', 'にぎやか'),
					('viaje-a-kioto', 3, 5, 'です', 'です', 'ser, estar (cortés)', 'grammar', 'です: afirmar con cortesía'),
					('viaje-a-kioto', 3, 6, '。', null, null, null, null),
					('viaje-a-kioto', 4, 1, '古い', 'ふるい', 'viejo', 'vocabulary', '古い'),
					('viaje-a-kioto', 4, 2, '寺', 'てら', 'templo', 'vocabulary', '寺'),
					('viaje-a-kioto', 4, 3, 'と', 'と', 'y (entre nombres)', 'grammar', 'と: y, con'),
					('viaje-a-kioto', 4, 4, '新しい', 'あたらしい', 'nuevo', 'vocabulary', '新しい'),
					('viaje-a-kioto', 4, 5, '店', 'みせ', 'tienda', 'vocabulary', '店'),
					('viaje-a-kioto', 4, 6, 'が', 'が', 'partícula de sujeto', 'grammar', 'が: marcar el sujeto'),
					('viaje-a-kioto', 4, 7, 'たくさん', 'たくさん', 'muchos', null, null),
					('viaje-a-kioto', 4, 8, 'あります', 'あります', 'hay (cosas)', 'grammar', 'います y あります: existencia'),
					('viaje-a-kioto', 4, 9, '。', null, null, null, null),
					('viaje-a-kioto', 5, 1, '私たち', 'わたしたち', 'nosotros', 'vocabulary', '私たち'),
					('viaje-a-kioto', 5, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('viaje-a-kioto', 5, 3, '写真', 'しゃしん', 'foto', 'vocabulary', '写真'),
					('viaje-a-kioto', 5, 4, 'を', 'を', 'partícula de objeto directo', 'grammar', 'を: marcar el objeto directo'),
					('viaje-a-kioto', 5, 5, 'たくさん', 'たくさん', 'muchos', null, null),
					('viaje-a-kioto', 5, 6, '撮りました', 'とりました', 'hicimos (fotos)', 'vocabulary', '撮る'),
					('viaje-a-kioto', 5, 7, '。', null, null, null, null),
					('viaje-a-kioto', 6, 1, 'お昼', 'おひる', 'mediodía', null, null),
					('viaje-a-kioto', 6, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('viaje-a-kioto', 6, 3, '京都', 'きょうと', 'Kioto', 'vocabulary', '京都'),
					('viaje-a-kioto', 6, 4, 'で', 'で', 'partícula de lugar', 'grammar', 'で: lugar de la acción'),
					('viaje-a-kioto', 6, 5, '有名', 'ゆうめい', 'famoso', 'vocabulary', '有名'),
					('viaje-a-kioto', 6, 6, 'な', 'な', 'une adjetivo y nombre', 'grammar', 'な: adjetivo + nombre'),
					('viaje-a-kioto', 6, 7, '料理', 'りょうり', 'cocina, plato', 'vocabulary', '料理'),
					('viaje-a-kioto', 6, 8, 'を', 'を', 'partícula de objeto directo', 'grammar', 'を: marcar el objeto directo'),
					('viaje-a-kioto', 6, 9, '食べました', 'たべました', 'comimos', 'vocabulary', '食べる'),
					('viaje-a-kioto', 6, 10, '。', null, null, null, null),
					('viaje-a-kioto', 7, 1, '料理', 'りょうり', 'cocina, plato', 'vocabulary', '料理'),
					('viaje-a-kioto', 7, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('viaje-a-kioto', 7, 3, 'とても', 'とても', 'muy', null, null),
					('viaje-a-kioto', 7, 4, 'おいしかった', 'おいしかった', 'estaba delicioso', 'vocabulary', 'おいしい'),
					('viaje-a-kioto', 7, 5, 'です', 'です', 'ser, estar (cortés)', 'grammar', 'です: afirmar con cortesía'),
					('viaje-a-kioto', 7, 6, '。', null, null, null, null),
					('viaje-a-kioto', 8, 1, '午後', 'ごご', 'tarde (p.m.)', 'vocabulary', '午後'),
					('viaje-a-kioto', 8, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('viaje-a-kioto', 8, 3, '川', 'かわ', 'río', 'vocabulary', '川'),
					('viaje-a-kioto', 8, 4, 'の', 'の', 'partícula de pertenencia', 'grammar', 'の: posesión y pertenencia'),
					('viaje-a-kioto', 8, 5, '近く', 'ちかく', 'cerca', null, null),
					('viaje-a-kioto', 8, 6, 'を', 'を', 'partícula de objeto directo', 'grammar', 'を: marcar el objeto directo'),
					('viaje-a-kioto', 8, 7, '歩きました', 'あるきました', 'caminamos', 'vocabulary', '歩く'),
					('viaje-a-kioto', 8, 8, '。', null, null, null, null),
					('viaje-a-kioto', 9, 1, '橋', 'はし', 'puente', 'vocabulary', '橋'),
					('viaje-a-kioto', 9, 2, 'の', 'の', 'partícula de pertenencia', 'grammar', 'の: posesión y pertenencia'),
					('viaje-a-kioto', 9, 3, '上', 'うえ', 'arriba', 'vocabulary', '上'),
					('viaje-a-kioto', 9, 4, 'から', 'から', 'partícula de punto de partida', 'grammar', 'から: desde o porque'),
					('viaje-a-kioto', 9, 5, '山', 'やま', 'montaña', 'vocabulary', '山'),
					('viaje-a-kioto', 9, 6, 'が', 'が', 'partícula de sujeto', 'grammar', 'が: marcar el sujeto'),
					('viaje-a-kioto', 9, 7, '見えました', 'みえました', 'se veía', 'vocabulary', '見える'),
					('viaje-a-kioto', 9, 8, '。', null, null, null, null),
					('viaje-a-kioto', 10, 1, 'また', 'また', 'otra vez', null, null),
					('viaje-a-kioto', 10, 2, '京都', 'きょうと', 'Kioto', 'vocabulary', '京都'),
					('viaje-a-kioto', 10, 3, 'へ', 'へ', 'partícula de dirección', 'grammar', 'へ: dirección'),
					('viaje-a-kioto', 10, 4, '行きたい', 'いきたい', 'quiero ir', 'grammar', 'たい: querer hacer'),
					('viaje-a-kioto', 10, 5, 'です', 'です', 'ser, estar (cortés)', 'grammar', 'です: afirmar con cortesía'),
					('viaje-a-kioto', 10, 6, '。', null, null, null, null),
					('el-desayuno', 1, 1, '毎朝', 'まいあさ', 'cada mañana', 'vocabulary', '毎朝'),
					('el-desayuno', 1, 2, '、', null, null, null, null),
					('el-desayuno', 1, 3, '七時', 'しちじ', 'siete en punto', null, null),
					('el-desayuno', 1, 4, 'に', 'に', 'partícula de tiempo', 'grammar', 'に: tiempo y lugar'),
					('el-desayuno', 1, 5, '起きます', 'おきます', 'me levanto', 'vocabulary', '起きる'),
					('el-desayuno', 1, 6, '。', null, null, null, null),
					('el-desayuno', 2, 1, '今朝', 'けさ', 'esta mañana', 'vocabulary', '今朝'),
					('el-desayuno', 2, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('el-desayuno', 2, 3, 'パン', 'パン', 'pan', 'vocabulary', 'パン'),
					('el-desayuno', 2, 4, 'と', 'と', 'y (entre nombres)', 'grammar', 'と: y, con'),
					('el-desayuno', 2, 5, '卵', 'たまご', 'huevo', 'vocabulary', '卵'),
					('el-desayuno', 2, 6, 'を', 'を', 'partícula de objeto directo', 'grammar', 'を: marcar el objeto directo'),
					('el-desayuno', 2, 7, '食べました', 'たべました', 'comí', 'vocabulary', '食べる'),
					('el-desayuno', 2, 8, '。', null, null, null, null),
					('el-desayuno', 3, 1, 'それから', 'それから', 'después, luego', null, null),
					('el-desayuno', 3, 2, '、', null, null, null, null),
					('el-desayuno', 3, 3, '牛乳', 'ぎゅうにゅう', 'leche', 'vocabulary', '牛乳'),
					('el-desayuno', 3, 4, 'を', 'を', 'partícula de objeto directo', 'grammar', 'を: marcar el objeto directo'),
					('el-desayuno', 3, 5, '飲みます', 'のみます', 'bebo', 'vocabulary', '飲む'),
					('el-desayuno', 3, 6, '。', null, null, null, null),
					('el-desayuno', 4, 1, '母', 'はは', 'madre', 'vocabulary', '母'),
					('el-desayuno', 4, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('el-desayuno', 4, 3, 'お茶', 'おちゃ', 'té', 'vocabulary', 'お茶'),
					('el-desayuno', 4, 4, 'を', 'を', 'partícula de objeto directo', 'grammar', 'を: marcar el objeto directo'),
					('el-desayuno', 4, 5, '飲みます', 'のみます', 'bebe', 'vocabulary', '飲む'),
					('el-desayuno', 4, 6, '。', null, null, null, null),
					('el-desayuno', 5, 1, '朝ごはん', 'あさごはん', 'desayuno', 'vocabulary', '朝ごはん'),
					('el-desayuno', 5, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('el-desayuno', 5, 3, 'とても', 'とても', 'muy', null, null),
					('el-desayuno', 5, 4, 'おいしい', 'おいしい', 'delicioso', 'vocabulary', 'おいしい'),
					('el-desayuno', 5, 5, 'です', 'です', 'ser, estar (cortés)', 'grammar', 'です: afirmar con cortesía'),
					('el-desayuno', 5, 6, '。', null, null, null, null),
					('el-desayuno', 6, 1, '私', 'わたし', 'yo', 'vocabulary', '私'),
					('el-desayuno', 6, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('el-desayuno', 6, 3, '朝ごはん', 'あさごはん', 'desayuno', 'vocabulary', '朝ごはん'),
					('el-desayuno', 6, 4, 'が', 'が', 'partícula de sujeto', 'grammar', 'が: marcar el sujeto'),
					('el-desayuno', 6, 5, '大好き', 'だいすき', 'encantar', 'vocabulary', '大好き'),
					('el-desayuno', 6, 6, 'です', 'です', 'ser, estar (cortés)', 'grammar', 'です: afirmar con cortesía'),
					('el-desayuno', 6, 7, '。', null, null, null, null),
					('un-paseo-por-el-parque', 1, 1, '今日', 'きょう', 'hoy', 'vocabulary', '今日'),
					('un-paseo-por-el-parque', 1, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('un-paseo-por-el-parque', 1, 3, '天気', 'てんき', 'tiempo (clima)', 'vocabulary', '天気'),
					('un-paseo-por-el-parque', 1, 4, 'が', 'が', 'partícula de sujeto', 'grammar', 'が: marcar el sujeto'),
					('un-paseo-por-el-parque', 1, 5, 'いい', 'いい', 'bueno', 'vocabulary', 'いい'),
					('un-paseo-por-el-parque', 1, 6, 'です', 'です', 'ser, estar (cortés)', 'grammar', 'です: afirmar con cortesía'),
					('un-paseo-por-el-parque', 1, 7, '。', null, null, null, null),
					('un-paseo-por-el-parque', 2, 1, '私', 'わたし', 'yo', 'vocabulary', '私'),
					('un-paseo-por-el-parque', 2, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('un-paseo-por-el-parque', 2, 3, '公園', 'こうえん', 'parque', 'vocabulary', '公園'),
					('un-paseo-por-el-parque', 2, 4, 'へ', 'へ', 'partícula de dirección', 'grammar', 'へ: dirección'),
					('un-paseo-por-el-parque', 2, 5, '散歩', 'さんぽ', 'paseo', 'vocabulary', '散歩する'),
					('un-paseo-por-el-parque', 2, 6, 'に', 'に', 'partícula de propósito', null, null),
					('un-paseo-por-el-parque', 2, 7, '行きます', 'いきます', 'voy', 'vocabulary', '行く'),
					('un-paseo-por-el-parque', 2, 8, '。', null, null, null, null),
					('un-paseo-por-el-parque', 3, 1, '公園', 'こうえん', 'parque', 'vocabulary', '公園'),
					('un-paseo-por-el-parque', 3, 2, 'に', 'に', 'partícula de lugar', 'grammar', 'に: tiempo y lugar'),
					('un-paseo-por-el-parque', 3, 3, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('un-paseo-por-el-parque', 3, 4, '木', 'き', 'árbol', 'vocabulary', '木'),
					('un-paseo-por-el-parque', 3, 5, 'と', 'と', 'y (entre nombres)', 'grammar', 'と: y, con'),
					('un-paseo-por-el-parque', 3, 6, '花', 'はな', 'flor', 'vocabulary', '花'),
					('un-paseo-por-el-parque', 3, 7, 'が', 'が', 'partícula de sujeto', 'grammar', 'が: marcar el sujeto'),
					('un-paseo-por-el-parque', 3, 8, 'たくさん', 'たくさん', 'muchos', null, null),
					('un-paseo-por-el-parque', 3, 9, 'あります', 'あります', 'hay (cosas)', 'grammar', 'います y あります: existencia'),
					('un-paseo-por-el-parque', 3, 10, '。', null, null, null, null),
					('un-paseo-por-el-parque', 4, 1, '子供たち', 'こどもたち', 'los niños', 'vocabulary', '子供'),
					('un-paseo-por-el-parque', 4, 2, 'が', 'が', 'partícula de sujeto', 'grammar', 'が: marcar el sujeto'),
					('un-paseo-por-el-parque', 4, 3, '池', 'いけ', 'estanque', 'vocabulary', '池'),
					('un-paseo-por-el-parque', 4, 4, 'の', 'の', 'partícula de pertenencia', 'grammar', 'の: posesión y pertenencia'),
					('un-paseo-por-el-parque', 4, 5, '近く', 'ちかく', 'cerca', null, null),
					('un-paseo-por-el-parque', 4, 6, 'で', 'で', 'partícula de lugar', 'grammar', 'で: lugar de la acción'),
					('un-paseo-por-el-parque', 4, 7, '遊んでいます', 'あそんでいます', 'están jugando', 'vocabulary', '遊ぶ'),
					('un-paseo-por-el-parque', 4, 8, '。', null, null, null, null),
					('un-paseo-por-el-parque', 5, 1, '犬', 'いぬ', 'perro', 'vocabulary', '犬'),
					('un-paseo-por-el-parque', 5, 2, 'が', 'が', 'partícula de sujeto', 'grammar', 'が: marcar el sujeto'),
					('un-paseo-por-el-parque', 5, 3, '一匹', 'いっぴき', 'un animal pequeño', 'vocabulary', '一匹'),
					('un-paseo-por-el-parque', 5, 4, '、', null, null, null, null),
					('un-paseo-por-el-parque', 5, 5, '橋', 'はし', 'puente', 'vocabulary', '橋'),
					('un-paseo-por-el-parque', 5, 6, 'の', 'の', 'partícula de pertenencia', 'grammar', 'の: posesión y pertenencia'),
					('un-paseo-por-el-parque', 5, 7, '上', 'うえ', 'arriba', 'vocabulary', '上'),
					('un-paseo-por-el-parque', 5, 8, 'を', 'を', 'partícula de recorrido', 'grammar', 'を: recorrido'),
					('un-paseo-por-el-parque', 5, 9, '歩いています', 'あるいています', 'está caminando', 'vocabulary', '歩く'),
					('un-paseo-por-el-parque', 5, 10, '。', null, null, null, null),
					('un-paseo-por-el-parque', 6, 1, '私', 'わたし', 'yo', 'vocabulary', '私'),
					('un-paseo-por-el-parque', 6, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('un-paseo-por-el-parque', 6, 3, 'ベンチ', 'ベンチ', 'banco (asiento)', 'vocabulary', 'ベンチ'),
					('un-paseo-por-el-parque', 6, 4, 'に', 'に', 'partícula de lugar', null, null),
					('un-paseo-por-el-parque', 6, 5, '座って', 'すわって', 'me siento', 'vocabulary', '座る'),
					('un-paseo-por-el-parque', 6, 6, '、', null, null, null, null),
					('un-paseo-por-el-parque', 6, 7, '本', 'ほん', 'libro', 'vocabulary', '本'),
					('un-paseo-por-el-parque', 6, 8, 'を', 'を', 'partícula de objeto directo', 'grammar', 'を: marcar el objeto directo'),
					('un-paseo-por-el-parque', 6, 9, '読みます', 'よみます', 'leo', 'vocabulary', '読む'),
					('un-paseo-por-el-parque', 6, 10, '。', null, null, null, null),
					('un-paseo-por-el-parque', 7, 1, '静か', 'しずか', 'tranquilo', 'vocabulary', '静か'),
					('un-paseo-por-el-parque', 7, 2, 'な', 'な', 'une adjetivo y nombre', 'grammar', 'な: adjetivo + nombre'),
					('un-paseo-por-el-parque', 7, 3, '公園', 'こうえん', 'parque', 'vocabulary', '公園'),
					('un-paseo-por-el-parque', 7, 4, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('un-paseo-por-el-parque', 7, 5, 'とても', 'とても', 'muy', null, null),
					('un-paseo-por-el-parque', 7, 6, '気持ち', 'きもち', 'sensación, ánimo', 'vocabulary', '気持ち'),
					('un-paseo-por-el-parque', 7, 7, 'が', 'が', 'partícula de sujeto', 'grammar', 'が: marcar el sujeto'),
					('un-paseo-por-el-parque', 7, 8, 'いい', 'いい', 'bueno', 'vocabulary', 'いい'),
					('un-paseo-por-el-parque', 7, 9, 'です', 'です', 'ser, estar (cortés)', 'grammar', 'です: afirmar con cortesía'),
					('un-paseo-por-el-parque', 7, 10, '。', null, null, null, null),
					('un-paseo-por-el-parque', 8, 1, 'また', 'また', 'otra vez', null, null),
					('un-paseo-por-el-parque', 8, 2, '来週', 'らいしゅう', 'semana que viene', 'vocabulary', '来週'),
					('un-paseo-por-el-parque', 8, 3, '、', null, null, null, null),
					('un-paseo-por-el-parque', 8, 4, '来たい', 'きたい', 'quiero venir', 'grammar', 'たい: querer hacer'),
					('un-paseo-por-el-parque', 8, 5, 'です', 'です', 'ser, estar (cortés)', 'grammar', 'です: afirmar con cortesía'),
					('un-paseo-por-el-parque', 8, 6, '。', null, null, null, null),
					('la-biblioteca', 1, 1, '私', 'わたし', 'yo', 'vocabulary', '私'),
					('la-biblioteca', 1, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('la-biblioteca', 1, 3, '毎週', 'まいしゅう', 'cada semana', 'vocabulary', '毎週'),
					('la-biblioteca', 1, 4, '、', null, null, null, null),
					('la-biblioteca', 1, 5, '図書館', 'としょかん', 'biblioteca', 'vocabulary', '図書館'),
					('la-biblioteca', 1, 6, 'へ', 'へ', 'partícula de dirección', 'grammar', 'へ: dirección'),
					('la-biblioteca', 1, 7, '行きます', 'いきます', 'voy', 'vocabulary', '行く'),
					('la-biblioteca', 1, 8, '。', null, null, null, null),
					('la-biblioteca', 2, 1, '図書館', 'としょかん', 'biblioteca', 'vocabulary', '図書館'),
					('la-biblioteca', 2, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('la-biblioteca', 2, 3, '駅', 'えき', 'estación', 'vocabulary', '駅'),
					('la-biblioteca', 2, 4, 'の', 'の', 'partícula de pertenencia', 'grammar', 'の: posesión y pertenencia'),
					('la-biblioteca', 2, 5, '近く', 'ちかく', 'cerca', null, null),
					('la-biblioteca', 2, 6, 'に', 'に', 'partícula de lugar', 'grammar', 'に: tiempo y lugar'),
					('la-biblioteca', 2, 7, 'あります', 'あります', 'está, hay', 'grammar', 'います y あります: existencia'),
					('la-biblioteca', 2, 8, '。', null, null, null, null),
					('la-biblioteca', 3, 1, '中', 'なか', 'interior', 'vocabulary', '中'),
					('la-biblioteca', 3, 2, 'に', 'に', 'partícula de lugar', 'grammar', 'に: tiempo y lugar'),
					('la-biblioteca', 3, 3, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('la-biblioteca', 3, 4, '本', 'ほん', 'libro', 'vocabulary', '本'),
					('la-biblioteca', 3, 5, 'が', 'が', 'partícula de sujeto', 'grammar', 'が: marcar el sujeto'),
					('la-biblioteca', 3, 6, 'たくさん', 'たくさん', 'muchos', null, null),
					('la-biblioteca', 3, 7, 'あります', 'あります', 'hay (cosas)', 'grammar', 'います y あります: existencia'),
					('la-biblioteca', 3, 8, '。', null, null, null, null),
					('la-biblioteca', 4, 1, '私', 'わたし', 'yo', 'vocabulary', '私'),
					('la-biblioteca', 4, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('la-biblioteca', 4, 3, '日本語', 'にほんご', 'japonés (idioma)', 'vocabulary', '日本語'),
					('la-biblioteca', 4, 4, 'の', 'の', 'partícula de pertenencia', 'grammar', 'の: posesión y pertenencia'),
					('la-biblioteca', 4, 5, '本', 'ほん', 'libro', 'vocabulary', '本'),
					('la-biblioteca', 4, 6, 'を', 'を', 'partícula de objeto directo', 'grammar', 'を: marcar el objeto directo'),
					('la-biblioteca', 4, 7, '読みます', 'よみます', 'leo', 'vocabulary', '読む'),
					('la-biblioteca', 4, 8, '。', null, null, null, null),
					('la-biblioteca', 5, 1, '時々', 'ときどき', 'a veces', null, null),
					('la-biblioteca', 5, 2, '、', null, null, null, null),
					('la-biblioteca', 5, 3, '辞書', 'じしょ', 'diccionario', 'vocabulary', '辞書'),
					('la-biblioteca', 5, 4, 'も', 'も', 'partícula de «también»', 'grammar', 'も: también'),
					('la-biblioteca', 5, 5, '使います', 'つかいます', 'uso', 'vocabulary', '使う'),
					('la-biblioteca', 5, 6, '。', null, null, null, null),
					('la-biblioteca', 6, 1, '分からない', 'わからない', 'que no entiendo', 'vocabulary', '分かる'),
					('la-biblioteca', 6, 2, '言葉', 'ことば', 'palabra', 'vocabulary', '言葉'),
					('la-biblioteca', 6, 3, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('la-biblioteca', 6, 4, '先生', 'せんせい', 'profesor', 'vocabulary', '先生'),
					('la-biblioteca', 6, 5, 'に', 'に', 'partícula de destino', null, null),
					('la-biblioteca', 6, 6, '聞きます', 'ききます', 'pregunto', 'vocabulary', '聞く'),
					('la-biblioteca', 6, 7, '。', null, null, null, null),
					('la-biblioteca', 7, 1, '図書館', 'としょかん', 'biblioteca', 'vocabulary', '図書館'),
					('la-biblioteca', 7, 2, 'で', 'で', 'partícula de lugar', 'grammar', 'で: lugar de la acción'),
					('la-biblioteca', 7, 3, '友達', 'ともだち', 'amigo', 'vocabulary', '友達'),
					('la-biblioteca', 7, 4, 'に', 'に', 'partícula de destino', null, null),
					('la-biblioteca', 7, 5, '会いました', 'あいました', 'me encontré', 'vocabulary', '会う'),
					('la-biblioteca', 7, 6, '。', null, null, null, null),
					('la-biblioteca', 8, 1, '来週', 'らいしゅう', 'semana que viene', 'vocabulary', '来週'),
					('la-biblioteca', 8, 2, 'も', 'も', 'partícula de «también»', 'grammar', 'も: también'),
					('la-biblioteca', 8, 3, 'また', 'また', 'otra vez', null, null),
					('la-biblioteca', 8, 4, '行きたい', 'いきたい', 'quiero ir', 'grammar', 'たい: querer hacer'),
					('la-biblioteca', 8, 5, 'です', 'です', 'ser, estar (cortés)', 'grammar', 'です: afirmar con cortesía'),
					('la-biblioteca', 8, 6, '。', null, null, null, null),
					('el-invierno', 1, 1, '日本', 'にほん', 'Japón', 'vocabulary', '日本'),
					('el-invierno', 1, 2, 'の', 'の', 'partícula de pertenencia', 'grammar', 'の: posesión y pertenencia'),
					('el-invierno', 1, 3, '冬', 'ふゆ', 'invierno', 'vocabulary', '冬'),
					('el-invierno', 1, 4, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('el-invierno', 1, 5, '寒い', 'さむい', 'frío', 'vocabulary', '寒い'),
					('el-invierno', 1, 6, 'です', 'です', 'ser, estar (cortés)', 'grammar', 'です: afirmar con cortesía'),
					('el-invierno', 1, 7, '。', null, null, null, null),
					('el-invierno', 2, 1, '朝', 'あさ', 'mañana (parte del día)', 'vocabulary', '朝'),
					('el-invierno', 2, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('el-invierno', 2, 3, 'とても', 'とても', 'muy', null, null),
					('el-invierno', 2, 4, '冷たい', 'つめたい', 'frío (al tacto)', 'vocabulary', '冷たい'),
					('el-invierno', 2, 5, '風', 'かぜ', 'viento', 'vocabulary', '風'),
					('el-invierno', 2, 6, 'が', 'が', 'partícula de sujeto', 'grammar', 'が: marcar el sujeto'),
					('el-invierno', 2, 7, '吹きます', 'ふきます', 'sopla', 'vocabulary', '吹く'),
					('el-invierno', 2, 8, '。', null, null, null, null),
					('el-invierno', 3, 1, '私', 'わたし', 'yo', 'vocabulary', '私'),
					('el-invierno', 3, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('el-invierno', 3, 3, '厚い', 'あつい', 'grueso', 'vocabulary', '厚い'),
					('el-invierno', 3, 4, '服', 'ふく', 'ropa', 'vocabulary', '服'),
					('el-invierno', 3, 5, 'を', 'を', 'partícula de objeto directo', 'grammar', 'を: marcar el objeto directo'),
					('el-invierno', 3, 6, '着ます', 'きます', 'me pongo', 'vocabulary', '着る'),
					('el-invierno', 3, 7, '。', null, null, null, null),
					('el-invierno', 4, 1, 'それから', 'それから', 'después, luego', null, null),
					('el-invierno', 4, 2, '、', null, null, null, null),
					('el-invierno', 4, 3, '暖かい', 'あたたかい', 'cálido', 'vocabulary', '暖かい'),
					('el-invierno', 4, 4, 'お茶', 'おちゃ', 'té', 'vocabulary', 'お茶'),
					('el-invierno', 4, 5, 'を', 'を', 'partícula de objeto directo', 'grammar', 'を: marcar el objeto directo'),
					('el-invierno', 4, 6, '飲みます', 'のみます', 'bebo', 'vocabulary', '飲む'),
					('el-invierno', 4, 7, '。', null, null, null, null),
					('el-invierno', 5, 1, '雪', 'ゆき', 'nieve', 'vocabulary', '雪'),
					('el-invierno', 5, 2, 'の', 'の', 'partícula de pertenencia', 'grammar', 'の: posesión y pertenencia'),
					('el-invierno', 5, 3, '日', 'ひ', 'día', 'vocabulary', '日'),
					('el-invierno', 5, 4, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('el-invierno', 5, 5, '家', 'うち', 'casa', 'vocabulary', '家'),
					('el-invierno', 5, 6, 'で', 'で', 'partícula de lugar', 'grammar', 'で: lugar de la acción'),
					('el-invierno', 5, 7, '本', 'ほん', 'libro', 'vocabulary', '本'),
					('el-invierno', 5, 8, 'を', 'を', 'partícula de objeto directo', 'grammar', 'を: marcar el objeto directo'),
					('el-invierno', 5, 9, '読みます', 'よみます', 'leo', 'vocabulary', '読む'),
					('el-invierno', 5, 10, '。', null, null, null, null),
					('el-invierno', 6, 1, '夜', 'よる', 'noche', 'vocabulary', '夜'),
					('el-invierno', 6, 2, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('el-invierno', 6, 3, '静か', 'しずか', 'tranquilo', 'vocabulary', '静か'),
					('el-invierno', 6, 4, 'で', 'で', 'y (forma て)', null, null),
					('el-invierno', 6, 5, '、', null, null, null, null),
					('el-invierno', 6, 6, '星', 'ほし', 'estrella', 'vocabulary', '星'),
					('el-invierno', 6, 7, 'が', 'が', 'partícula de sujeto', 'grammar', 'が: marcar el sujeto'),
					('el-invierno', 6, 8, 'きれい', 'きれい', 'bonito, limpio', 'vocabulary', 'きれい'),
					('el-invierno', 6, 9, 'です', 'です', 'ser, estar (cortés)', 'grammar', 'です: afirmar con cortesía'),
					('el-invierno', 6, 10, '。', null, null, null, null),
					('el-invierno', 7, 1, '家族', 'かぞく', 'familia', 'vocabulary', '家族'),
					('el-invierno', 7, 2, 'と', 'と', 'partícula de compañía', 'grammar', 'と: y, con'),
					('el-invierno', 7, 3, '一緒に', 'いっしょに', 'juntos', null, null),
					('el-invierno', 7, 4, '晩ごはん', 'ばんごはん', 'cena', 'vocabulary', '晩ごはん'),
					('el-invierno', 7, 5, 'を', 'を', 'partícula de objeto directo', 'grammar', 'を: marcar el objeto directo'),
					('el-invierno', 7, 6, '食べます', 'たべます', 'como', 'vocabulary', '食べる'),
					('el-invierno', 7, 7, '。', null, null, null, null),
					('el-invierno', 8, 1, '冬', 'ふゆ', 'invierno', 'vocabulary', '冬'),
					('el-invierno', 8, 2, 'も', 'も', 'partícula de «también»', 'grammar', 'も: también'),
					('el-invierno', 8, 3, '好き', 'すき', 'gustar', 'vocabulary', '好き'),
					('el-invierno', 8, 4, 'です', 'です', 'ser, estar (cortés)', 'grammar', 'です: afirmar con cortesía'),
					('el-invierno', 8, 5, 'が', 'が', 'pero', 'grammar', 'が: pero'),
					('el-invierno', 8, 6, '、', null, null, null, null),
					('el-invierno', 8, 7, '春', 'はる', 'primavera', 'vocabulary', '春'),
					('el-invierno', 8, 8, 'は', 'は', 'partícula de tema', 'grammar', 'は: marcar el tema'),
					('el-invierno', 8, 9, 'もっと', 'もっと', 'más', null, null),
					('el-invierno', 8, 10, '好き', 'すき', 'gustar', 'vocabulary', '好き'),
					('el-invierno', 8, 11, 'です', 'です', 'ser, estar (cortés)', 'grammar', 'です: afirmar con cortesía'),
					('el-invierno', 8, 12, '。', null, null, null, null)
			) as t(text_slug, sentence_order, sort_order, surface, reading, meaning, item_kind, item_key)
	loop
		select s.id
			into v_sentence_id
			from public.reading_sentences s
				join public.reading_texts t
					on t.id = s.reading_text_id
			where t.slug = r.text_slug
				and s.sort_order = r.sentence_order;

		v_item_id := null;

		if r.item_kind = 'vocabulary' then
			select learning_item_id
				into v_item_id
				from public.vocabulary
				where written_form = r.item_key;
		elsif r.item_kind = 'grammar' then
			select learning_item_id
				into v_item_id
				from public.grammar_points
				where title = r.item_key;
		end if;

		insert into public.reading_tokens (
			sentence_id,
			surface,
			reading,
			meaning,
			learning_item_id,
			sort_order
		) values (
			v_sentence_id,
			r.surface,
			r.reading,
			r.meaning,
			v_item_id,
			r.sort_order
		)
		on conflict (sentence_id, sort_order) do update
			set surface = excluded.surface,
				reading = excluded.reading,
				meaning = excluded.meaning,
				learning_item_id = excluded.learning_item_id;
	end loop;
end $$;

-- Comprobación: los tokens de cada frase deben reconstruirla exactamente.
do $$
declare
	r record;
begin
	for r in
		select s.id,
			s.japanese_text,
			string_agg(t.surface, '' order by t.sort_order) as joined
			from public.reading_sentences s
				join public.reading_tokens t
					on t.sentence_id = s.id
			group by s.id, s.japanese_text
	loop
		if r.joined <> r.japanese_text then
			raise exception 'Los tokens de la frase % no coinciden: «%» <> «%»',
				r.id, r.joined, r.japanese_text;
		end if;
	end loop;
end $$;
