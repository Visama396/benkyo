-- Fase 3 — Vocabulario y curso inicial.
-- Contenido de kana y kanji, y la relación entre palabras y kanji.
--
-- Decisiones:
--   - Los kana son elementos de aprendizaje propios (`item_type = 'kana'`), para
--     poder repasarlos como cualquier otra tarjeta.
--   - `kanji` guarda el carácter y el significado; las lecturas viven en
--     `kanji_readings`, que es la tabla aparte que el modelo preveía «si el
--     modelo lo requiere».
--   - Todo el contenido lleva `review_status`: nace en `draft` y pasa a
--     `reviewed` cuando se revisa (§8: el contenido es parte del producto).
--
-- Requisitos previos:
--   - `20261017100000_create_learning_content_tables.sql` aplicada antes.

-- ---------------------------------------------------------------------------
-- learning_items: nuevo tipo «kana»
-- ---------------------------------------------------------------------------

alter table public.learning_items
	drop constraint if exists learning_items_item_type_check;

alter table public.learning_items
	add constraint learning_items_item_type_check
	check (item_type in ('kana', 'vocabulary', 'kanji', 'grammar'));

-- ---------------------------------------------------------------------------
-- vocabulary: estado de revisión editorial
-- ---------------------------------------------------------------------------

alter table public.vocabulary
	add column if not exists review_status text not null default 'draft'
	check (review_status in ('draft', 'reviewed'));

comment on column public.vocabulary.review_status is
	'Estado editorial: draft (borrador) o reviewed (revisado).';

-- ---------------------------------------------------------------------------
-- kana
-- ---------------------------------------------------------------------------

create table if not exists public.kana (
	id uuid primary key default gen_random_uuid(),
	learning_item_id uuid not null unique references public.learning_items (id) on delete cascade,
	character text not null,
	romaji text not null,
	script text not null check (script in ('hiragana', 'katakana')),
	row_group text,
	sort_order integer not null default 0,
	review_status text not null default 'draft' check (review_status in ('draft', 'reviewed')),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	unique (script, character)
);

comment on table public.kana is
	'Silabario: un carácter de hiragana o katakana con su lectura en romaji.';
comment on column public.kana.row_group is
	'Fila del gojūon (a, ka, sa…), para agrupar el contenido de las lecciones.';
comment on column public.kana.learning_item_id is
	'Uno a uno con `learning_items`, para que el kana pueda tener tarjeta.';

create index if not exists kana_script_order_idx
	on public.kana (script, sort_order);

drop trigger if exists kana_set_updated_at on public.kana;
create trigger kana_set_updated_at
	before update on public.kana
	for each row
	execute function public.benkyo_set_updated_at();

-- ---------------------------------------------------------------------------
-- kanji
-- ---------------------------------------------------------------------------

create table if not exists public.kanji (
	id uuid primary key default gen_random_uuid(),
	learning_item_id uuid not null unique references public.learning_items (id) on delete cascade,
	character text not null,
	meaning_summary text not null,
	jlpt_level smallint check (jlpt_level between 1 and 5),
	stroke_count smallint check (stroke_count > 0),
	notes text,
	review_status text not null default 'draft' check (review_status in ('draft', 'reviewed')),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	unique (character)
);

comment on table public.kanji is
	'Carácter kanji con su significado breve. Las lecturas van en `kanji_readings`.';

drop trigger if exists kanji_set_updated_at on public.kanji;
create trigger kanji_set_updated_at
	before update on public.kanji
	for each row
	execute function public.benkyo_set_updated_at();

-- ---------------------------------------------------------------------------
-- kanji_readings
-- ---------------------------------------------------------------------------

create table if not exists public.kanji_readings (
	id uuid primary key default gen_random_uuid(),
	kanji_id uuid not null references public.kanji (id) on delete cascade,
	reading text not null,
	reading_type text not null check (reading_type in ('on', 'kun')),
	is_primary boolean not null default false,
	created_at timestamptz not null default now(),
	unique (kanji_id, reading)
);

comment on table public.kanji_readings is
	'Lecturas de un kanji. `reading_type` distingue on''yomi de kun''yomi.';

create index if not exists kanji_readings_kanji_id_idx
	on public.kanji_readings (kanji_id);

-- Como mucho una lectura principal de cada tipo por kanji.
create unique index if not exists kanji_readings_primary_key
	on public.kanji_readings (kanji_id, reading_type)
	where is_primary;

-- ---------------------------------------------------------------------------
-- vocabulary_kanji
-- ---------------------------------------------------------------------------

create table if not exists public.vocabulary_kanji (
	vocabulary_id uuid not null references public.vocabulary (id) on delete cascade,
	kanji_id uuid not null references public.kanji (id) on delete cascade,
	primary key (vocabulary_id, kanji_id)
);

comment on table public.vocabulary_kanji is
	'Qué kanji aparecen en una palabra. Relación de varios a varios.';

create index if not exists vocabulary_kanji_kanji_id_idx
	on public.vocabulary_kanji (kanji_id);

-- ---------------------------------------------------------------------------
-- Permisos y RLS
-- ---------------------------------------------------------------------------

alter table public.kana enable row level security;
alter table public.kanji enable row level security;
alter table public.kanji_readings enable row level security;
alter table public.vocabulary_kanji enable row level security;

revoke all on public.kana from anon, authenticated;
revoke all on public.kanji from anon, authenticated;
revoke all on public.kanji_readings from anon, authenticated;
revoke all on public.vocabulary_kanji from anon, authenticated;

grant select on public.kana to authenticated;
grant select on public.kanji to authenticated;
grant select on public.kanji_readings to authenticated;
grant select on public.vocabulary_kanji to authenticated;

grant all on public.kana to service_role;
grant all on public.kanji to service_role;
grant all on public.kanji_readings to service_role;
grant all on public.vocabulary_kanji to service_role;

drop policy if exists "kana: contenido de solo lectura" on public.kana;
create policy "kana: contenido de solo lectura"
	on public.kana
	for select
	to authenticated
	using (true);

drop policy if exists "kanji: contenido de solo lectura" on public.kanji;
create policy "kanji: contenido de solo lectura"
	on public.kanji
	for select
	to authenticated
	using (true);

drop policy if exists "kanji_readings: contenido de solo lectura" on public.kanji_readings;
create policy "kanji_readings: contenido de solo lectura"
	on public.kanji_readings
	for select
	to authenticated
	using (true);

drop policy if exists "vocabulary_kanji: contenido de solo lectura" on public.vocabulary_kanji;
create policy "vocabulary_kanji: contenido de solo lectura"
	on public.vocabulary_kanji
	for select
	to authenticated
	using (true);
