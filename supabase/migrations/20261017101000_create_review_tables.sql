-- Fase 2 — Motor de repetición.
-- Tarjetas personales, historial de intentos y las funciones que los guardan de
-- forma coherente.
--
-- Decisiones:
--   - El algoritmo (FSRS, con `ts-fsrs`) se ejecuta en el cliente. Aquí solo se
--     persiste el estado que calcula; el estado son campos sueltos, no un blob.
--   - Estado e historial se guardan en una sola transacción mediante
--     `benkyo_record_review`, con clave de idempotencia para que un doble envío
--     o un reintento no avance la tarjeta dos veces.
--   - Las funciones son `security invoker`: siguen sujetas a RLS, así que un
--     usuario nunca puede tocar tarjetas ajenas.
--
-- Requisitos previos:
--   - `20261017100000_create_learning_content_tables.sql` aplicada antes.

-- ---------------------------------------------------------------------------
-- review_cards
-- ---------------------------------------------------------------------------

create table if not exists public.review_cards (
	id uuid primary key default gen_random_uuid(),
	account_id uuid not null references public.accounts (id) on delete cascade,
	learning_item_id uuid not null references public.learning_items (id) on delete cascade,
	direction text not null default 'recognition',
	card_type text not null default 'meaning',
	due_at timestamptz not null default now(),
	stability double precision not null default 0,
	difficulty double precision not null default 0,
	elapsed_days integer not null default 0,
	scheduled_days integer not null default 0,
	learning_steps integer not null default 0,
	reps integer not null default 0,
	lapses integer not null default 0,
	state smallint not null default 0 check (state between 0 and 3),
	last_review_at timestamptz,
	suspended_at timestamptz,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	-- Identifica de forma estable la modalidad: una misma palabra puede tener
	-- varias tarjetas (por ejemplo, reconocer y producir).
	unique (account_id, learning_item_id, direction, card_type)
);

comment on table public.review_cards is
	'Tarjeta de repaso de un usuario para un elemento de aprendizaje. Guarda el estado del algoritmo FSRS.';
comment on column public.review_cards.state is
	'Estado FSRS: 0 nuevo, 1 aprendiendo, 2 repaso, 3 reaprendiendo.';
comment on column public.review_cards.due_at is
	'Próximo repaso. Una tarjeta vencida es la que tiene due_at <= now().';
comment on column public.review_cards.suspended_at is
	'Si no es nulo, la tarjeta está suspendida y no entra en las sesiones.';
comment on column public.review_cards.direction is
	'Sentido de la pregunta (por ejemplo, recognition).';
comment on column public.review_cards.card_type is
	'Habilidad que se practica (por ejemplo, meaning).';

-- Consulta principal: tarjetas vencidas de un usuario.
create index if not exists review_cards_account_due_idx
	on public.review_cards (account_id, due_at)
	where suspended_at is null;

drop trigger if exists review_cards_set_updated_at on public.review_cards;
create trigger review_cards_set_updated_at
	before update on public.review_cards
	for each row
	execute function public.benkyo_set_updated_at();

-- ---------------------------------------------------------------------------
-- review_logs
-- ---------------------------------------------------------------------------

create table if not exists public.review_logs (
	id uuid primary key default gen_random_uuid(),
	account_id uuid not null references public.accounts (id) on delete cascade,
	review_card_id uuid not null references public.review_cards (id) on delete cascade,
	reviewed_at timestamptz not null default now(),
	rating smallint not null check (rating between 1 and 4),
	response_time_ms integer check (response_time_ms >= 0),
	previous_due_at timestamptz,
	next_due_at timestamptz,
	algorithm_version text,
	idempotency_key text,
	created_at timestamptz not null default now(),
	-- Un mismo intento no se registra dos veces. Los nulos no chocan entre sí.
	unique (account_id, idempotency_key)
);

comment on table public.review_logs is
	'Historial de intentos de repaso. Un registro por calificación guardada.';
comment on column public.review_logs.rating is
	'Calificación FSRS: 1 otra vez, 2 difícil, 3 bien, 4 fácil.';
comment on column public.review_logs.idempotency_key is
	'Evita duplicar un intento reintentado o reenviado.';

create index if not exists review_logs_account_reviewed_idx
	on public.review_logs (account_id, reviewed_at desc);

create index if not exists review_logs_card_idx
	on public.review_logs (review_card_id);

-- ---------------------------------------------------------------------------
-- Permisos y RLS
-- ---------------------------------------------------------------------------

alter table public.review_cards enable row level security;
alter table public.review_logs enable row level security;

revoke all on public.review_cards from anon, authenticated;
revoke all on public.review_logs from anon, authenticated;

-- El cliente necesita insertar (crear tarjetas nuevas), leer y actualizar
-- (suspender). Las revisiones se guardan por la función de abajo para que el
-- cambio de estado y el historial sean una sola transacción.
grant select, insert, update on public.review_cards to authenticated;
grant select, insert on public.review_logs to authenticated;

grant all on public.review_cards to service_role;
grant all on public.review_logs to service_role;

drop policy if exists "review_cards: leer las propias" on public.review_cards;
create policy "review_cards: leer las propias"
	on public.review_cards
	for select
	to authenticated
	using (account_id = (select public.benkyo_current_account_id()));

drop policy if exists "review_cards: crear las propias" on public.review_cards;
create policy "review_cards: crear las propias"
	on public.review_cards
	for insert
	to authenticated
	with check (account_id = (select public.benkyo_current_account_id()));

drop policy if exists "review_cards: actualizar las propias" on public.review_cards;
create policy "review_cards: actualizar las propias"
	on public.review_cards
	for update
	to authenticated
	using (account_id = (select public.benkyo_current_account_id()))
	with check (account_id = (select public.benkyo_current_account_id()));

drop policy if exists "review_logs: leer los propios" on public.review_logs;
create policy "review_logs: leer los propios"
	on public.review_logs
	for select
	to authenticated
	using (account_id = (select public.benkyo_current_account_id()));

drop policy if exists "review_logs: crear los propios" on public.review_logs;
create policy "review_logs: crear los propios"
	on public.review_logs
	for insert
	to authenticated
	with check (account_id = (select public.benkyo_current_account_id()));

-- ---------------------------------------------------------------------------
-- Guardar una revisión (estado + historial) en una transacción
-- ---------------------------------------------------------------------------

create or replace function public.benkyo_record_review(
	p_card_id uuid,
	p_rating smallint,
	p_reviewed_at timestamptz,
	p_next_due_at timestamptz,
	p_state smallint,
	p_stability double precision,
	p_difficulty double precision,
	p_elapsed_days integer,
	p_scheduled_days integer,
	p_learning_steps integer,
	p_reps integer,
	p_lapses integer,
	p_last_review_at timestamptz,
	p_algorithm_version text,
	p_idempotency_key text
)
returns public.review_cards
language plpgsql
security invoker
set search_path = ''
as $$
declare
	v_card public.review_cards;
	v_previous_due_at timestamptz;
begin
	-- Bloquea la fila: dos envíos simultáneos de la misma revisión se serializan
	-- en lugar de avanzar la tarjeta dos veces.
	select *
		into v_card
		from public.review_cards
		where id = p_card_id
		for update;

	if not found then
		raise exception 'La tarjeta no existe o no es tuya'
			using errcode = '42501';
	end if;

	-- Si esta revisión ya se registró, devuelve la tarjeta tal y como quedó.
	if exists (
		select 1
			from public.review_logs
			where account_id = v_card.account_id
				and idempotency_key = p_idempotency_key
	) then
		return v_card;
	end if;

	v_previous_due_at := v_card.due_at;

	update public.review_cards
		set due_at = p_next_due_at,
			stability = p_stability,
			difficulty = p_difficulty,
			elapsed_days = p_elapsed_days,
			scheduled_days = p_scheduled_days,
			learning_steps = p_learning_steps,
			reps = p_reps,
			lapses = p_lapses,
			state = p_state,
			last_review_at = p_last_review_at
		where id = p_card_id
		returning * into v_card;

	insert into public.review_logs (
		account_id,
		review_card_id,
		reviewed_at,
		rating,
		previous_due_at,
		next_due_at,
		algorithm_version,
		idempotency_key
	) values (
		v_card.account_id,
		p_card_id,
		p_reviewed_at,
		p_rating,
		v_previous_due_at,
		p_next_due_at,
		p_algorithm_version,
		p_idempotency_key
	);

	return v_card;
end;
$$;

comment on function public.benkyo_record_review(
	uuid, smallint, timestamptz, timestamptz, smallint, double precision,
	double precision, integer, integer, integer, integer, integer, timestamptz,
	text, text
) is
	'Guarda en una transacción el estado nuevo de una tarjeta y su registro en el historial. Idempotente por p_idempotency_key.';

revoke all on function public.benkyo_record_review(
	uuid, smallint, timestamptz, timestamptz, smallint, double precision,
	double precision, integer, integer, integer, integer, integer, timestamptz,
	text, text
) from public, anon;
grant execute on function public.benkyo_record_review(
	uuid, smallint, timestamptz, timestamptz, smallint, double precision,
	double precision, integer, integer, integer, integer, integer, timestamptz,
	text, text
) to authenticated;

-- ---------------------------------------------------------------------------
-- Crear tarjetas nuevas a partir del contenido disponible
-- ---------------------------------------------------------------------------

create or replace function public.benkyo_create_new_cards(p_limit integer)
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

	if p_limit is null or p_limit <= 0 then
		return 0;
	end if;

	-- Una tarjeta por elemento que todavía no tenga ninguna. `on conflict`
	-- protege frente a dos llamadas simultáneas.
	insert into public.review_cards (account_id, learning_item_id)
	select v_account_id, li.id
		from public.learning_items li
		where not exists (
			select 1
				from public.review_cards rc
				where rc.account_id = v_account_id
					and rc.learning_item_id = li.id
		)
		order by li.created_at, li.id
		limit p_limit
	on conflict (account_id, learning_item_id, direction, card_type) do nothing;

	get diagnostics v_created = row_count;
	return v_created;
end;
$$;

comment on function public.benkyo_create_new_cards(integer) is
	'Crea tarjetas nuevas (sin repasar todavía) para elementos que aún no tengan tarjeta. Devuelve cuántas creó.';

revoke all on function public.benkyo_create_new_cards(integer) from public, anon;
grant execute on function public.benkyo_create_new_cards(integer) to authenticated;
