# Benkyo

Personal web app for learning Japanese: vocabulary, kanji, grammar and reading, with spaced repetition (FSRS), courses with exercises, a dictionary and progress tracking. Responsive (mobile and desktop), interface in Spanish.

Built with Astro, React, TypeScript, Tailwind CSS and Supabase.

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
