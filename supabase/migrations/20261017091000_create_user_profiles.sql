-- Fase 1 — Base visual y autenticación.
-- Datos propios de Benkyo para cada usuario, enlazados a la tabla compartida
-- `accounts`.
--
-- La identidad NO se define aquí: la gestiona la tabla compartida `accounts`
-- (id, username, display_name, auth_id → auth.users), igual que en el resto de
-- proyectos de esta base de datos. El alta de la fila y su enlace con el
-- usuario de Supabase Auth los hace la función existente
-- `public.ensure_account_link(p_username, p_display_name)`.
--
-- Requisitos previos:
--   - `accounts` existe (la creó otro proyecto de esta base de datos).
--   - `20261017090000_drop_legacy_learning_tables.sql` aplicada antes.

-- ---------------------------------------------------------------------------
-- Identidad del usuario actual
-- ---------------------------------------------------------------------------

-- Traduce `auth.uid()` (Supabase Auth) a la clave que usan las tablas propias:
-- `accounts.id`. Centraliza la correspondencia para que todas las políticas RLS
-- de Benkyo se escriban igual, y para no depender de si `accounts` tiene RLS.
create or replace function public.benkyo_current_account_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
	select id from public.accounts where auth_id = (select auth.uid());
$$;

comment on function public.benkyo_current_account_id() is
	'Devuelve el accounts.id del usuario autenticado actual, o null si no hay sesión.';

revoke all on function public.benkyo_current_account_id() from public;
grant execute on function public.benkyo_current_account_id() to authenticated;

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
	account_id uuid primary key references public.accounts (id) on delete cascade,
	interface_language text not null default 'es',
	daily_goal integer not null default 20 check (daily_goal >= 0),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

comment on table public.user_profiles is
	'Ajustes de Benkyo por usuario. La identidad vive en `accounts`; aquí solo se guarda lo propio de esta aplicación.';

comment on column public.user_profiles.daily_goal is
	'Objetivo diario de repasos. Configurable por el usuario.';

drop trigger if exists user_profiles_set_updated_at on public.user_profiles;
create trigger user_profiles_set_updated_at
	before update on public.user_profiles
	for each row
	execute function public.benkyo_set_updated_at();

-- ---------------------------------------------------------------------------
-- Permisos y RLS
-- ---------------------------------------------------------------------------

alter table public.user_profiles enable row level security;

-- Son datos privados: sin acceso anónimo.
revoke all on public.user_profiles from anon;
grant select, insert, update on public.user_profiles to authenticated;
grant all on public.user_profiles to service_role;

drop policy if exists "user_profiles: leer el propio perfil" on public.user_profiles;
create policy "user_profiles: leer el propio perfil"
	on public.user_profiles
	for select
	to authenticated
	using (account_id = (select public.benkyo_current_account_id()));

drop policy if exists "user_profiles: crear el propio perfil" on public.user_profiles;
create policy "user_profiles: crear el propio perfil"
	on public.user_profiles
	for insert
	to authenticated
	with check (account_id = (select public.benkyo_current_account_id()));

drop policy if exists "user_profiles: actualizar el propio perfil" on public.user_profiles;
create policy "user_profiles: actualizar el propio perfil"
	on public.user_profiles
	for update
	to authenticated
	using (account_id = (select public.benkyo_current_account_id()))
	with check (account_id = (select public.benkyo_current_account_id()));
