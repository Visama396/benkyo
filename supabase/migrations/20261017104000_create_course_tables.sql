-- Fase 3 — Vocabulario y curso inicial.
-- Cursos, lecciones y qué elementos de aprendizaje enseña cada lección. Aquí
-- vive también el progreso de lección que necesita el bucle completo: saber qué
-- lección se está siguiendo y cuáles se han terminado.
--
-- Decisiones:
--   - `courses` → `lessons` → `lesson_items`, y cada `lesson_item` apunta a un
--     `learning_item`. Así una lección «enseña» elementos que luego se repasan.
--   - Al terminar una lección se crean sus tarjetas en una sola llamada
--     (`benkyo_complete_lesson`): conectar lección y tarjeta es una sola acción,
--     no dos pasos que puedan quedar a medias.
--   - `exercise_options`, `exercises`, `user_progress` y `study_sessions` no se
--     crean todavía: pertenecen a la segunda entrega de la fase (ejercicios y
--     progreso detallado). No se crean tablas sin quien las use.
--
-- Requisitos previos:
--   - `20261017101000_create_review_tables.sql` aplicada antes (usa
--     `review_cards` y `benkyo_current_account_id`).

-- ---------------------------------------------------------------------------
-- courses
-- ---------------------------------------------------------------------------

create table if not exists public.courses (
	id uuid primary key default gen_random_uuid(),
	slug text not null unique,
	title text not null,
	description text,
	level text,
	sort_order integer not null default 0,
	published boolean not null default false,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

comment on table public.courses is
	'Curso: una unidad ordenada de lecciones. `published` decide si se muestra.';

create index if not exists courses_sort_order_idx
	on public.courses (sort_order);

drop trigger if exists courses_set_updated_at on public.courses;
create trigger courses_set_updated_at
	before update on public.courses
	for each row
	execute function public.benkyo_set_updated_at();

-- ---------------------------------------------------------------------------
-- lessons
-- ---------------------------------------------------------------------------

create table if not exists public.lessons (
	id uuid primary key default gen_random_uuid(),
	course_id uuid not null references public.courses (id) on delete cascade,
	slug text not null,
	title text not null,
	description text,
	sort_order integer not null default 0,
	published boolean not null default false,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	unique (course_id, slug)
);

comment on table public.lessons is
	'Lección de un curso. El `slug` solo es único dentro de su curso.';

create index if not exists lessons_course_order_idx
	on public.lessons (course_id, sort_order);

drop trigger if exists lessons_set_updated_at on public.lessons;
create trigger lessons_set_updated_at
	before update on public.lessons
	for each row
	execute function public.benkyo_set_updated_at();

-- ---------------------------------------------------------------------------
-- lesson_items
-- ---------------------------------------------------------------------------

create table if not exists public.lesson_items (
	id uuid primary key default gen_random_uuid(),
	lesson_id uuid not null references public.lessons (id) on delete cascade,
	learning_item_id uuid not null references public.learning_items (id) on delete cascade,
	presentation_type text not null default 'vocabulary'
		check (presentation_type in ('explanation', 'vocabulary', 'review')),
	sort_order integer not null default 0,
	created_at timestamptz not null default now(),
	unique (lesson_id, learning_item_id)
);

comment on table public.lesson_items is
	'Qué elementos enseña una lección y en qué orden.';
comment on column public.lesson_items.presentation_type is
	'Cómo se presenta: explanation (explica), vocabulary (presenta) o review (repasa).';

create index if not exists lesson_items_lesson_order_idx
	on public.lesson_items (lesson_id, sort_order);

create index if not exists lesson_items_learning_item_idx
	on public.lesson_items (learning_item_id);

-- ---------------------------------------------------------------------------
-- lesson_progress
-- ---------------------------------------------------------------------------

create table if not exists public.lesson_progress (
	id uuid primary key default gen_random_uuid(),
	account_id uuid not null references public.accounts (id) on delete cascade,
	lesson_id uuid not null references public.lessons (id) on delete cascade,
	status text not null default 'in_progress'
		check (status in ('in_progress', 'completed')),
	started_at timestamptz not null default now(),
	completed_at timestamptz,
	updated_at timestamptz not null default now(),
	unique (account_id, lesson_id)
);

comment on table public.lesson_progress is
	'Progreso de un usuario en una lección. La fila existe cuando la lección se ha empezado.';
comment on column public.lesson_progress.status is
	'Estado: in_progress (en curso) o completed (completada).';

create index if not exists lesson_progress_account_idx
	on public.lesson_progress (account_id, updated_at desc);

drop trigger if exists lesson_progress_set_updated_at on public.lesson_progress;
create trigger lesson_progress_set_updated_at
	before update on public.lesson_progress
	for each row
	execute function public.benkyo_set_updated_at();

-- ---------------------------------------------------------------------------
-- Permisos y RLS
-- ---------------------------------------------------------------------------

alter table public.courses enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_items enable row level security;
alter table public.lesson_progress enable row level security;

revoke all on public.courses from anon, authenticated;
revoke all on public.lessons from anon, authenticated;
revoke all on public.lesson_items from anon, authenticated;
revoke all on public.lesson_progress from anon, authenticated;

-- El contenido docente es de solo lectura. El progreso es personal: se lee y se
-- escribe, pero las escrituras pasan por las funciones de abajo (que son
-- `security invoker`, así que necesitan que el cliente tenga el privilegio).
grant select on public.courses to authenticated;
grant select on public.lessons to authenticated;
grant select on public.lesson_items to authenticated;
grant select, insert, update on public.lesson_progress to authenticated;

grant all on public.courses to service_role;
grant all on public.lessons to service_role;
grant all on public.lesson_items to service_role;
grant all on public.lesson_progress to service_role;

drop policy if exists "courses: contenido de solo lectura" on public.courses;
create policy "courses: contenido de solo lectura"
	on public.courses
	for select
	to authenticated
	using (true);

drop policy if exists "lessons: contenido de solo lectura" on public.lessons;
create policy "lessons: contenido de solo lectura"
	on public.lessons
	for select
	to authenticated
	using (true);

drop policy if exists "lesson_items: contenido de solo lectura" on public.lesson_items;
create policy "lesson_items: contenido de solo lectura"
	on public.lesson_items
	for select
	to authenticated
	using (true);

drop policy if exists "lesson_progress: leer el propio" on public.lesson_progress;
create policy "lesson_progress: leer el propio"
	on public.lesson_progress
	for select
	to authenticated
	using (account_id = (select public.benkyo_current_account_id()));

drop policy if exists "lesson_progress: crear el propio" on public.lesson_progress;
create policy "lesson_progress: crear el propio"
	on public.lesson_progress
	for insert
	to authenticated
	with check (account_id = (select public.benkyo_current_account_id()));

drop policy if exists "lesson_progress: actualizar el propio" on public.lesson_progress;
create policy "lesson_progress: actualizar el propio"
	on public.lesson_progress
	for update
	to authenticated
	using (account_id = (select public.benkyo_current_account_id()))
	with check (account_id = (select public.benkyo_current_account_id()));

-- ---------------------------------------------------------------------------
-- Empezar una lección
-- ---------------------------------------------------------------------------

create or replace function public.benkyo_start_lesson(p_lesson_id uuid)
returns public.lesson_progress
language plpgsql
security invoker
set search_path = ''
as $$
declare
	v_account_id uuid := public.benkyo_current_account_id();
	v_progress public.lesson_progress;
begin
	if v_account_id is null then
		raise exception 'Sin sesión' using errcode = '42501';
	end if;

	if not exists (select 1 from public.lessons where id = p_lesson_id) then
		raise exception 'La lección no existe' using errcode = '42501';
	end if;

	-- Empezar una lección ya completada no la reabre.
	insert into public.lesson_progress (account_id, lesson_id, status)
	values (v_account_id, p_lesson_id, 'in_progress')
	on conflict (account_id, lesson_id) do nothing;

	select *
		into v_progress
		from public.lesson_progress
		where account_id = v_account_id
			and lesson_id = p_lesson_id;

	return v_progress;
end;
$$;

comment on function public.benkyo_start_lesson(uuid) is
	'Marca una lección como empezada. Idempotente: repetir no cambia el estado.';

revoke all on function public.benkyo_start_lesson(uuid) from public, anon;
grant execute on function public.benkyo_start_lesson(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Terminar una lección y crear sus tarjetas
-- ---------------------------------------------------------------------------

create or replace function public.benkyo_complete_lesson(p_lesson_id uuid)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
	v_account_id uuid := public.benkyo_current_account_id();
	v_created integer;
begin
	if v_account_id is null then
		raise exception 'Sin sesión' using errcode = '42501';
	end if;

	if not exists (select 1 from public.lessons where id = p_lesson_id) then
		raise exception 'La lección no existe' using errcode = '42501';
	end if;

	-- Marcar como completada. Si ya lo estaba, se conserva la fecha original.
	insert into public.lesson_progress as lp (
		account_id,
		lesson_id,
		status,
		started_at,
		completed_at
	) values (
		v_account_id,
		p_lesson_id,
		'completed',
		now(),
		now()
	)
	on conflict (account_id, lesson_id) do update
		set status = 'completed',
			completed_at = coalesce(lp.completed_at, now());

	-- Conectar la lección con las tarjetas: una tarjeta por elemento que todavía
	-- no tenga ninguna. `on conflict` protege frente a dos llamadas simultáneas.
	insert into public.review_cards (account_id, learning_item_id)
	select v_account_id, li.learning_item_id
		from public.lesson_items li
		where li.lesson_id = p_lesson_id
			and not exists (
				select 1
					from public.review_cards rc
					where rc.account_id = v_account_id
						and rc.learning_item_id = li.learning_item_id
			)
	on conflict (account_id, learning_item_id, direction, card_type) do nothing;

	get diagnostics v_created = row_count;
	return v_created;
end;
$$;

comment on function public.benkyo_complete_lesson(uuid) is
	'Marca la lección como completada y crea las tarjetas de sus elementos. Devuelve cuántas tarjetas nuevas creó.';

revoke all on function public.benkyo_complete_lesson(uuid) from public, anon;
grant execute on function public.benkyo_complete_lesson(uuid) to authenticated;
