-- Fase 3 — Vocabulario y curso inicial.
-- Puntos gramaticales y frases de ejemplo, con las relaciones que permiten
-- reutilizar una frase en varias palabras o estructuras.
--
-- Decisiones:
--   - Cada punto gramatical cuelga de `learning_items`, como el vocabulario y
--     los kanji, para que también pueda tener tarjeta.
--   - Las frases viven una sola vez en `example_sentences`; cuando una frase se
--     usa en varias palabras o estructuras se enlaza con las tablas de relación
--     (`vocabulary_examples`, `grammar_examples`), sin duplicarla.
--
-- Requisitos previos:
--   - `20261017100000_create_learning_content_tables.sql` aplicada antes.

-- ---------------------------------------------------------------------------
-- grammar_points
-- ---------------------------------------------------------------------------

create table if not exists public.grammar_points (
	id uuid primary key default gen_random_uuid(),
	learning_item_id uuid not null unique references public.learning_items (id) on delete cascade,
	title text not null,
	explanation text not null,
	pattern text,
	jlpt_level smallint check (jlpt_level between 1 and 5),
	notes text,
	review_status text not null default 'draft' check (review_status in ('draft', 'reviewed')),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

comment on table public.grammar_points is
	'Punto gramatical: título, explicación breve y patrón. Depende de `learning_items`.';

drop trigger if exists grammar_points_set_updated_at on public.grammar_points;
create trigger grammar_points_set_updated_at
	before update on public.grammar_points
	for each row
	execute function public.benkyo_set_updated_at();

-- ---------------------------------------------------------------------------
-- example_sentences
-- ---------------------------------------------------------------------------

create table if not exists public.example_sentences (
	id uuid primary key default gen_random_uuid(),
	japanese_text text not null,
	spanish_translation text not null,
	reading_text text,
	source text,
	review_status text not null default 'draft' check (review_status in ('draft', 'reviewed')),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	unique (japanese_text)
);

comment on table public.example_sentences is
	'Frase de ejemplo con su traducción. `reading_text` guarda la lectura o el furigana.';
comment on column public.example_sentences.review_status is
	'Estado editorial: draft (borrador) o reviewed (revisado).';

drop trigger if exists example_sentences_set_updated_at on public.example_sentences;
create trigger example_sentences_set_updated_at
	before update on public.example_sentences
	for each row
	execute function public.benkyo_set_updated_at();

-- ---------------------------------------------------------------------------
-- Relaciones de las frases
-- ---------------------------------------------------------------------------

create table if not exists public.vocabulary_examples (
	vocabulary_id uuid not null references public.vocabulary (id) on delete cascade,
	example_sentence_id uuid not null references public.example_sentences (id) on delete cascade,
	primary key (vocabulary_id, example_sentence_id)
);

comment on table public.vocabulary_examples is
	'Qué frases ilustran una palabra. Relación de varios a varios.';

create index if not exists vocabulary_examples_example_id_idx
	on public.vocabulary_examples (example_sentence_id);

create table if not exists public.grammar_examples (
	grammar_point_id uuid not null references public.grammar_points (id) on delete cascade,
	example_sentence_id uuid not null references public.example_sentences (id) on delete cascade,
	primary key (grammar_point_id, example_sentence_id)
);

comment on table public.grammar_examples is
	'Qué frases ilustran un punto gramatical. Relación de varios a varios.';

create index if not exists grammar_examples_example_id_idx
	on public.grammar_examples (example_sentence_id);

-- ---------------------------------------------------------------------------
-- Permisos y RLS
-- ---------------------------------------------------------------------------

alter table public.grammar_points enable row level security;
alter table public.example_sentences enable row level security;
alter table public.vocabulary_examples enable row level security;
alter table public.grammar_examples enable row level security;

revoke all on public.grammar_points from anon, authenticated;
revoke all on public.example_sentences from anon, authenticated;
revoke all on public.vocabulary_examples from anon, authenticated;
revoke all on public.grammar_examples from anon, authenticated;

grant select on public.grammar_points to authenticated;
grant select on public.example_sentences to authenticated;
grant select on public.vocabulary_examples to authenticated;
grant select on public.grammar_examples to authenticated;

grant all on public.grammar_points to service_role;
grant all on public.example_sentences to service_role;
grant all on public.vocabulary_examples to service_role;
grant all on public.grammar_examples to service_role;

drop policy if exists "grammar_points: contenido de solo lectura" on public.grammar_points;
create policy "grammar_points: contenido de solo lectura"
	on public.grammar_points
	for select
	to authenticated
	using (true);

drop policy if exists "example_sentences: contenido de solo lectura" on public.example_sentences;
create policy "example_sentences: contenido de solo lectura"
	on public.example_sentences
	for select
	to authenticated
	using (true);

drop policy if exists "vocabulary_examples: contenido de solo lectura" on public.vocabulary_examples;
create policy "vocabulary_examples: contenido de solo lectura"
	on public.vocabulary_examples
	for select
	to authenticated
	using (true);

drop policy if exists "grammar_examples: contenido de solo lectura" on public.grammar_examples;
create policy "grammar_examples: contenido de solo lectura"
	on public.grammar_examples
	for select
	to authenticated
	using (true);
