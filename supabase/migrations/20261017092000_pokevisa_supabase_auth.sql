-- PokéVisa pasa a Supabase Auth (mismo esquema que viplay/laregion).
--
-- Hasta ahora PokéVisa autenticaba por su cuenta: guardaba un SHA-256 de la
-- contraseña en `accounts.password_hash` y el cliente lo leía para filtrar en el
-- login. Eso obligaba a que `password_hash` fuese legible por `anon` (política
-- `using (true)` de la migración 003 de PokéVisa), lo cual exponía el hash de
-- todas las cuentas.
--
-- Al pasar a Supabase Auth la contraseña la gestiona `auth.users`, así que la
-- columna y la RPC heredada desaparecen. Las tres filas existentes ya tienen
-- `auth_id`, con lo que no hay que migrar datos.
--
-- ORDEN DE APLICACIÓN: aplicar DESPUÉS de desplegar el cliente de PokéVisa con
-- el nuevo `src/lib/auth.js`. El cliente antiguo lee y escribe `password_hash`,
-- de modo que sin la columna fallarían el login y el registro.

-- 1) `ensure_account_link` deja de escribir la contraseña.
--    Se elimina primero la columna (era NOT NULL y sin valor por defecto) para
--    que el `insert` de la función no necesite indicarla, y después se redefine.
alter table public.accounts drop column if exists password_hash;

create or replace function public.ensure_account_link(
  p_username text,
  p_display_name text
) returns public.accounts
language plpgsql
security definer
set search_path = public
as $$
declare
  v_account public.accounts;
begin
  select * into v_account
  from public.accounts
  where auth_id = auth.uid();

  if v_account.id is null then
    insert into public.accounts (username, display_name, auth_id)
    values (p_username, p_display_name, auth.uid())
    returning * into v_account;
  else
    update public.accounts
    set username = p_username,
        display_name = coalesce(nullif(p_display_name, ''), display_name)
    where id = v_account.id
    returning * into v_account;
  end if;

  return v_account;
end;
$$;

-- 2) La RPC de cambio de contraseña ya no se usa: ahora es
--    `supabase.auth.updateUser({ password })` en el cliente.
drop function if exists public.change_password(uuid, text, text);

-- 3) Los clientes dejan de escribir en `accounts`. El alta pasa por
--    `ensure_account_link` (security definer) y el mantenimiento por
--    `service_role`, que no se ven afectados por estos revoke.
revoke insert, update, delete on public.accounts from anon, authenticated;

-- 4) Se retiran las políticas permisivas de la migración 003 de PokéVisa. La
--    lectura de nombres sigue siendo pública porque hace falta para el
--    pre-chequeo de registro y para los nombres en el juego (amigos, buscador).
drop policy if exists "Accounts: read usernames" on public.accounts;
drop policy if exists "Accounts: insert own" on public.accounts;

create policy "accounts: leer cuentas"
  on public.accounts for select
  to anon, authenticated
  using (true);
