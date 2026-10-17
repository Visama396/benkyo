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
| `20261017091000_create_user_profiles.sql`        | Crea `user_profiles`, el perfil automático al registrarse y sus políticas RLS.                                                   |

## Aviso

Este proyecto comparte base de datos con proyectos anteriores (`wakfurewards`,
`pokevisa`, `viplay`, `civsgame`…), por lo que:

- Los ayudantes y disparadores propios llevan el prefijo `benkyo_`.
- No se eliminan tablas ajenas sin confirmarlo antes.
- Las tablas nuevas se crean con RLS activado y sin permisos para `anon`.
