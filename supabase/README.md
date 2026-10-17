# Migraciones

Las migraciones se aplican a mano desde el **SQL Editor** del panel de Supabase
(el proyecto se comparte con proyectos anteriores y todavía no está enlazado a la CLI).

## Cómo aplicar una migración

1. Abrir el SQL Editor del proyecto.
2. Copiar el contenido del archivo de `migrations/`.
3. Ejecutarlo.
4. Comprobar el resultado y, si algo falla, corregirlo antes de continuar.

Aplicar los archivos **en orden de nombre** (la marca de tiempo los ordena).

## Historial

| Archivo                                             | Contenido                                                                                                                                                                                                         |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `20261017090000_drop_legacy_learning_tables.sql`    | Elimina las tablas de un proyecto de aprendizaje anterior: `courses`, `lessons`, `lesson_content_blocks`, `lesson_tags`, `tags`.                                                                                  |
| `20261017091000_create_user_profiles.sql`           | `benkyo_current_account_id()`, `benkyo_set_updated_at()`, la tabla `user_profiles` (clave `account_id`) y sus políticas RLS.                                                                                      |
| `20261017092000_pokevisa_supabase_auth.sql`         | Pasa PokéVisa a Supabase Auth: elimina `accounts.password_hash`, la RPC `change_password`, y endurece `accounts` (sin escritura desde el cliente). Aplicar **después** de desplegar el nuevo cliente de PokéVisa. |
| `20261017100000_create_learning_content_tables.sql` | Contenido lingüístico mínimo: `learning_items`, `vocabulary` y `vocabulary_readings`. Solo lectura desde el cliente.                                                                                              |
| `20261017101000_create_review_tables.sql`           | Motor de repetición: `review_cards`, `review_logs` y las funciones `benkyo_record_review` (guarda estado e historial en una transacción, idempotente) y `benkyo_create_new_cards`.                                |

## Datos de ejemplo

`seed.sql` inserta una lista corta de vocabulario N5 para poder probar la sesión
de estudio mientras no existe el contenido real (Fase 3). Se ejecuta igual que
una migración, **después** de `20261017100000_create_learning_content_tables.sql`,
y es idempotente: volver a ejecutarlo no duplica nada. Las filas quedan marcadas
con `source = 'seed'` para poder localizarlas y reemplazarlas.

## Identidad compartida

La identidad vive en la tabla compartida `accounts`, que **ya existe** y no se crea aquí:

- `accounts.id` es la clave que usan las tablas propias (`account_id`).
- `accounts.auth_id` enlaza con `auth.users` (índice único `idx_accounts_auth_id`).
- El alta y el enlace los hace `public.ensure_account_link(p_username, p_display_name)`,
  también existente; no se redefine en este proyecto.

Las contraseñas las gestiona Supabase Auth (`auth.users`). `accounts` no guarda
credenciales: la columna `password_hash` se eliminó en
`20261017092000_pokevisa_supabase_auth.sql`, junto con la RPC heredada
`change_password(uuid, text, text)`.

## Aviso

Este proyecto comparte base de datos con proyectos anteriores (`wakfurewards`,
`pokevisa`, `viplay`, `civsgame`…), por lo que:

- Los ayudantes y disparadores propios llevan el prefijo `benkyo_`.
- No se eliminan tablas ajenas sin confirmarlo antes.
- Las tablas nuevas se crean con RLS activado y sin permisos para `anon`.

### `accounts`: escritura cerrada

`accounts` tiene RLS activado y los clientes (`anon`, `authenticated`) **solo**
pueden leer. La escritura pasa por `ensure_account_link` (security definer) y por
`service_role`. La lectura sigue siendo pública porque los nombres (`username`,
`display_name`) son datos del juego: pre-chequeo de registro en viplay/benkyo y
amigos/buscador en PokéVisa. No queda ninguna columna sensible que exponer.

Pendiente, fuera del alcance de Benkyo: las tablas propias de PokéVisa
(`player_profiles`, `player_team`, `saved_dungeons`, `friends`…) siguen con
políticas `using (true)`, así que cualquier `anon` puede leerlas y escribirlas por
`id`. Mismo patrón heredado; conviene endurecerlo cuando se retome ese proyecto.
