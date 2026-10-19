-- Fase 5 — Estabilización.
--
-- `benkyo_current_account_id()` traduce `auth.uid()` al `accounts.id` del
-- usuario con sesión. Debe poder invocarse solo con sesión: sin ella devuelve
-- `null`, así que no expone ningún dato, pero tampoco debe ser una función
-- pública.
--
-- La migración `20261017091000` ya lo revocaba; esta lo vuelve a dejar en el
-- estado previsto en la base aplicada, por si el permiso público por defecto
-- sobrevivió al alta de la función. Es idempotente.
--
-- Requisitos previos:
--   - `20261017091000_create_user_profiles.sql` aplicada antes.

revoke all on function public.benkyo_current_account_id() from public, anon;
grant execute on function public.benkyo_current_account_id() to authenticated;
