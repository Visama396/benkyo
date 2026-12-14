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

| Archivo                                                  | Contenido                                                                                                                                                                                                         |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `20261017090000_drop_legacy_learning_tables.sql`         | Elimina las tablas de un proyecto de aprendizaje anterior: `courses`, `lessons`, `lesson_content_blocks`, `lesson_tags`, `tags`.                                                                                  |
| `20261017091000_create_user_profiles.sql`                | `benkyo_current_account_id()`, `benkyo_set_updated_at()`, la tabla `user_profiles` (clave `account_id`) y sus políticas RLS.                                                                                      |
| `20261017092000_pokevisa_supabase_auth.sql`              | Pasa PokéVisa a Supabase Auth: elimina `accounts.password_hash`, la RPC `change_password`, y endurece `accounts` (sin escritura desde el cliente). Aplicar **después** de desplegar el nuevo cliente de PokéVisa. |
| `20261017100000_create_learning_content_tables.sql`      | Contenido lingüístico mínimo: `learning_items`, `vocabulary` y `vocabulary_readings`. Solo lectura desde el cliente.                                                                                              |
| `20261017101000_create_review_tables.sql`                | Motor de repetición: `review_cards`, `review_logs` y las funciones `benkyo_record_review` (guarda estado e historial en una transacción, idempotente) y `benkyo_create_new_cards`.                                |
| `20261017102000_create_kana_and_kanji_tables.sql`        | Añade el tipo `kana` a `learning_items` y crea `kana`, `kanji`, `kanji_readings` y `vocabulary_kanji`. Solo lectura desde el cliente.                                                                             |
| `20261017103000_create_grammar_and_example_tables.sql`   | Crea `grammar_points`, `example_sentences`, `vocabulary_examples` y `grammar_examples`. Solo lectura desde el cliente.                                                                                            |
| `20261017104000_create_course_tables.sql`                | Cursos y progreso: `courses`, `lessons`, `lesson_items`, `lesson_progress` y las funciones `benkyo_start_lesson` y `benkyo_complete_lesson` (completa la lección y crea sus tarjetas).                            |
| `20261018100000_create_exercise_tables.sql`              | Ejercicios: `exercises` y `exercise_options`, de solo lectura desde el cliente. La corrección se hace en el navegador (ADR-024).                                                                                  |
| `20261018101000_create_dictionary_card_function.sql`     | Diccionario: `benkyo_create_card`, que añade al estudio un elemento concreto de forma idempotente (`security invoker`).                                                                                           |
| `20261018102000_revoke_anon_execute_current_account.sql` | Cierra el permiso público de `benkyo_current_account_id()`: sin sesión devolvía `null`, pero no debe ser invocable por `anon`. Idempotente.                                                                       |
| `20261126100000_create_reading_tables.sql`               | Lectura graduada: `reading_texts`, `reading_sentences` y `reading_tokens`. El contenido es compartido y de solo lectura desde el cliente.                                                                         |

## Datos de ejemplo

`seed.sql` inserta el contenido inicial del curso: los 92 kana (hiragana y
katakana), 483 kanji con sus lecturas, 733 palabras N5 con sus relaciones con los
kanji, 79 puntos de gramática con 211 frases de ejemplo, 90 ejercicios (74 de
opción múltiple y 16 de escritura), un curso con 19 lecciones y 11 textos de lectura
con 76 frases y 554 tokens. Tres de los textos (`mi-familia`, `un-dia-de-lluvia`
y `viaje-a-kioto`) son de práctica larga, de unas 5 minutos.

Los kana se estudian en dos lecciones (una por silabario) con el gojūon entero en
cuadrícula. Sus 15 ejercicios por lección no se escriben a mano: la sección 6 del
seed los genera a partir del propio contenido, con distractores de la misma fila
del silabario. Al volver a ejecutar el seed, las antiguas lecciones de kana
(`hiragana-1/2/3`, `katakana-1/2/3`) se eliminan y sus elementos y ejercicios se
van con ellas; las tarjetas ya creadas se conservan, porque apuntan al elemento,
no a la lección.

Es contenido de borrador: cada fila nace con `review_status = 'draft'` y pasa a
`'reviewed'` cuando se revisa. El vocabulario queda marcado con
`source = 'seed'` para poder localizarlo y reemplazarlo.

Se ejecuta igual que una migración, **después** de
`20261126100000_create_reading_tables.sql`, y es idempotente: volver a ejecutarlo
no duplica nada. La sección 7 comprueba que los tokens de cada frase reconstruyen
el texto japonés y falla si no coinciden.

## Contenido revisado

`reviewed.sql` marca como revisado el contenido del seed. Cada fila nace en
`draft` y el paso a `reviewed` lo da una persona después de revisarla (ADR-029),
así que el seed no lo hace por su cuenta. Se ejecuta una vez, **después** del
seed, y es idempotente: solo toca lo que siga en `draft`.

Se aplicó el 18/10/2026: las 188 filas iniciales (53 palabras, 92 kana, 30 kanji,
6 puntos de gramática y 7 frases de ejemplo) quedaron en `reviewed`. El contenido
añadido después nace en `draft`: hay que revisarlo en `/review` y volver a
ejecutar `reviewed.sql` para cerrarlo. Eso incluye la ampliación de lectura
(27 kanji, 23 palabras, 5 puntos de gramática, 8 frases y 4 textos), la segunda
ampliación (95 palabras, 12 puntos de gramática, 16 frases, 3 lecciones, 12
ejercicios y 3 textos largos), la cuarta ampliación (50 palabras, 12 puntos de
gramática, 58 frases y 4 textos), la quinta ampliación (81 palabras, 12 puntos
de gramática, 58 frases de ejemplo, 6 lecciones y 24 ejercicios) y la sexta
ampliación (207 kanji, 431 palabras, 32 puntos de gramática, 64 frases de ejemplo,
3 lecciones y 12 ejercicios).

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
