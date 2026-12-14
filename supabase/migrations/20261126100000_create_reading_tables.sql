-- Fase 5 — Lectura graduada.
-- Textos cortos con sus frases y los tokens de cada frase, para poder leer con
-- furigana y consultar una palabra sin salir del texto.
--
-- Decisiones:
--   - Los textos son contenido compartido y de solo lectura desde el cliente,
--     como el resto del contenido lingüístico.
--   - Cada frase guarda su lectura completa (`reading_text`) y, además, sus
--     tokens. Los tokens permiten pintar el furigana por palabra y saber qué
--     elemento del diccionario hay detrás; una simple división por caracteres no
--     distinguiría partículas, formas conjugadas ni palabras compuestas.
--   - `learning_item_id` es opcional: las partículas y los signos de puntuación
--     no son elementos de aprendizaje, pero sí necesitan su lectura y su
--     explicación para el lector.
--
-- Requisitos previos:
--   - `20261017103000_create_grammar_and_example_tables.sql` aplicada antes
--     (usa `learning_items`).

-- ---------------------------------------------------------------------------
-- reading_texts
-- ---------------------------------------------------------------------------

create table if not exists public.reading_texts (
	id uuid primary key default gen_random_uuid(),
	slug text not null unique,
	title text not null,
	description text,
	jlpt_level smallint check (jlpt_level between 1 and 5),
	sort_order integer not null default 0,
	published boolean not null default false,
	review_status text not null default 'draft' check (review_status in ('draft', 'reviewed')),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

comment on table public.reading_texts is
	'Texto de lectura graduada. `published` decide si se muestra y `review_status` si ya se revisó.';

create index if not exists reading_texts_sort_order_idx
	on public.reading_texts (sort_order);

drop trigger if exists reading_texts_set_updated_at on public.reading_texts;
create trigger reading_texts_set_updated_at
	before update on public.reading_texts
	for each row
	execute function public.benkyo_set_updated_at();

-- ---------------------------------------------------------------------------
-- reading_sentences
-- ---------------------------------------------------------------------------

create table if not exists public.reading_sentences (
	id uuid primary key default gen_random_uuid(),
	reading_text_id uuid not null references public.reading_texts (id) on delete cascade,
	japanese_text text not null,
	spanish_translation text not null,
	reading_text text,
	sort_order integer not null default 0,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	unique (reading_text_id, sort_order)
);

comment on table public.reading_sentences is
	'Frase de un texto de lectura, con su traducción y su lectura completa.';

create index if not exists reading_sentences_text_order_idx
	on public.reading_sentences (reading_text_id, sort_order);

drop trigger if exists reading_sentences_set_updated_at on public.reading_sentences;
create trigger reading_sentences_set_updated_at
	before update on public.reading_sentences
	for each row
	execute function public.benkyo_set_updated_at();

-- ---------------------------------------------------------------------------
-- reading_tokens
-- ---------------------------------------------------------------------------

create table if not exists public.reading_tokens (
	id uuid primary key default gen_random_uuid(),
	sentence_id uuid not null references public.reading_sentences (id) on delete cascade,
	surface text not null,
	reading text,
	meaning text,
	learning_item_id uuid references public.learning_items (id) on delete set null,
	sort_order integer not null default 0,
	created_at timestamptz not null default now(),
	unique (sentence_id, sort_order)
);

comment on table public.reading_tokens is
	'Token de una frase: lo que se ve (`surface`), cómo se lee y qué significa. Si apunta a un elemento, se puede abrir en el diccionario o añadir al estudio.';
comment on column public.reading_tokens.surface is
	'Texto que se pinta en la frase. Puede ser una forma conjugada (行きます).';
comment on column public.reading_tokens.reading is
	'Lectura del token para el furigana. En las partículas, la lectura real (は → わ).';
comment on column public.reading_tokens.meaning is
	'Significado o explicación breve, también para partículas y puntuación.';

create index if not exists reading_tokens_sentence_order_idx
	on public.reading_tokens (sentence_id, sort_order);

create index if not exists reading_tokens_learning_item_idx
	on public.reading_tokens (learning_item_id);

-- ---------------------------------------------------------------------------
-- Permisos y RLS
-- ---------------------------------------------------------------------------

alter table public.reading_texts enable row level security;
alter table public.reading_sentences enable row level security;
alter table public.reading_tokens enable row level security;

revoke all on public.reading_texts from anon, authenticated;
revoke all on public.reading_sentences from anon, authenticated;
revoke all on public.reading_tokens from anon, authenticated;

grant select on public.reading_texts to authenticated;
grant select on public.reading_sentences to authenticated;
grant select on public.reading_tokens to authenticated;

grant all on public.reading_texts to service_role;
grant all on public.reading_sentences to service_role;
grant all on public.reading_tokens to service_role;

drop policy if exists "reading_texts: contenido de solo lectura" on public.reading_texts;
create policy "reading_texts: contenido de solo lectura"
	on public.reading_texts
	for select
	to authenticated
	using (true);

drop policy if exists "reading_sentences: contenido de solo lectura" on public.reading_sentences;
create policy "reading_sentences: contenido de solo lectura"
	on public.reading_sentences
	for select
	to authenticated
	using (true);

drop policy if exists "reading_tokens: contenido de solo lectura" on public.reading_tokens;
create policy "reading_tokens: contenido de solo lectura"
	on public.reading_tokens
	for select
	to authenticated
	using (true);
