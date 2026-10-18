-- Fase 4 — Diccionario.
-- Añadir al estudio un elemento concreto encontrado en el diccionario.
--
-- Decisiones:
--   - El diccionario busca en memoria sobre el catálogo (que es pequeño y
--     curado), así que la única escritura que hace falta es crear la tarjeta.
--   - Se crea con una función, no con un `insert` directo desde el cliente:
--     el cliente no conoce su `account_id`, y así la operación es idempotente
--     («añadir al estudio» dos veces devuelve la misma tarjeta, sin duplicar).
--   - Es `security invoker`: sigue sujeta a RLS, así que nunca puede crear una
--     tarjeta para otra cuenta.
--
-- Requisitos previos:
--   - `20261017101000_create_review_tables.sql` aplicada antes (usa
--     `review_cards` y `benkyo_current_account_id`).

-- ---------------------------------------------------------------------------
-- benkyo_create_card
-- ---------------------------------------------------------------------------

create or replace function public.benkyo_create_card(p_learning_item_id uuid)
returns public.review_cards
language plpgsql
security invoker
set search_path = ''
as $$
declare
	v_account_id uuid := public.benkyo_current_account_id();
	v_card public.review_cards;
begin
	if v_account_id is null then
		raise exception 'Sin sesión' using errcode = '42501';
	end if;

	if p_learning_item_id is null
		or not exists (
			select 1
				from public.learning_items
				where id = p_learning_item_id
		)
	then
		raise exception 'El elemento no existe' using errcode = '23503';
	end if;

	-- Si ya hay tarjeta, se devuelve tal cual (idempotente).
	select *
		into v_card
		from public.review_cards
		where account_id = v_account_id
			and learning_item_id = p_learning_item_id
			and direction = 'recognition'
			and card_type = 'meaning';

	if found then
		return v_card;
	end if;

	-- `on conflict` protege frente a dos llamadas simultáneas.
	insert into public.review_cards (account_id, learning_item_id)
		values (v_account_id, p_learning_item_id)
		on conflict (account_id, learning_item_id, direction, card_type)
			do nothing
		returning * into v_card;

	if v_card.id is null then
		select *
			into v_card
			from public.review_cards
			where account_id = v_account_id
				and learning_item_id = p_learning_item_id
				and direction = 'recognition'
				and card_type = 'meaning';
	end if;

	return v_card;
end;
$$;

comment on function public.benkyo_create_card(uuid) is
	'Añade al estudio un elemento concreto. Idempotente: si ya existe la tarjeta, la devuelve sin duplicarla.';

revoke all on function public.benkyo_create_card(uuid) from public, anon;
grant execute on function public.benkyo_create_card(uuid) to authenticated;
