# Benkyo

Personal web app for learning Japanese: vocabulary, kanji, grammar and reading, with spaced repetition (FSRS), courses with exercises, a dictionary and progress tracking. Responsive (mobile and desktop), interface in Spanish.

Built with Astro, React, TypeScript, Tailwind CSS and Supabase.

## 🚀 Getting Started

```sh
bun install
cp .env.example .env   # fill in your own values
bun dev
```

## 🔐 Cuentas

La identidad vive en la tabla compartida `accounts` del proyecto de Supabase: las
mismas cuentas sirven para los demás proyectos de esa base de datos. Se entra con
usuario y contraseña desde `/login`; no hace falta correo electrónico (internamente
se usa `usuario@app.local`).

## 💾 Copia de seguridad y recuperación

Desde `/profile` → «Copia de seguridad» se descarga un JSON con las tarjetas, el
historial de repasos, el progreso de las lecciones y los ajustes de la cuenta. No
incluye el contenido lingüístico ni los cursos: viven en `supabase/seed.sql` y
son compartidos.

Para restaurar una copia:

1. Inicia sesión con la cuenta de destino y averigua su `accounts.id`.
2. En el SQL Editor, importa las filas del JSON en `review_cards`,
   `review_logs` y `lesson_progress`, sustituyendo `account_id` por el de la
   cuenta de destino. Los `id` se pueden conservar.
3. Importa primero `review_cards` y después `review_logs`: el historial
   referencia la tarjeta.
4. Si reimportas sobre datos existentes, usa `on conflict … do update` o vacía
   antes las filas de esa cuenta. `review_logs` tiene una clave única por
   `(account_id, idempotency_key)`.

Además de la exportación, Supabase hace copias automáticas según el plan. Para
una copia manual completa se puede usar `pg_dump` con la cadena de conexión. El
contenido se reconstruye aplicando las migraciones en orden y después
`seed.sql` (y `reviewed.sql` para dejar el estado editorial revisado).

## 📖 Lectura

`/reading` reúne textos cortos por nivel, además de tres textos de práctica de
unos 5 minutos (`mi-familia`, `un-dia-de-lluvia` y `viaje-a-kioto`). Cada texto
se lee como una página continua, con furigana configurable y traducción a
demanda. Los tokens de cada frase abren un panel con la lectura, el significado
y la opción de añadir la palabra al estudio. El contenido vive en `seed.sql` y es
compartido.

## 🧞 Commands

All commands are run from the root of the project:

| Command               | Action                                           |
| :-------------------- | :----------------------------------------------- |
| `bun install`         | Installs dependencies                            |
| `bun dev`             | Starts local dev server at `localhost:4321`      |
| `bun build`           | Build your production site to `./dist/`          |
| `bun preview`         | Preview your build locally, before deploying     |
| `bun test`            | Runs unit tests (Vitest)                         |
| `bun lint`            | Checks code with ESLint                          |
| `bun format`          | Formats files with Prettier                      |
| `bun astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `bun astro -- --help` | Get help using the Astro CLI                     |

## 👀 Want to learn more?

Feel free to check [Astro's documentation](https://docs.astro.build).
