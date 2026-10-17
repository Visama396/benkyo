-- Fase 1 — Base visual y autenticación.
-- Perfil personal vinculado a Supabase Auth, con RLS activado.
--
-- Se aplica después de `20261017090000_drop_legacy_learning_tables.sql`.

-- ---------------------------------------------------------------------------
-- Utilidad compartida: mantener `updated_at` al día.
-- Se reutilizará en las tablas de las siguientes fases.
--
-- Nota: este proyecto comparte base de datos con proyectos anteriores, así que
-- los ayudantes llevan el prefijo `benkyo_` para no sobrescribir funciones
-- ajenas con el mismo propósito. Al desaparecer esos proyectos, se pueden
-- renombrar sin prefijo.
-- ---------------------------------------------------------------------------

create or replace function public.benkyo_set_updated_at()
returns trigger
language plpgsql
as $$
begin
	new.updated_at = now();
	return new;
end;
$$;

comment on function public.benkyo_set_updated_at() is
	'Asigna updated_at = now() antes de cada update.';

-- ---------------------------------------------------------------------------
-- user_profiles
-- ---------------------------------------------------------------------------

create table if not exists public.user_profiles (
	id uuid primary key references auth.users (id) on delete cascade,
	display_name text,
	interface_language text not null default 'es',
	daily_goal integer not null default 20 check (daily_goal >= 0),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

comment on table public.user_profiles is
	'Perfil del usuario. Una fila por usuario de Supabase Auth.';

comment on column public.user_profiles.daily_goal is
	'Objetivo diario de repasos. Configurable por el usuario.';

drop trigger if exists user_profiles_set_updated_at on public.user_profiles;
create trigger user_profiles_set_updated_at
	before update on public.user_profiles
	for each row
	execute function public.benkyo_set_updated_at();

-- ---------------------------------------------------------------------------
-- Perfil automático al crear un usuario
-- ---------------------------------------------------------------------------

create or replace function public.benkyo_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	insert into public.user_profiles (id, display_name)
	values (new.id, new.raw_user_meta_data ->> 'display_name')
	on conflict (id) do nothing;

	return new;
end;
$$;

comment on function public.benkyo_handle_new_user() is
	'Crea el perfil al registrarse un usuario nuevo.';

-- Nombre propio para no interferir con los disparadores de otros proyectos.
drop trigger if exists benkyo_on_auth_user_created on auth.users;
create trigger benkyo_on_auth_user_created
	after insert on auth.users
	for each row
	execute function public.benkyo_handle_new_user();

-- ---------------------------------------------------------------------------
-- Permisos y RLS
-- ---------------------------------------------------------------------------

alter table public.user_profiles enable row level security;

-- El perfil es privado: nadie lo lee sin autenticarse.
revoke all on public.user_profiles from anon;
grant select, insert, update on public.user_profiles to authenticated;
grant all on public.user_profiles to service_role;

drop policy if exists "user_profiles: leer el propio perfil" on public.user_profiles;
create policy "user_profiles: leer el propio perfil"
	on public.user_profiles
	for select
	to authenticated
	using ((select auth.uid()) = id);

drop policy if exists "user_profiles: crear el propio perfil" on public.user_profiles;
create policy "user_profiles: crear el propio perfil"
	on public.user_profiles
	for insert
	to authenticated
	with check ((select auth.uid()) = id);

drop policy if exists "user_profiles: actualizar el propio perfil" on public.user_profiles;
create policy "user_profiles: actualizar el propio perfil"
	on public.user_profiles
	for update
	to authenticated
	using ((select auth.uid()) = id)
	with check ((select auth.uid()) = id);
