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

| Archivo                                          | Contenido                                                                                                                        |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `20261017090000_drop_legacy_learning_tables.sql` | Elimina las tablas de un proyecto de aprendizaje anterior: `courses`, `lessons`, `lesson_content_blocks`, `lesson_tags`, `tags`. |
| `20261017091000_create_user_profiles.sql`        | `benkyo_current_account_id()`, `benkyo_set_updated_at()`, la tabla `user_profiles` (clave `account_id`) y sus políticas RLS.     |

## Identidad compartida

La identidad vive en la tabla compartida `accounts`, que **ya existe** y no se crea aquí:

- `accounts.id` es la clave que usan las tablas propias (`account_id`).
- `accounts.auth_id` enlaza con `auth.users` (índice único `idx_accounts_auth_id`).
- El alta y el enlace los hace `public.ensure_account_link(p_username, p_display_name)`,
  también existente; no se redefine en este proyecto.

## Aviso

Este proyecto comparte base de datos con proyectos anteriores (`wakfurewards`,
`pokevisa`, `viplay`, `civsgame`…), por lo que:

- Los ayudantes y disparadores propios llevan el prefijo `benkyo_`.
- No se eliminan tablas ajenas sin confirmarlo antes.
- Las tablas nuevas se crean con RLS activado y sin permisos para `anon`.

### Pendiente de revisar: `accounts` sin RLS

A fecha de hoy, la clave anónima (pública, viaja al navegador) permite leer todas las
filas de `accounts`, incluida la columna `password_hash`. Es una situación heredada de
los otros proyectos y afecta a todos los que comparten la base de datos.

Opciones a valorar antes de tocar la tabla:

1. Activar RLS en `accounts` con una política de lectura de la fila propia
   (`auth_id = auth.uid()`). Hay que verificar antes cada proyecto que la usa.
2. Vaciar `password_hash` de las filas que ya usan Supabase Auth (`auth_id` no nulo),
   porque ese valor queda en desuso y no debe seguir almacenado.
