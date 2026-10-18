-- Fase 3 — segunda entrega: ejercicios.
-- Ejercicios de una lección y las opciones de los que se responden eligiendo.
--
-- Decisiones:
--   - Un ejercicio pertenece a una lección y, si procede, apunta al elemento de
--     aprendizaje que practica (`learning_item_id`, opcional), igual que
--     `lesson_items`.
--   - `exercise_type` distingue de momento dos formas de responder: elegir una
--     opción (`multiple_choice`) y escribir la respuesta (`text_input`).
--   - `answer_config` (jsonb) guarda lo que necesita la corrección cuando no hay
--     opciones; hoy, la lista de respuestas aceptadas de los ejercicios de
--     escritura. Las opciones viven en `exercise_options`.
--   - El contenido es de solo lectura para las cuentas, como el resto del
--     contenido docente.
--   - Aviso de seguridad (§6.2 del documento de dirección): las soluciones
--     (`exercises.answer_config` y `exercise_options.is_correct`) son legibles
--     por el cliente, porque la corrección se hace en el navegador. Antes de
--     publicar contenido para otras personas hay que mover la corrección al
--     servidor y dejar de exponer esas columnas.
--
-- Requisitos previos:
--   - `20261017104000_create_course_tables.sql` aplicada antes.

-- ---------------------------------------------------------------------------
-- exercises
-- ---------------------------------------------------------------------------

create table if not exists public.exercises (
	id uuid primary key default gen_random_uuid(),
	lesson_id uuid not null references public.lessons (id) on delete cascade,
	exercise_type text not null default 'multiple_choice'
		check (exercise_type in ('multiple_choice', 'text_input')),
	prompt text not null,
	learning_item_id uuid references public.learning_items (id) on delete set null,
	answer_config jsonb,
	sort_order integer not null default 0,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	unique (lesson_id, sort_order)
);

comment on table public.exercises is
	'Pregunta de una lección. Practica un elemento y se responde eligiendo o escribiendo.';
comment on column public.exercises.exercise_type is
	'Forma de responder: multiple_choice (elegir una opción) o text_input (escribir).';
comment on column public.exercises.answer_config is
	'Configuración de la corrección sin opciones, por ejemplo {"accept": ["libro"]}.';

create index if not exists exercises_lesson_order_idx
	on public.exercises (lesson_id, sort_order);

create index if not exists exercises_learning_item_idx
	on public.exercises (learning_item_id);

drop trigger if exists exercises_set_updated_at on public.exercises;
create trigger exercises_set_updated_at
	before update on public.exercises
	for each row
	execute function public.benkyo_set_updated_at();

-- ---------------------------------------------------------------------------
-- exercise_options
-- ---------------------------------------------------------------------------

create table if not exists public.exercise_options (
	id uuid primary key default gen_random_uuid(),
	exercise_id uuid not null references public.exercises (id) on delete cascade,
	option_text text not null,
	is_correct boolean not null default false,
	sort_order integer not null default 0,
	created_at timestamptz not null default now(),
	unique (exercise_id, sort_order)
);

comment on table public.exercise_options is
	'Opciones de un ejercicio de opción múltiple. Una o varias son correctas.';

create index if not exists exercise_options_exercise_order_idx
	on public.exercise_options (exercise_id, sort_order);

-- ---------------------------------------------------------------------------
-- Permisos y RLS
-- ---------------------------------------------------------------------------

alter table public.exercises enable row level security;
alter table public.exercise_options enable row level security;

revoke all on public.exercises from anon, authenticated;
revoke all on public.exercise_options from anon, authenticated;

-- Solo lectura, igual que el resto del contenido docente.
grant select on public.exercises to authenticated;
grant select on public.exercise_options to authenticated;

grant all on public.exercises to service_role;
grant all on public.exercise_options to service_role;

drop policy if exists "exercises: contenido de solo lectura" on public.exercises;
create policy "exercises: contenido de solo lectura"
	on public.exercises
	for select
	to authenticated
	using (true);

drop policy if exists "exercise_options: contenido de solo lectura" on public.exercise_options;
create policy "exercise_options: contenido de solo lectura"
	on public.exercise_options
	for select
	to authenticated
	using (true);
