-- Fase 2 — Motor de repetición.
-- Contenido lingüístico mínimo para poder estudiar: la entidad común
-- `learning_items` y el detalle de vocabulario.
--
-- Solo se crea la parte necesaria para que el motor de repetición tenga algo
-- que mostrar. La Fase 3 ampliará el contenido (kanji, gramática, cursos) y
-- `kanji`/`grammar_points` colgarán de la misma `learning_items`.
--
-- El contenido es compartido y de solo lectura: lo escribe el proyecto (migraciones
-- y `seed.sql`), nunca el cliente.
--
-- Requisitos previos:
--   - `20261017091000_create_user_profiles.sql` aplicada antes (usa
--     `benkyo_set_updated_at`).

-- ---------------------------------------------------------------------------
-- learning_items
-- ---------------------------------------------------------------------------

create table if not exists public.learning_items (
	id uuid primary key default gen_random_uuid(),
	item_type text not null check (item_type in ('vocabulary', 'kanji', 'grammar')),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

comment on table public.learning_items is
	'Entidad común a cualquier elemento estudiable. Las tablas de detalle (vocabulary, kanji, grammar_points) la referencian, para que las tarjetas apunten a una clave foránea válida.';

drop trigger if exists learning_items_set_updated_at on public.learning_items;
create trigger learning_items_set_updated_at
	before update on public.learning_items
	for each row
	execute function public.benkyo_set_updated_at();

-- ---------------------------------------------------------------------------
-- vocabulary
-- ---------------------------------------------------------------------------

create table if not exists public.vocabulary (
	id uuid primary key default gen_random_uuid(),
	learning_item_id uuid not null unique references public.learning_items (id) on delete cascade,
	written_form text not null,
	meaning_summary text not null,
	part_of_speech text,
	jlpt_level smallint check (jlpt_level between 1 and 5),
	source text,
	notes text,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

comment on table public.vocabulary is
	'Detalle de una palabra: escritura principal, significado breve y categoría gramatical.';
comment on column public.vocabulary.learning_item_id is
	'Uno a uno con `learning_items`: cada palabra tiene su propia fila allí.';
comment on column public.vocabulary.jlpt_level is
	'Nivel JLPT orientativo (5 = N5). Nulo si no se conoce.';

-- Una palabra escrita no se repite. Es una decisión editorial: evita duplicar
-- contenido por descuido. Si en la Fase 3 aparece el mismo escrito con varios
-- sentidos (por ejemplo, una palabra y un contador), habrá que sustituirlo por
-- la clave que corresponda (escrito + lectura, o escrito + sentido).
create unique index if not exists vocabulary_written_form_key
	on public.vocabulary (written_form);

drop trigger if exists vocabulary_set_updated_at on public.vocabulary;
create trigger vocabulary_set_updated_at
	before update on public.vocabulary
	for each row
	execute function public.benkyo_set_updated_at();

-- ---------------------------------------------------------------------------
-- vocabulary_readings
-- ---------------------------------------------------------------------------

create table if not exists public.vocabulary_readings (
	id uuid primary key default gen_random_uuid(),
	vocabulary_id uuid not null references public.vocabulary (id) on delete cascade,
	reading text not null,
	is_primary boolean not null default false,
	reading_type text,
	created_at timestamptz not null default now(),
	unique (vocabulary_id, reading)
);

comment on table public.vocabulary_readings is
	'Lecturas en kana de una palabra. `is_primary` marca la que se muestra por defecto.';

create index if not exists vocabulary_readings_vocabulary_id_idx
	on public.vocabulary_readings (vocabulary_id);

-- Como mucho una lectura principal por palabra.
create unique index if not exists vocabulary_readings_primary_key
	on public.vocabulary_readings (vocabulary_id)
	where is_primary;

-- ---------------------------------------------------------------------------
-- Permisos y RLS
-- ---------------------------------------------------------------------------

-- Contenido compartido y de solo lectura. De momento solo se consulta desde
-- dentro de la aplicación (con sesión), así que no se abre a `anon`; hacerlo
-- más adelante es cuestión de añadir una política más.
alter table public.learning_items enable row level security;
alter table public.vocabulary enable row level security;
alter table public.vocabulary_readings enable row level security;

revoke all on public.learning_items from anon, authenticated;
revoke all on public.vocabulary from anon, authenticated;
revoke all on public.vocabulary_readings from anon, authenticated;

grant select on public.learning_items to authenticated;
grant select on public.vocabulary to authenticated;
grant select on public.vocabulary_readings to authenticated;

grant all on public.learning_items to service_role;
grant all on public.vocabulary to service_role;
grant all on public.vocabulary_readings to service_role;

drop policy if exists "learning_items: contenido de solo lectura" on public.learning_items;
create policy "learning_items: contenido de solo lectura"
	on public.learning_items
	for select
	to authenticated
	using (true);

drop policy if exists "vocabulary: contenido de solo lectura" on public.vocabulary;
create policy "vocabulary: contenido de solo lectura"
	on public.vocabulary
	for select
	to authenticated
	using (true);

drop policy if exists "vocabulary_readings: contenido de solo lectura" on public.vocabulary_readings;
create policy "vocabulary_readings: contenido de solo lectura"
	on public.vocabulary_readings
	for select
	to authenticated
	using (true);
