# Proyecto: plataforma personal para aprender japonés

> Documento de dirección del proyecto. Fuente de verdad para decisiones, alcance, arquitectura, modelo de datos y progreso.

- **Estado:** Fase 5 — Estabilización (en curso)
- **Última actualización:** 2026-12-14
- **Stack previsto:** Astro, React, TypeScript, Tailwind CSS y Supabase
- **Objetivo:** construir una aplicación web personal, adaptable a móvil y escritorio, para aprender japonés mediante vocabulario, kanji, gramática, lectura y repetición espaciada.

---

## 1. Cómo utilizar este documento

Este archivo es la referencia principal del proyecto.

- Marca una tarea como completada únicamente cuando funcione y haya sido comprobada.
- Registra las decisiones importantes en la sección 15.
- Mantén el alcance del MVP acotado.
- Actualiza la sección 3 al terminar cada sesión de desarrollo.
- Si una decisión cambia, actualiza la sección correspondiente y registra el motivo.
- No marques como terminado algo solo porque compile: debe cumplir sus criterios de aceptación.

### Rutina recomendada

1. Lee el estado actual y el siguiente paso.
2. Elige una tarea pequeña.
3. Define cómo comprobarás que funciona.
4. Implementa y prueba.
5. Actualiza este documento.

---

## 2. Visión del producto

### Objetivo

Crear una herramienta personal que reúna:

- Repetición espaciada para vocabulario, kanji y gramática.
- Cursos con lecciones y ejercicios.
- Diccionario consultable.
- Ejemplos y textos contextualizados.
- Seguimiento del progreso.

El ciclo principal de aprendizaje será:

1. Consultar qué estudiar hoy.
2. Aprender contenido nuevo.
3. Practicar con ejercicios.
4. Repasar lo que corresponda.
5. Guardar el progreso.

### Público y plataforma

- **Público inicial:** uso personal.
- **Plataforma:** web adaptable a escritorio y móvil.
- **Idioma de interfaz:** español.
- **Idioma de aprendizaje:** japonés.
- **Nivel inicial:** principiante, con progresión hacia N5 y N4.
- **Trabajo local:** el código y la documentación deben estar disponibles sin conexión. El modo de estudio offline se desarrollará por separado.

### Principios de diseño

1. Contenido lingüístico fiable.
2. Aprender palabras en contexto siempre que sea posible.
3. Separar contenido, cursos, progreso y algoritmo.
4. Reutilizar los mismos datos en lecciones, tarjetas y ejercicios.
5. Proteger los datos personales.
6. Evitar tecnologías y abstracciones innecesarias.
7. Construir una aplicación funcional por fases.

---

## 3. Estado actual y siguiente paso

> Actualizar al terminar cada sesión.

- **Fase actual:** 5 — Estabilización (en curso), después de cerrar la Fase 4 y las mejoras de estudio (kana y repaso con opciones) y la revisión editorial.
- **Estado:** la aplicación se ejecuta, compila, pasa lint, formato y pruebas (191). La migración de lectura (`20261126100000`) ya está aplicada. El `seed.sql` con la sexta ampliación está en el repositorio y hay que reejecutarlo para cargar las palabras, la gramática y las lecciones nuevas. Verificado contra la API antes de la ampliación: 25/25 (bucle completo), 24/24 (ejercicios y progreso), 37/37 (diccionario), 24/24 (revisión de contenido), 12/12 (catálogo de respuestas del repaso) y 41/41 (lecciones de kana fusionadas).
- **Último hito:** sexta ampliación, rumbo a N5: 431 palabras nuevas (números, horas y fechas, contadores, adverbios, preguntas, saludos, verbos y adjetivos básicos, casa, escuela, transporte, comida, ropa, naturaleza, personas y lugares), 207 kanji nuevos para que cada palabra muestre todos sus caracteres (483 en total), 32 puntos de gramática (formas negativas y pasadas, や, など, をください, がほしい, dar y recibir con sus formas て, condicionales と/たら/ても, くらい, ほど, ずつ, propósito con に, etc.) con 64 frases de ejemplo, y 3 lecciones nuevas (`numeros-y-fechas`, `expresiones-diarias` y `transporte-y-objetos`) con 60 elementos y 12 ejercicios. Totales del seed: 733 palabras, 79 puntos de gramática, 211 frases de ejemplo, 19 lecciones, 90 ejercicios, 11 textos, 76 frases de lectura y 554 tokens. Comprobación estructural: 0 duplicados, 0 referencias huérfanas y paréntesis equilibrados. 191 pruebas en verde.
- **Trabajo en curso:** ninguno.
- **Siguiente paso:** reejecutar `seed.sql`; revisar el contenido nuevo en `/review` y ejecutar `reviewed.sql`; probar las lecciones nuevas con una sesión real.
- **Bloqueos:** ninguno; las migraciones se siguen aplicando a mano desde el panel.

### Registro de sesiones

| Fecha | Trabajo | Resultado | Siguiente paso |
|---|---|---|---|
| 2026-10-17 | Definición inicial del proyecto | Plan preparado | Inicializar el repositorio |
| 2026-10-17 | Fase 0: Astro + React + Tailwind + Netlify, Prettier + ESLint, Vitest, `.env.example` | Fase 0 completada y verificada con `build`, `lint`, `format:check` y `test` | Iniciar Fase 1: layout y navegación |
| 2026-10-17 | Fase 1: páginas de Inicio, Estudio, Cursos y Diccionario | Cuatro rutas creadas y verificadas (200 en dev, rutas prerenderizadas en `build`) | Crear la navegación adaptable |
| 2026-10-17 | Fase 1: layout principal con navegación adaptable | Barra lateral en escritorio, navegación inferior en móvil, enlace activo y enlace de salto al contenido; 11 pruebas en verde | Centralizar el cliente de Supabase |
| 2026-10-17 | Fase 1: cliente de Supabase centralizado y migraciones iniciales | Cliente con validación de variables, eliminación de tablas antiguas y `user_profiles` con RLS, pendientes de aplicar | Aplicar las migraciones en el panel |
| 2026-10-17 | Fase 1: identidad sobre la tabla compartida `accounts` | Migración reescrita con `account_id`, `benkyo_current_account_id()` y módulo de autenticación con 35 pruebas en verde | Aplicar las migraciones y montar la pantalla de acceso |
| 2026-10-17 | Seguridad: `accounts` expuesta sin RLS | Auditados sus lectores; PokéVisa pasa a Supabase Auth (cliente reescrito, migración `20261017092000` que elimina `password_hash` y cierra la escritura) | Aplicar la migración tras desplegar PokéVisa |
| 2026-10-17 | Fase 1: pantalla de acceso y menú de cuenta | `/login` con islote de React, menú de cuenta con cierre de sesión, redirección segura y 39 pruebas en verde; migraciones aplicadas y RLS verificado | Crear el perfil personal |
| 2026-10-17 | Arreglo del parpadeo de la navegación | `ClientRouter` y `transition:persist` en el menú de cuenta: la navegación ya no recarga la página y el menú no se reconstruye | Crear el perfil personal |
| 2026-10-17 | Fase 1: perfil personal (`/profile`) | Cambiar nombre visible y contraseña; el menú de cuenta se refresca por evento al guardar; 42 pruebas en verde | Iniciar la Fase 2 (motor de repetición) |
| 2026-10-17 | Cambio de contraseña más simple y seguro | Benkyo cierra las demás sesiones al cambiarla y avisa si ese paso falla; en viplay se deja de pedir la contraseña actual y también se cierran las demás sesiones; 46 pruebas en verde | Iniciar la Fase 2 (motor de repetición) |
| 2026-10-17 | Fase 2: motor de repetición con FSRS | Contenido mínimo (`learning_items`, `vocabulary`, `vocabulary_readings`), tarjetas e historial (`review_cards`, `review_logs`), programación con `ts-fsrs`, sesión de estudio en `/study` con calificaciones, suspensión, historial y guardado idempotente; `seed.sql` con vocabulario N5; 70 pruebas en verde | Aplicar las migraciones y el seed, y probar una sesión real |
| 2026-10-17 | Migraciones de la Fase 2 aplicadas y verificadas | 22 comprobaciones contra la API en verde: RLS anónimo, seed (14 palabras), contenido de solo lectura, creación de tarjetas sin duplicados, consulta con contenido incrustado, guardado e idempotencia, historial, suspensión y aislamiento entre usuarios; 71 pruebas en verde | Iniciar la Fase 3 (vocabulario, kanji y curso inicial) |
| 2026-10-17 | Fase 3, primera entrega: contenido, cursos y «Hoy» | Migraciones `20261017102000`–`20261017104000` (kana, kanji y lecturas, gramática y frases con sus relaciones, cursos, lecciones, `lesson_items` y `lesson_progress` con las funciones de empezar y completar); `seed.sql` con 92 kana, 30 kanji, 53 palabras N5, 6 puntos de gramática con ejemplos y un curso de 10 lecciones; `CardContent` generalizado a kana/kanji/gramática; catálogo de cursos, vista de lección y la página «Hoy» con datos reales; 88 pruebas en verde | Aplicar las migraciones y el seed, y verificar el bucle completo |
| 2026-10-18 | Fase 3, migraciones y seed aplicados y verificados | 25 comprobaciones contra la API en verde: contenido (92 kana, 30 kanji, 57 lecturas, 53 palabras, 41 relaciones palabra-kanji, 6 gramática, 7 frases, 1 curso, 10 lecciones, 127 elementos); RLS (contenido invisible sin sesión, sin escritura); catálogo y consulta de lección con ejemplos incrustados; `benkyo_start_lesson` y `benkyo_complete_lesson` (15 tarjetas sin duplicar al repetir); tarjeta de kana con su carácter; aislamiento entre usuarios; cuenta temporal borrada al terminar | Segunda entrega de la Fase 3 (ejercicios y progreso detallado) y revisión del contenido |
| 2026-10-18 | Fase 3, segunda entrega: ejercicios y progreso | Migración `20261018100000` (`exercises` y `exercise_options`), sección 6 del `seed.sql` (14 ejercicios: 11 de opción múltiple y 3 de escritura), reglas puras de corrección en `src/domain/exercises`, islote `LessonExercises` dentro de la lección, página `/progress` con actividad diaria, tarjetas por tipo, errores frecuentes y lecciones completadas, quinta sección de navegación y utilidades de PostgREST compartidas (`rows.ts`); 110 pruebas en verde | Aplicar la migración y el seed, y verificar los ejercicios contra la API |
| 2026-10-18 | Fase 3, ejercicios y progreso aplicados y verificados | 24 comprobaciones contra la API en verde: 14 ejercicios y 44 opciones en el seed (11 de opción múltiple, 3 de escritura), contenido invisible sin sesión y sin escritura desde el cliente, consulta de ejercicios con opciones y tipo de elemento, consulta de repasos y tarjetas para el progreso, 10 lecciones publicadas, progreso a cero en cuentas nuevas, contenido compartido y aislamiento entre cuentas; cuentas temporales borradas al terminar | Revisar el contenido (sigue en `draft`) y abrir la Fase 4 (diccionario) |
| 2026-10-18 | Fase 4: diccionario | Migración `20261018101000` (`benkyo_create_card`), búsqueda pura en memoria sobre el catálogo (`features/search/dictionary.ts`), conversión de romaji a hiragana (`domain/search/romaji.ts`), implementación Supabase del catálogo y el detalle (`lib/supabase/dictionary.ts`), islote de búsqueda con panel de detalle y acción de añadir al estudio (`components/dictionary/DictionarySearch.tsx`) y la página `/dictionary`; 133 pruebas en verde | Aplicar la migración, verificar contra la API y revisar el contenido |
| 2026-10-18 | Fase 4, migración aplicada y verificada | 37 comprobaciones contra la API en verde: catálogo completo visible solo con sesión (53 palabras, 30 kanji, 92 kana, 6 puntos de gramática) con sus lecturas; consultas de detalle con lecturas, ejemplos y relaciones palabra↔kanji; `benkyo_create_card` responde, es idempotente (una sola tarjeta por elemento), rechaza elementos inexistentes y no funciona sin sesión; la tarjeta nueva aparece en el estudio; cuenta temporal borrada al terminar | Revisar el contenido (sigue en `draft`) y abrir la Fase 5 (estabilización) |
| 2026-10-18 | Herramienta de revisión editorial (`/review`) | Página de solo lectura que agrupa el contenido por tipo con sus datos (lecturas, ejemplos, JLPT, notas) y marca qué sigue en `draft`; lógica pura en `features/content-review/`, consulta en `lib/supabase/content-review.ts` e islote `ContentReviewList`; enlace discreto desde el perfil; 141 pruebas en verde y 24 comprobaciones contra la API (188 filas, todas en borrador) | Revisar el contenido con la nueva pantalla y marcarlo desde el SQL Editor; abrir la Fase 5 |
| 2026-10-18 | Lecciones de kana: silabario completo y ejercicios generados | Las seis lecciones de kana se fusionan en `hiragana` y `katakana` (46 caracteres cada una); la lección se pinta como la cuadrícula del gojūon (`domain/learning/kana.ts` y `GojuonGrid`) y la sección 6 del seed genera 15 ejercicios de opción múltiple por silabario con distractores de la misma fila; validado el SQL contra un Postgres en memoria (10/10) y 154 pruebas en verde | Reejecutar el seed, verificar contra la API y seguir con el repaso de cuatro opciones |
| 2026-10-18 | Repaso con cuatro opciones | Las tarjetas de kana, palabras y kanji se preguntan con cuatro opciones (`features/reviews/card-quiz.ts`), con distractores del mismo tipo y de la misma fila del gojūon; acertar guarda «Bien» y fallar «Otra vez», y el resultado se muestra antes de pasar de tarjeta. El catálogo de respuestas se carga una vez por sesión (`getAnswerPool`); la gramática y las tarjetas sin tres distractores siguen con la autoevaluación de siempre. 163 pruebas en verde y 12/12 contra la API | Añadir la pronunciación con la voz del navegador |
| 2026-10-18 | Pronunciación con la voz del navegador | `lib/speech.ts` elige la voz japonesa y el texto que se pronuncia (la lectura, no el kanji suelto); `SpeakButton` y `useJapaneseSpeech` ocultan el botón si el sistema no tiene voz japonesa. Está en la cuadrícula de kana, las lecciones, el detalle del diccionario y las tarjetas de repaso (solo tras responder). 176 pruebas en verde | Reejecutar el seed, verificar las lecciones de kana y revisar el contenido en `draft` |
| 2026-10-18 | Contenido inicial revisado | Las 188 filas (53 palabras, 92 kana, 30 kanji, 6 puntos de gramática y 7 frases de ejemplo) pasan de `draft` a `reviewed` con el SQL de `supabase/reviewed.sql`, aplicado desde fuera de la app (el cliente sigue sin poder escribir contenido); quedan 0 filas en borrador | Reejecutar el seed, verificar las lecciones de kana contra la API y abrir la Fase 5 |
| 2026-10-18 | Lecciones de kana aplicadas y verificadas | Reejecutado el `seed.sql`: quedan 6 lecciones (`hiragana` y `katakana` con 46 elementos cada una, 15 ejercicios por silabario y 37 en total con 136 opciones) y desaparecen las antiguas. 41 comprobaciones contra la API en verde: silabario completo y filas del gojūon, cuatro opciones distintas con una sola correcta y correcta rotando de posición, distractores del mismo silabario y de la misma fila, `benkyo_complete_lesson` crea las 46 tarjetas, contenido compartido y tarjetas aisladas entre cuentas, cuentas temporales borradas | Abrir la Fase 5 (Estabilización) |
| 2026-11-26 | Fase 5: guardián de rutas y copia de seguridad | `AuthGuard` en el layout: sin sesión vuelve a `/login?next=…` y con sesión saca del formulario de acceso; RLS sigue siendo la protección real. `exportBackup()` descarga en JSON las tarjetas, los repasos y el progreso de lecciones, paginando el historial para no cortarlo en 1000 filas; el botón vive en `/profile`. Documentación de recuperación en `README.md` y `supabase/README.md`, y 9 pruebas nuevas (192 en total) | Probar recuperación de sesión y errores de red, usar la aplicación y cerrar la Fase 5 |
| 2026-11-28 | Lectura graduada y ampliación de contenido | Migraciones `20261126100000` (textos, frases y tokens) y `20261126101000` (frases guardadas con RLS); páginas `/reading`, `/reading/[slug]` y `/reading/saved`; islotes `ReadingLibrary`, `ReadingView` y `SavedPhrases`; lógica pura en `features/reading` y acceso Supabase en `lib/supabase/reading.ts`; enlace «Lectura» en la navegación. El seed añade 27 kanji, 23 palabras, 5 puntos de gramática, 8 frases de ejemplo, una lección nueva y 4 textos (16 frases, 100 tokens), con una comprobación SQL de que los tokens reconstruyen cada frase. La copia de seguridad pasa a la versión 2 e incluye `saved_phrases`. 11 pruebas nuevas (203 en total) | Aplicar las migraciones y el seed, revisar el contenido nuevo en `/review` y probar la lectura con una sesión real |
| 2026-11-29 | Textos largos de lectura y segunda ampliación de contenido | Migraciones de lectura aplicadas. Tres textos nuevos de 10 frases y unos 5 minutos (`mi-familia`, `un-dia-de-lluvia`, `viaje-a-kioto`) con 30 frases y 221 tokens enlazados al diccionario. La ampliación añade 95 palabras N5 (familia, clima, viajes, casa y verbos), 12 puntos de gramática (も, から, まで, が adversativo, ね/よ, demostrativos, います/あります, てください, ています, な, たい y かった), 16 frases de ejemplo, 3 lecciones (`la-familia`, `el-tiempo`, `de-viaje`) con 52 elementos y 12 ejercicios. El seed se validó contra un Postgres en memoria: 7 textos, 46 frases, 321 tokens, 0 desajustes y 0 tokens huérfanos; `reviewed.sql` deja 0 borradores | Reejecutar el seed, revisar en `/review` y probar los textos y las lecciones nuevas |
| 2026-12-01 | Lectura continua y retirada de funciones | Los textos se muestran como un único párrafo continuo, sin una tarjeta por frase. Se eliminan «Guardar frase», `/reading/saved` y la tabla `saved_phrases` (la migración deja de crearse); la copia de seguridad sube a la versión 3 sin esas filas. También se retira la pronunciación con la voz del navegador (ADR-032). El furigana se alinea por kanji y no anota el kana. 191 pruebas en verde | Probar «Mi día» y los textos largos con una sesión real |
| 2026-12-01 | Cuarta ampliación de contenido | 50 palabras N5 (rutina, escuela, comida, casa y estaciones), 12 puntos de gramática (に, で de medio, を de recorrido, から…まで, より, だけ, ながら, てから, ないでください, ませんか, ことがある y つもり) con 58 frases de ejemplo y relaciones con el vocabulario, y 4 textos nuevos (`el-desayuno`, `un-paseo-por-el-parque`, `la-biblioteca` y `el-invierno`) con 30 frases y 233 tokens. Totales: 221 palabras, 35 puntos de gramática, 89 frases de ejemplo, 11 textos, 76 frases de lectura y 554 tokens. Comprobación estructural de tokens y referencias: 0 desajustes | Reejecutar el seed y revisar el contenido nuevo |
| 2026-12-14 | Quinta ampliación de contenido | 81 palabras N5 (ciudad, salud, comida japonesa, trabajo, estudios y hobbies), 12 puntos de gramática (て, てもいい, てはいけない, なければならない, ので, のに, しか…ない, すぎる, そう, と思う, 前に/後で y とき) con 58 frases de ejemplo y relaciones con el vocabulario, y 6 lecciones nuevas (`la-ciudad`, `la-salud`, `la-comida-japonesa`, `el-trabajo`, `los-estudios` y `los-hobbies`) con 97 elementos y 24 ejercicios. Totales: 302 palabras, 47 puntos de gramática, 147 frases de ejemplo, 16 lecciones y 78 ejercicios. Comprobación estructural: 0 duplicados, 0 referencias huérfanas y paréntesis equilibrados | Reejecutar el seed, revisar el contenido nuevo en `/review`, ejecutar `reviewed.sql` y probar las lecciones |
| 2026-12-14 | Catálogo completo de kanji del vocabulario | El detalle de una palabra solo muestra los kanji que existen en la tabla `kanji`, y faltaban 218 (今, 友, 達, 語, 私, 家, 会, 社, 仕, 事, 天, 気, 曜, 親, 雨, 春…): 今日 enseñaba 日 (ニチ) pero no 今 (コン). Se añade 今 y el resto del catálogo (lecturas on/kun, trazos y significado en español) para que cada palabra muestre todos sus kanji. Totales: 276 kanji, 0 caracteres usados sin entrada | Reejecutar el seed y comprobar palabras como 今日, 友達 y 会社 en `/dictionary` |
| 2026-12-14 | Sexta ampliación: rumbo a N5 | 431 palabras nuevas (números, horas y fechas, contadores, adverbios, preguntas, saludos, verbos y adjetivos básicos, casa, escuela, transporte, comida, ropa, naturaleza, personas y lugares), 207 kanji nuevos para que cada palabra muestre todos sus caracteres (483 en total), 32 puntos de gramática (formas negativas y pasadas, や, など, をください, がほしい, dar y recibir con sus formas て, condicionales と/たら/ても, くらい, ほど, ずつ, propósito con に…) con 64 frases de ejemplo, y 3 lecciones nuevas (`numeros-y-fechas`, `expresiones-diarias` y `transporte-y-objetos`) con 60 elementos y 12 ejercicios. Totales: 733 palabras, 79 puntos de gramática, 211 frases de ejemplo, 19 lecciones y 90 ejercicios. Comprobación estructural: 0 duplicados, 0 referencias huérfanas y paréntesis equilibrados | Reejecutar el seed, revisar el contenido nuevo en `/review`, ejecutar `reviewed.sql` y probar las lecciones |

---

## 4. Alcance del MVP

El MVP debe completar un ciclo de aprendizaje funcional sin intentar cubrir todo el japonés.

### Incluido

- [x] Proyecto Astro, React, TypeScript y Tailwind.
- [x] Diseño adaptable y navegación.
- [x] Autenticación y perfil personal.
- [x] Esquema de base de datos y migraciones.
- [x] Seguridad RLS.
- [x] Vocabulario y kanji.
- [x] Contenido inicial revisado.
- [x] Tarjetas de estudio.
- [x] Repetición espaciada con una biblioteca compatible con FSRS.
- [x] Historial de intentos.
- [x] Cursos, lecciones y ejercicios básicos.
- [x] Seguimiento del progreso.
- [x] Diccionario con búsqueda básica.
- [x] Lectura graduada con furigana.
- [x] Copia de seguridad descargable.
- [x] Pruebas de la lógica crítica.

### Fuera del MVP

- Reconocimiento de voz.
- Evaluación avanzada de pronunciación.
- Escritura manuscrita y reconocimiento de trazos.
- Aplicación nativa para móvil.
- Funciones sociales.
- Gamificación compleja.
- Generación de cursos mediante IA.
- Monetización.
- Microservicios.
- Modo offline completo con sincronización.

### Criterio de finalización

El MVP estará listo cuando pueda:

1. Entrar en la aplicación.
2. Aprender contenido nuevo.
3. Completar ejercicios y tarjetas.
4. Guardar las respuestas.
5. Cerrar y volver a abrir sin perder progreso.
6. Consultar los repasos pendientes.
7. Buscar vocabulario.
8. Utilizar las funciones principales desde móvil y escritorio.

---

## 5. Arquitectura técnica

### Tecnologías

| Tecnología | Responsabilidad |
|---|---|
| Astro | Estructura de páginas |
| React | Tarjetas, ejercicios, lector y componentes interactivos |
| TypeScript | Tipado y lógica de dominio |
| Tailwind CSS | Diseño adaptable |
| Supabase Auth | Autenticación |
| `accounts` (compartida) | Identidad del usuario y nombre visible |
| PostgreSQL / Supabase | Persistencia |
| RLS | Protección de datos personales |
| FSRS | Programación de repetición espaciada |
| Vitest | Pruebas unitarias |
| Prettier + ESLint | Formato, estilo y linting |

### Reglas de arquitectura

- El algoritmo de repetición no debe vivir dentro de componentes React.
- Los componentes visuales no deben contener consultas SQL ni reglas complejas.
- Centralizar el acceso a Supabase.
- Reutilizar la tabla compartida `accounts` para la identidad: las tablas propias se relacionan con `account_id`.
- No duplicar usuario, contraseña ni nombre visible en tablas propias.
- Guardar las migraciones en Git.
- Mantener el contenido inicial versionado e importable.
- No incluir secretos en el frontend ni en el repositorio.
- La clave pública de Supabase no sustituye a las políticas RLS.
- Ejecutar operaciones privilegiadas en un entorno de servidor protegido.
- Evitar crear abstracciones antes de necesitarlas.

### Flujo lógico

```text
Interfaz Astro / React
        |
        v
Casos de uso TypeScript
        |
        +------> Dominio de aprendizaje
        |          - ejercicios
        |          - planificación de repasos
        |          - progreso
        |
        v
Capa de acceso a datos
        |
        v
Supabase / PostgreSQL
```

### Estructura de carpetas propuesta

```text
japanese-learning/
├── public/
│   ├── audio/
│   └── images/
├── src/
│   ├── components/
│   │   ├── study/
│   │   ├── exercises/
│   │   ├── dictionary/
│   │   ├── content-review/
│   │   ├── audio/
│   │   ├── vocabulary/
│   │   └── kanji/
│   ├── layouts/
│   ├── pages/
│   │   ├── index.astro
│   │   ├── study/
│   │   ├── courses/
│   │   ├── dictionary/
│   │   ├── review/
│   │   └── settings/
│   ├── features/
│   │   ├── reviews/
│   │   ├── lessons/
│   │   ├── progress/
│   │   ├── content-review/
│   │   └── search/
│   ├── lib/
│   │   ├── supabase/
│   │   └── validation/
│   ├── domain/
│   │   ├── scheduling/
│   │   ├── exercises/
│   │   ├── search/
│   │   └── learning/
│   └── content/
│       └── courses/
├── tests/
│   ├── unit/
│   └── integration/
├── supabase/
│   ├── migrations/
│   └── seed.sql
├── astro.config.mjs
├── package.json
└── tsconfig.json
```

La estructura es orientativa. No crear carpetas vacías si todavía no tienen una responsabilidad real.

---

## 6. Modelo de datos

Separar tres conceptos:

1. **Contenido lingüístico:** palabras, kanji, gramática y ejemplos.
2. **Contenido educativo:** cursos, lecciones y ejercicios.
3. **Datos personales:** tarjetas, progreso, intentos y sesiones.

La identidad del usuario es la excepción: se reutiliza la tabla compartida `accounts`,
tal como se explica en 6.3.

### 6.1. Contenido lingüístico

#### `learning_items`

Entidad común para cualquier elemento que se pueda estudiar.

- `id`: UUID, clave primaria.
- `item_type`: tipo controlado: `kana`, `vocabulary`, `kanji` o `grammar`.
- `created_at`
- `updated_at`

Las tablas de detalle hacen referencia a esta tabla. Así las tarjetas pueden apuntar a una entidad común mediante una clave foránea válida.

#### `kana`

Implementada en `20261017102000_create_kana_and_kanji_tables.sql`. Cada kana es un elemento de aprendizaje propio, para que también pueda tener tarjeta.

- `id`
- `learning_item_id`: referencia única a `learning_items`.
- `character`: el carácter (`あ`, `ア`).
- `romaji`: transcripción (`a`, `ka`).
- `script`: `hiragana` o `katakana`.
- `row_group`: fila del silabario (`a`, `ka`, `sa`…). Arma las lecciones y ordena la cuadrícula del gojūon.
- `sort_order`: orden dentro del silabario.
- `notes`

Restricción única: `(script, character)`.

#### `vocabulary`

- `id`: UUID.
- `learning_item_id`: referencia única a `learning_items`.
- `written_form`: escritura principal.
- `meaning_summary`: significado breve en español.
- `part_of_speech`: categoría gramatical.
- `jlpt_level`: nivel orientativo, nullable.
- `source`: procedencia.
- `review_status`: estado editorial (`draft` o `reviewed`).
- `notes`: notas editoriales.

#### `vocabulary_readings`

- `id`
- `vocabulary_id`
- `reading`: lectura en kana.
- `is_primary`: indica si es la lectura principal.
- `reading_type`: opcional.

#### `kanji`

Implementada en `20261017102000_create_kana_and_kanji_tables.sql`.

- `id`
- `learning_item_id`: referencia única a `learning_items`.
- `character`: carácter.
- `meaning_summary`: significado breve.
- `jlpt_level`: orientativo y nullable.
- `stroke_count`: nullable.
- `review_status`: estado editorial (`draft` o `reviewed`).
- `notes`

#### `kanji_readings`

Las lecturas viven en su propia tabla, porque un kanji tiene varias y con tipos distintos.

- `id`
- `kanji_id`: referencia a `kanji`.
- `reading`: la lectura (`ニチ`, `ひ`).
- `reading_type`: `on` o `kun`, nullable.
- `is_primary`: indica la lectura principal.

Restricción única: `(kanji_id, reading)`, y como mucho una lectura principal de cada tipo por kanji.

#### `vocabulary_kanji`

Relación entre palabras y kanji, implementada en `20261017102000_create_kana_and_kanji_tables.sql`:

- `vocabulary_id`
- `kanji_id`
- Clave primaria compuesta por ambos campos.

#### `grammar_points`

Implementada en `20261017103000_create_grammar_and_example_tables.sql`.

- `id`
- `learning_item_id`: referencia única a `learning_items`.
- `title`
- `explanation`
- `pattern`
- `jlpt_level`: orientativo y nullable.
- `review_status`: estado editorial (`draft` o `reviewed`).
- `notes`

#### `example_sentences`

Implementada en `20261017103000_create_grammar_and_example_tables.sql`.

- `id`
- `japanese_text`
- `spanish_translation`
- `reading_text`: lectura o representación con furigana, si procede.
- `source`
- `review_status`: estado de revisión editorial.

Restricción única: `(japanese_text)`.

#### `vocabulary_examples` y `grammar_examples`

La frase vive una sola vez en `example_sentences`; estas tablas la relacionan con varias palabras o estructuras gramaticales sin duplicarla (clave primaria compuesta).

- `vocabulary_id` / `grammar_point_id`
- `example_sentence_id`

#### `reading_texts`

Implementada en `20261126100000_create_reading_tables.sql`. Un texto de lectura
graduada es contenido compartido y de solo lectura.

- `id`
- `slug`: identificador legible, único.
- `title`
- `description`
- `jlpt_level`: orientativo y nullable.
- `sort_order`
- `published`: decide si se muestra en `/reading`.
- `review_status`: estado editorial (`draft` o `reviewed`).

#### `reading_sentences`

- `id`
- `reading_text_id`: referencia a `reading_texts`.
- `japanese_text`
- `spanish_translation`
- `reading_text`: lectura completa de la frase.
- `sort_order`
- Clave única: `(reading_text_id, sort_order)`.

#### `reading_tokens`

Cada frase se divide en tokens para pintar el furigana por palabra y abrir el
detalle sin salir del texto. Los tokens no son elementos de aprendizaje: una
partícula o un signo también necesitan lectura y explicación.

- `id`
- `sentence_id`: referencia a `reading_sentences`.
- `surface`: lo que se ve (puede ser una forma conjugada, `行きます`).
- `reading`: lectura para el furigana; en las partículas, la real (`は` → `わ`).
- `meaning`: significado o explicación breve.
- `learning_item_id`: referencia opcional a `learning_items` para añadir la
  palabra al estudio.
- `sort_order`
- Clave única: `(sentence_id, sort_order)`.

La suma de `surface` de los tokens de una frase debe coincidir con su
`japanese_text`; el seed lo comprueba y falla si no cuadra.

### 6.2. Cursos y ejercicios

#### `courses`

Implementada en `20261017104000_create_course_tables.sql`.

- `id`
- `slug`: identificador legible, único.
- `title`
- `description`
- `level`
- `sort_order`
- `published`

#### `lessons`

Implementada en `20261017104000_create_course_tables.sql`.

- `id`
- `course_id`
- `slug`: único dentro del curso.
- `title`
- `description`
- `sort_order`
- `published`

#### `lesson_items`

Implementada en `20261017104000_create_course_tables.sql`.

- `id`
- `lesson_id`
- `learning_item_id`
- `sort_order`
- `presentation_type`: explicación, vocabulario o repaso.
- Clave única: `(lesson_id, learning_item_id)`.

#### `exercises`

Implementada en `20261018100000_create_exercise_tables.sql`.

- `id`
- `lesson_id`
- `exercise_type`: forma de responder, `multiple_choice` o `text_input`.
- `prompt`
- `learning_item_id`: referencia opcional al elemento que practica.
- `answer_config`: JSON con lo que necesita la corrección cuando no hay opciones; hoy, la lista de respuestas aceptadas (`{"accept": ["libro", "el libro"]}`).
- `sort_order`
- Clave única: `(lesson_id, sort_order)`.

#### `exercise_options`

Implementada en `20261018100000_create_exercise_tables.sql`.

- `id`
- `exercise_id`
- `option_text`
- `is_correct`
- `sort_order`
- Clave única: `(exercise_id, sort_order)`.

La corrección se hace hoy en el cliente con reglas puras (ADR-024). Si el contenido se publica para otros usuarios, hay que moverla al servidor y dejar de exponer las soluciones (`is_correct` y `answer_config`) antes de responder.

### 6.3. Progreso personal

La identidad **no se define en este proyecto**: se reutiliza la tabla compartida
`accounts` (id, username, display_name, auth_id → `auth.users`) que ya usan los demás
proyectos de esta base de datos.

- `accounts.id` es la clave que referencian todas las tablas propias (`account_id`).
- `accounts.auth_id` enlaza con el usuario de Supabase Auth y es única.
- El alta y el enlace de la fila los hace la función existente
  `public.ensure_account_link(p_username, p_display_name)`.
- Supabase Auth se usa con un correo interno `${username}@app.local`, sin correo real.

Restricción: las tablas propias nunca duplican usuario, contraseña ni nombre visible.

#### `user_profiles`

Solo los ajustes propios de Benkyo.

- `account_id`: clave primaria y referencia a `accounts`.
- `interface_language`: por defecto español.
- `daily_goal`: objetivo configurable.
- `created_at`
- `updated_at`

#### `user_progress`

> Todavía no se crea (ADR-026). La página de progreso se calcula a partir de
> `review_cards`, `review_logs` y `lesson_progress`; una fila por elemento
> duplicaría el estado que ya vive en `review_cards`. Se añadirá cuando haya una
> función que lo necesite, por ejemplo marcar un elemento como conocido fuera
> del ciclo de repaso.

- `id`
- `account_id`: referencia a `accounts`.
- `learning_item_id`
- `status`: nuevo, aprendiendo, conocido o suspendido.
- `first_seen_at`
- `last_seen_at`
- `updated_at`

Restricción única: `(account_id, learning_item_id)`.

#### `review_cards`

Implementada en `20261017101000_create_review_tables.sql`:

- `id`
- `account_id`: referencia a `accounts`.
- `learning_item_id`
- `direction`: dirección de la pregunta.
- `card_type`: habilidad que se practica.
- `due_at`: próximo repaso.
- `stability`, `difficulty`: estado del algoritmo.
- `state`: estado de la tarjeta (0 nuevo, 1 aprendiendo, 2 repaso, 3 reaprendiendo).
- `elapsed_days`, `scheduled_days`, `learning_steps`, `reps`, `lapses`: resto del
  estado que devuelve FSRS y que hace falta para recalcular la tarjeta entera.
- `last_review_at`: nullable.
- `suspended_at`: nullable; si tiene valor, la tarjeta queda fuera de las sesiones.
- `created_at`
- `updated_at`

Una misma palabra puede tener varias tarjetas. La restricción única debe incluir los campos que identifiquen de forma estable la modalidad y dirección.

#### `review_logs`

Historial de intentos:

- `id`
- `account_id`: referencia a `accounts`.
- `review_card_id`
- `reviewed_at`
- `rating`
- `response_time_ms`: opcional.
- `previous_due_at`: opcional.
- `next_due_at`: opcional.
- `algorithm_version`: opcional.
- `idempotency_key`: evita registrar dos veces el mismo intento.

#### `lesson_progress`

Implementada en `20261017104000_create_course_tables.sql`. La fila existe cuando la lección se ha empezado.

- `id`
- `account_id`: referencia a `accounts`.
- `lesson_id`
- `status`: en curso o completada.
- `started_at`
- `completed_at`: nullable.
- Clave única: `(account_id, lesson_id)`.

Al completar una lección, la función `benkyo_complete_lesson` crea las tarjetas de sus elementos (`lesson_items`) que todavía no existan: conectar la lección con las tarjetas es una sola acción, no dos pasos que puedan quedar a medias.

Desde el diccionario, la función `benkyo_create_card(p_learning_item_id)` añade al estudio un elemento concreto. Resuelve la cuenta desde la sesión y es idempotente, así que «añadir al estudio» dos veces devuelve la misma tarjeta sin duplicarla (ADR-028).

#### `study_sessions`

> Todavía no se crea: no hay ninguna pantalla que registre sesiones completas.
> El historial por intento ya está en `review_logs`.

- `id`
- `account_id`: referencia a `accounts`.
- `started_at`
- `ended_at`: nullable.
- `reviews_completed`
- `exercises_completed`
- `notes`: opcional.

### Reglas de integridad y seguridad

- Proteger las tablas privadas mediante RLS.
- Un usuario solo puede consultar y modificar sus propios datos.
- Usar `benkyo_current_account_id()` para relacionar `auth.uid()` con `accounts.id` en las políticas.
- El contenido compartido puede ser de solo lectura.
- Usar claves foráneas y restricciones únicas.
- Indexar las columnas de consulta frecuente, especialmente `account_id` y `due_at`.
- Guardar el estado actualizado y el historial de una revisión como una operación coherente.
- Usar timestamps con zona horaria.
- Delegar la autenticación a Supabase Auth.

---

## 7. Repetición espaciada

### Decisión inicial

Evaluar FSRS y una biblioteca TypeScript compatible antes de implementarlo.

Verificar:

- Licencia.
- Compatibilidad con el entorno elegido.
- API y estados disponibles.
- Calificaciones admitidas.
- Configuración de retención.
- Posibilidad de migrar o recalcular tarjetas.

No desarrollar FSRS desde cero.

**Resuelto.** Se usa `ts-fsrs` (ver ADR-016): licencia MIT, TypeScript nativo,
cero dependencias, mantenida por la propia organización de FSRS. Cubre los cinco
puntos: estados (`New`/`Learning`/`Review`/`Relearning`), calificaciones
(`Again`/`Hard`/`Good`/`Easy`), retención configurable (0,9 por defecto) y
`rollback`/`reschedule` para recalcular tarjetas más adelante.

La integración vive en `src/domain/scheduling/fsrs.ts`: traduce entre el `Card`
de la librería y las columnas de `review_cards`, y no depende ni de React ni de
Supabase.

### Flujo de una revisión

1. Consultar tarjetas vencidas.
2. Seleccionar una tarjeta.
3. Mostrar la pregunta.
4. Revelar la respuesta.
5. Recibir la calificación.
6. Calcular el nuevo estado de memoria.
7. Guardar estado e historial.
8. Mostrar la siguiente tarjeta.

### Requisitos

- [x] Estudiar tarjetas nuevas.
- [x] Mostrar tarjetas vencidas.
- [x] Gestionar las calificaciones correctamente.
- [x] Guardar la siguiente fecha de repaso.
- [x] Evitar duplicados ante reintentos.
- [x] Conservar las respuestas guardadas al refrescar.
- [x] Suspender tarjetas.
- [x] Consultar el historial básico.

### Pruebas importantes

- Tarjeta nueva.
- Respuesta correcta e incorrecta.
- Tarjeta vencida.
- Doble envío accidental.
- Pérdida de conexión durante el guardado.
- Cambio de día y zona horaria.
- Reintento de una operación.
- Dos sesiones que actualizan la misma tarjeta.

---

## 8. Contenido y fuentes lingüísticas

La calidad pedagógica es parte del producto.

### Fuentes a evaluar

- **JMdict / EDRDG:** vocabulario, lecturas y significados.
- **KANJIDIC2 / EDRDG:** información sobre kanji.
- **Tatoeba:** frases y traducciones; revisar calidad y procedencia.
- **JLPT:** referencia para organizar niveles. No asumir que existe una lista oficial exhaustiva de vocabulario por nivel.

Enlaces:

- https://www.edrdg.org/jmdict/edict.html
- https://www.edrdg.org/wiki/index.php/KANJIDIC_Project
- https://tatoeba.org/
- https://www.jlpt.jp/e/

Antes de incorporar o distribuir datos, revisar licencias, atribución y condiciones de redistribución.

### Estrategia inicial

1. Crear un conjunto pequeño y revisado.
2. Empezar por hiragana y katakana.
3. Añadir vocabulario frecuente y ejemplos sencillos.
4. Crear las primeras lecciones de gramática.
5. Relacionar palabras y kanji.
6. Revisar cada elemento.
7. Automatizar importaciones cuando el esquema esté estable.

La IA puede ayudar a redactar borradores, pero no debe ser la única fuente de validación lingüística.

Para el paso 6, la página `/review` presenta el contenido agrupado por tipo —incluidos los textos de lectura— con los datos que hay que comprobar (lecturas, ejemplos, nivel JLPT, notas) y señala qué filas siguen en `draft`. Es de solo lectura: el cliente no escribe contenido, así que el cambio a `reviewed` se hace fuera de la aplicación (el SQL Editor o un script con la clave de servicio), con el SQL de `supabase/reviewed.sql` (ADR-029).

---

## 9. Interfaz y experiencia de usuario

### Inicio / Hoy

- Repasos pendientes.
- Botón para iniciar sesión de estudio.
- Continuación de la última lección.
- Resumen de actividad.
- Objetivo diario configurable.

### Sesión de estudio

- Una pregunta por pantalla.
- Cuatro opciones cuando la respuesta es corta (kana, palabras y kanji): acertar cuenta como «Bien» y fallar como «Otra vez» (ADR-031).
- En el resto, la respuesta se muestra al pedirla y la califica la persona.
- Explicación o ejemplo opcional.
- Progreso de la sesión.

### Cursos y lecciones

- Unidades ordenadas.
- Explicaciones breves.
- Ejemplos con furigana.
- Ejercicios progresivos.
- Registro de finalización.
- Las lecciones de kana muestran el silabario completo en la cuadrícula del gojūon (una fila por grupo, una columna por vocal) y quince preguntas de opción múltiple (ADR-030).

### Diccionario

- Búsqueda por palabra, lectura o kanji.
- Significados y lecturas.
- Ejemplos.
- Relaciones entre elementos.
- Acción para crear una tarjeta.

La página `/dictionary` carga el catálogo una vez y busca en memoria por escritura, lectura (en kana o en romaji, que se convierte a hiragana) o kanji, además del significado en español. Un resultado se abre en un panel con sus lecturas, ejemplos, relaciones y la acción para añadirlo al estudio (ADR-027, ADR-028).

### Lectura

- Textos agrupados por nivel, con título y descripción: desde textos de 4 frases hasta textos de práctica de 10 frases y unos 5 minutos.
- Texto continuo, como una página de libro, con furigana configurable y traducción a demanda.
- Detalle de cada palabra al tocarla: lectura, significado y acción para añadirla al estudio.

`/reading` lista los textos publicados; `/reading/[slug]` carga sus frases y
tokens y guarda la preferencia de furigana en `localStorage` (ADR-035).

### Progreso

- Actividad diaria y semanal.
- Tarjetas repasadas.
- Errores frecuentes.
- Progreso por habilidad; la primera versión lo muestra por tipo de contenido (kana, palabra, kanji, gramática).
- Lecciones completadas.

La página `/progress` reúne estos datos a partir de `review_cards`, `review_logs` y `lesson_progress`, sin una tabla de progreso por elemento (ADR-026).

### Diseño adaptable

- Móvil: navegación inferior o menú compacto.
- Escritorio: barra lateral.
- Tipografía japonesa legible y configurable.
- Furigana correctamente alineado.
- Áreas táctiles cómodas.
- No depender de un teclado japonés físico.
- Accesibilidad mediante teclado.
- Evitar animaciones que retrasen el estudio.

---

## 10. Plan de implementación

Completar cada fase antes de dar por terminada la anterior.

### Fase 0 — Preparación

- [x] Crear repositorio Git.
- [x] Inicializar Astro con React y TypeScript.
- [x] Configurar Tailwind.
- [x] Configurar formato y linting.
- [x] Añadir una prueba básica.
- [x] Crear README con instrucciones.
- [x] Crear `.env.example` sin secretos.
- [x] Añadir `.env` y secretos a `.gitignore`.
- [x] Registrar versiones y comandos.

**Hito:** el proyecto se ejecuta localmente y su instalación está documentada.

### Fase 1 — Base visual y autenticación

- [x] Crear layout principal.
- [x] Crear navegación adaptable.
- [x] Crear páginas de Inicio, Estudio, Cursos y Diccionario.
- [x] Configurar Supabase.
- [x] Implementar inicio y cierre de sesión.
- [x] Crear perfil.
- [x] Crear migraciones.
- [x] Configurar y probar RLS.

**Hito:** el espacio personal está protegido.

> El acceso, el perfil y RLS están en su sitio, pero en esta fase las páginas
> siguen siendo públicas a propósito: la protección de rutas se añadió en la
> Fase 5 con `AuthGuard` (ADR-033). El `?next=` de `/login` ya dejó el terreno
> preparado.

### Fase 2 — Motor de repetición

- [x] Evaluar e integrar FSRS.
- [x] Crear tablas de tarjetas e historial.
- [x] Seleccionar tarjetas vencidas.
- [x] Implementar la vista de tarjeta.
- [x] Implementar calificaciones.
- [x] Guardar estado e historial de forma coherente.
- [x] Gestionar doble envío y errores de red.
- [x] Añadir pruebas unitarias.

**Hito:** se puede completar una sesión y recuperar el estado.

Completada. Falta aplicarlo contra la base de datos real (migraciones + `seed.sql`)
y probar una sesión de principio a fin en el panel.

### Fase 3 — Vocabulario y curso inicial

Primera entrega (bucle completo):

- [x] Crear modelo de vocabulario (con `review_status`).
- [x] Crear modelo de kanji (con `kanji_readings`).
- [x] Crear modelo de kana y gramática con frases de ejemplo.
- [x] Redactar el contenido inicial de borrador (`seed.sql`) y marcarlo como `draft`.
- [x] Crear cursos y lecciones.
- [x] Conectar lecciones con tarjetas (`benkyo_complete_lesson`).
- [x] Registrar progreso de lección (`lesson_progress`).
- [x] Implementar el inicio con datos reales.

Segunda entrega:

- [x] Crear ejercicios básicos (opción múltiple y escritura).
- [x] Progreso detallado (página de progreso; ver ADR-026 sobre `user_progress`).
- [x] Sustituir el contenido de borrador por contenido revisado.

**Hito:** una palabra aprendida en una lección se puede repasar después.

### Fase 4 — Diccionario

- [x] Buscar por escritura.
- [x] Buscar por lectura (incluida en romaji).
- [x] Buscar por kanji.
- [x] Mostrar significados y ejemplos.
- [x] Mostrar relaciones entre palabras y kanji.
- [x] Crear tarjetas desde resultados.
- [x] Probar búsqueda y rendimiento.

**Hito:** consultar y añadir una palabra al estudio es sencillo y fiable.

### Fase 4.5 — Lectura graduada y ampliación de contenido

- [x] Crear el modelo de textos, frases y tokens (`reading_texts`, `reading_sentences`, `reading_tokens`).
- [x] Implementar `/reading` y `/reading/[slug]`.
- [x] Furigana configurable, traducción y detalle de palabras.
- [x] Añadir 4 textos de ejemplo (16 frases y 100 tokens).
- [x] Añadir 3 textos largos de práctica de unos 5 minutos (30 frases y 221 tokens).
- [x] Ampliar el contenido con 27 kanji, 23 palabras, 5 puntos de gramática, 8 frases y una lección nueva.
- [x] Ampliar de nuevo con 95 palabras, 12 puntos de gramática, 16 frases de ejemplo, 3 lecciones y 12 ejercicios.
- [x] Cuarta ampliación con 50 palabras, 12 puntos de gramática, 58 frases de ejemplo y 4 textos nuevos.
- [x] Quinta ampliación con 81 palabras, 12 puntos de gramática, 58 frases de ejemplo y 6 lecciones con 24 ejercicios.
- [ ] Revisar el contenido nuevo y pasarlo a `reviewed`.

**Hito:** leer un texto corto o uno de unos 5 minutos y consultar sus palabras.

### Fase 5 — Estabilización

- [x] Revisar diseño móvil.
- [x] Revisar accesibilidad.
- [ ] Probar recuperación de sesión.
- [ ] Probar persistencia y errores de red.
- [x] Añadir exportación o respaldo.
- [x] Revisar seguridad y RLS.
- [x] Documentar instalación y recuperación.
- [ ] Usar la aplicación y registrar fricciones.

**Hito:** aplicación personal utilizable de principio a fin.

---

## 11. Criterios de aceptación globales

- [x] Se puede iniciar y cerrar sesión.
- [x] Los datos privados están aislados por usuario.
- [x] El contenido lingüístico se puede consultar.
- [x] Se puede completar una lección.
- [x] Se pueden estudiar tarjetas nuevas y vencidas.
- [x] Cada calificación actualiza el calendario de repaso.
- [x] El historial no duplica intentos ante reintentos.
- [x] El progreso persiste al recargar.
- [x] Se pueden consultar los repasos pendientes.
- [x] La interfaz funciona en móvil y escritorio.
- [x] La lógica crítica tiene pruebas automatizadas.
- [x] La instalación local está documentada.
- [x] Existe una estrategia de respaldo o exportación.

---

## 12. Calidad, pruebas y mantenimiento

### Pruebas unitarias

Priorizar:

- Selección de tarjetas vencidas.
- Transformaciones de respuestas.
- Validación de ejercicios.
- Orden de lecciones.
- Reglas de progreso.
- Presentación de lecturas.
- Búsqueda del diccionario y conversión de romaji a hiragana.
- Agrupación y recuento del contenido por estado de revisión.
- Colocación de los kana en la cuadrícula del gojūon (fila y columna).
- Construcción de las opciones del repaso y elección de distractores.

### Pruebas de integración

- Guardar una revisión y recuperar la tarjeta.
- Crear una lección y registrar progreso.
- Buscar una palabra y cargar sus relaciones.
- Verificar que RLS impide acceder a datos de otro usuario.
- Comprobar las migraciones en una base de datos de prueba.

### Comprobación contra la API real

- Las verificaciones se hacen contra Supabase con una **cuenta temporal**: se crea, se comprueba el flujo y se borra al terminar. `accounts` es de lectura pública (la comparten PokéVisa y viplay), así que una cuenta olvidada se vería en otros proyectos.
- La clave de servicio vive en `.env` (ignorado por git) y solo se usa para pasos de administración desde fuera de la aplicación: crear cuentas de prueba, cambiar el estado editorial y poco más. El cliente nunca la ve.
- Los cambios que el cliente no puede hacer —como pasar el contenido de `draft` a `reviewed`— se aplican fuera de la app (el SQL Editor o un script con la clave de servicio) y quedan en un archivo: `supabase/reviewed.sql` (ADR-029).

### Convenciones

- TypeScript en modo estricto.
- Funciones pequeñas y con responsabilidades claras.
- Nombres consistentes.
- Validar entradas en los límites de la aplicación.
- Errores visibles y accionables.
- No silenciar excepciones sin gestionarlas.
- Commits pequeños y descriptivos.
- No guardar datos personales reales en pruebas versionadas.

---

## 13. Trabajo local y uso sin conexión

La documentación y el código deben estar disponibles localmente. Esto no implica que los servicios remotos funcionen sin Internet.

### Desde el principio

- Guardar código, migraciones, contenido y documentación en Git.
- Documentar las variables de entorno.
- Poder ejecutar el frontend localmente.
- Mantener datos de ejemplo que no requieran credenciales reales.
- Evitar dependencias externas para leer la documentación.

### Futuro: modo de estudio offline

- [ ] Evaluar PWA y service worker.
- [ ] Definir qué contenido se descarga.
- [ ] Guardar una cola local de revisiones.
- [ ] Diseñar sincronización y resolución de conflictos.
- [ ] Probar duplicados y cambios en varios dispositivos.

No añadir sincronización offline completa sin definir qué ocurre cuando la misma tarjeta se estudia en dos dispositivos.

---

## 14. Backlog futuro

Estas tareas no forman parte del MVP.

### Lectura

- [x] Lector de textos graduados.
- [x] Furigana configurable.
- [x] Consulta de palabras al tocarlas.
- [ ] Marcar palabras conocidas y desconocidas.

### Audio

- [ ] Audio de palabras y frases.
- [ ] Audio grabado con voz humana.
- [ ] Comprensión auditiva.
- [ ] Reproducción lenta.
- [ ] Repetición de fragmentos.
- [ ] Grabación de la propia voz.

### Producción

- [ ] Construcción de frases.
- [ ] Ejercicios de partículas.
- [ ] Traducción inversa.
- [ ] Reconocimiento de voz.
- [ ] Escritura manuscrita.

### Personalización

- [ ] Recomendaciones según errores.
- [ ] Estadísticas por habilidad.
- [ ] Objetivos diarios configurables.
- [ ] Ajuste de carga de estudio.
- [ ] Exportación e importación de tarjetas.

### IA

- [ ] Ayuda contextual con gramática.
- [ ] Conversaciones de práctica.
- [ ] Diferencias entre expresiones.
- [ ] Borradores de ejercicios con revisión.
- [ ] Identificar claramente el contenido generado.

---

## 15. Registro de decisiones

Si una decisión se reemplaza, conservar el registro anterior y documentar la nueva.

| ID | Fecha | Decisión | Motivo | Estado |
|---|---|---|---|---|
| ADR-001 | 2026-10-17 | Empezar como web adaptable | Uso en escritorio y móvil | Aceptada |
| ADR-002 | 2026-10-17 | Usar Astro, React, TypeScript, Tailwind y Supabase | Reutilizar un stack conocido | Aceptada |
| ADR-003 | 2026-10-17 | Separar contenido, cursos y progreso | Facilitar reutilización y evolución | Aceptada |
| ADR-004 | 2026-10-17 | Evaluar FSRS mediante una biblioteca existente | Evitar implementar un algoritmo complejo desde cero | Aceptada (ver ADR-016) |
| ADR-005 | 2026-10-17 | Excluir IA, voz y modo offline completo del MVP | Reducir alcance | Aceptada (sin IA ni audio) |
| ADR-006 | 2026-10-17 | Usar Prettier y ESLint para formato y linting | Herramientas conocidas y con soporte para `.astro`; evita configuraciones propias | Aceptada |
| ADR-007 | 2026-10-17 | Navegación: barra lateral en escritorio y navegación inferior en móvil | Estructura estable con cuatro secciones, accesible desde el pulgar en móvil y con áreas táctiles de al menos 56 px | Aceptada (ver ADR-025 y ADR-036) |
| ADR-008 | 2026-10-17 | Aplicar las migraciones a mano desde el panel de Supabase | El proyecto no está enlazado a la CLI y comparte base de datos con proyectos anteriores; permite revisar el SQL antes de ejecutarlo | Aceptada |
| ADR-009 | 2026-10-17 | Prefijar con `benkyo_` los ayudantes y disparadores propios | La base de datos se comparte con proyectos anteriores y no se deben sobrescribir funciones ajenas | Aceptada |
| ADR-010 | 2026-10-17 | Reutilizar la tabla compartida `accounts` como identidad, con Supabase Auth y correo interno `${username}@app.local` | Es la convención de los demás proyectos de esta base de datos; evita duplicar usuarios y contraseñas | Aceptada |
| ADR-011 | 2026-10-17 | Usar la función `benkyo_current_account_id()` en las políticas RLS | Traduce `auth.uid()` a `accounts.id` en un solo sitio y no depende de la configuración de RLS de la tabla compartida | Aceptada |
| ADR-012 | 2026-10-17 | Guardar los ajustes propios en `user_profiles` con `account_id` como clave primaria | Sigue el patrón de otras tablas de perfil de esta base de datos y mantiene una fila por cuenta | Aceptada |
| ADR-013 | 2026-10-17 | Migrar PokéVisa a Supabase Auth y eliminar `accounts.password_hash` | La tabla compartida exponía el hash de todas las cuentas a `anon`; con Auth la columna sobra y la escritura desde el cliente se puede cerrar sin romper a los demás proyectos | Aceptada |
| ADR-014 | 2026-10-17 | Navegación de cliente con `ClientRouter` y menú de cuenta persistente | Cada `<a>` recargaba la página entera y el menú de cuenta, que depende de la sesión del navegador, parpadeaba al reconstruirse; `transition:persist` lo mantiene entre páginas y la navegación pasa a ser instantánea | Aceptada |
| ADR-015 | 2026-10-17 | No pedir la contraseña actual al cambiarla y cerrar las demás sesiones | Para llegar al formulario ya hay que haber iniciado sesión, así que pedirla otra vez solo añade fricción; a cambio, se cierran las demás sesiones con `signOut({ scope: 'others' })` para que una contraseña filtrada deje de servir en los otros dispositivos. Compromiso asumido: con una sesión robada se podría cambiar la contraseña, riesgo que mitiga la caducidad de la sesión | Aceptada |
| ADR-016 | 2026-10-17 | Programar los repasos con `ts-fsrs` | Licencia MIT, TypeScript nativo, sin dependencias y mantenido por la propia organización de FSRS; cubre estados, calificaciones, retención configurable y recálculo, así que no se implementa el algoritmo desde cero (ADR-004) | Aceptada |
| ADR-017 | 2026-10-17 | Guardar cada repaso con una función (`benkyo_record_review`) que actualiza la tarjeta y añade el historial en una sola transacción, con clave de idempotencia | Evita que un doble envío o un reintento avancen la tarjeta dos veces, y que un fallo a medias deje el estado y el historial incoherentes. La fila se bloquea con `for update` para que dos sesiones simultáneas no se pisen | Aceptada |
| ADR-018 | 2026-10-17 | Calcular FSRS en el cliente y guardar solo el resultado | El algoritmo es puro y ya está en TypeScript; así la base no necesita extensiones ni código del algoritmo, y las funciones de guardado siguen sujetas a RLS al ser `security invoker` | Aceptada |
| ADR-019 | 2026-10-17 | Adelantar de la Fase 3 el vocabulario mínimo (`vocabulary`, `vocabulary_readings`) y un `seed.sql` con palabras N5 | Sin contenido no se puede completar una sesión ni verificar el hito de la Fase 2. El contenido revisado, los kanji y los cursos siguen siendo de la Fase 3 | Aceptada |
| ADR-020 | 2026-10-18 | Tratar cada kana como un elemento de aprendizaje propio (`item_type = 'kana'`) | Así los kana pueden tener tarjeta y entrar en el mismo motor de repetición que el vocabulario y los kanji, sin un camino aparte. El silabario se agrupa por fila (`row_group`) para armar las lecciones | Aceptada |
| ADR-021 | 2026-10-18 | Guardar las lecturas de un kanji en una tabla propia (`kanji_readings`) | Un kanji tiene varias lecturas (on y kun) y hay que distinguir el tipo y cuál es la principal; un campo de texto no lo representa | Aceptada |
| ADR-022 | 2026-10-18 | Crear las tarjetas al completar la lección, en una sola función (`benkyo_complete_lesson`) | Conectar lección y tarjeta es una sola acción: evita que un paso a medias deje la lección completada sin tarjetas. Es idempotente, así que repetirla no duplica tarjetas | Aceptada |
| ADR-023 | 2026-10-18 | Escribir el contenido inicial de la Fase 3 y marcarlo como borrador (`review_status = 'draft'`) | El contenido debe existir para probar el bucle completo, pero no lo valida solo la IA (ver §8). Cada fila nace en borrador y pasa a `reviewed` al revisarla; el vocabulario de prueba conserva `source = 'seed'` para poder reemplazarlo | Aceptada |
| ADR-024 | 2026-10-18 | Corregir los ejercicios en el cliente con reglas puras | El contenido es propio y todavía no se publica para otras personas; la corrección así es lógica pura y comprobable, sin funciones `security definer`. Antes de publicar contenido para otros hay que mover la corrección al servidor y dejar de exponer las soluciones (`exercise_options.is_correct` y `exercises.answer_config`) | Aceptada |
| ADR-025 | 2026-10-18 | Ampliar la navegación principal a cinco secciones, añadiendo «Progreso» | El progreso es una pantalla de primer nivel (ver §9) y necesita acceso directo; ajusta ADR-007. Cinco destinos siguen cabiendo en la barra inferior del móvil | Aceptada (ver ADR-036) |
| ADR-026 | 2026-10-18 | No crear `user_progress` todavía y calcular el progreso a partir de `review_cards`, `review_logs` y `lesson_progress` | Todo lo que muestra la página de progreso ya está en esas tablas; una fila por elemento duplicaría el estado que ya guarda `review_cards`. Se creará cuando haya una función que lo necesite, por ejemplo marcar un elemento como conocido fuera del ciclo de repaso | Aceptada |
| ADR-027 | 2026-10-18 | Buscar en el diccionario en memoria sobre el catálogo completo, y aceptar la lectura en romaji además de en kana | El contenido propio es pequeño y curado (unos 180 elementos), así que cargarlo una vez y filtrarlo en el cliente da una búsqueda instantánea, sin ida y vuelta por tecla y sin funciones de lectura en el servidor. La coincidencia es lógica pura y comprobable. Converter romaji a hiragana evita depender de un teclado japonés físico (§9). Si el contenido crece hasta hacerlo pesado, se moverá la búsqueda al servidor (índices y/o búsqueda de texto completo) | Aceptada |
| ADR-028 | 2026-10-18 | Añadir al estudio un elemento encontrado en el diccionario con la función `benkyo_create_card` | El cliente no conoce su `account_id`, así que no puede hacer un `insert` directo sin exponerlo; la función resuelve la cuenta desde la sesión, valida que el elemento exista y es idempotente (añadir dos veces devuelve la misma tarjeta). Es `security invoker`, así que sigue sujeta a RLS y nunca puede crear tarjetas ajenas | Aceptada |
| ADR-029 | 2026-10-18 | Hacer la revisión editorial una pantalla de solo lectura (`/review`); el paso de `draft` a `reviewed` sigue en el SQL Editor | Revisar 188 filas sin ayuda de la aplicación es incómodo, así que conviene presentarlas agrupadas por tipo con sus datos. Escribir el estado desde el cliente abriría el `UPDATE` sobre todo el contenido a cualquier cuenta autenticada, o obligaría a una función `security definer`, y todavía no hace falta: el contenido es de solo lectura desde el cliente (ADR-023, ADR-024) y la revisión es un trabajo de una sola persona. Si algún día hay que escribir el estado desde la app, se hará con una función acotada que solo toque `review_status` | Aceptada (el contenido inicial ya está marcado: `supabase/reviewed.sql`) |
| ADR-030 | 2026-10-18 | Estudiar cada silabario en una sola lección (`hiragana`, `katakana`), en cuadrícula, con quince ejercicios por lección generados desde el propio contenido | Repartir el gojūon en tres lecciones obligaba a saltar entre pantallas para ver el silabario entero y dejaba lecciones con dos o tres preguntas. Con una lección por silabario el contenido se ve completo y la cuadrícula ayuda a memorizar la tabla. Los quince ejercicios se generan en el seed (no a mano) para que no haya que escribirlos ni mantenerlos: alternan «carácter → romaji» y «romaji → carácter» y usan distractores de la misma fila, que son los que de verdad se confunden. Al completar la lección se crean 46 tarjetas, así que el repaso las sirve por tandas (`SESSION_LIMIT`) | Aceptada |
| ADR-031 | 2026-10-18 | El repaso pregunta con cuatro opciones cuando la respuesta es corta: acertar vale «Bien» y fallar «Otra vez», y sigue programando FSRS | Reconocer la respuesta entre cuatro es más rápido que revelarla y autoevaluarse, y encaja con cómo se practican los kana. La calificación no se inventa: se traduce a dos de las cuatro notas de FSRS, que sigue decidiendo cuándo vuelve cada tarjeta (ADR-016, ADR-018). Se descartan el «Difícil» y el «Fácil» para no pedir dos decisiones por tarjeta. La gramática (respuesta larga) y las tarjetas sin tres distractores siguen con el método anterior. Con cuatro opciones hay un 25 % de acierto por azar, así que la primera pasada vale menos que un recuerdo real; por eso no se marca nada como «dominado» ni se retira la tarjeta del ciclo | Aceptada |
| ADR-032 | 2026-10-18 | Pronunciar con la voz del navegador (Web Speech API, `ja-JP`) en lugar de con archivos de audio; el botón solo se muestra si el sistema tiene voz japonesa, y en los kanji se pronuncia la lectura | No hay que grabar, licenciar ni servir audio, y cada palabra nueva suena sin trabajo extra. Una voz sintética es peor que una grabación humana, pero sirve para lo que se busca ahora: poner sonido a lo que ya se estudia. El coste es que depende del sistema: si no hay voz japonesa, la función desaparece en lugar de sonar mal. El botón se esconde también en la pregunta del repaso hasta que se responde, porque oír la respuesta la revelaría. Reintroduce la voz que ADR-005 había dejado fuera del MVP | Retirada (2026-12-01: la voz del navegador no funciona en Linux y no se puede probar en Windows) |
| ADR-033 | 2026-11-26 | Proteger las rutas con un guardián en el cliente (`AuthGuard`) en lugar de middleware del servidor | Las páginas se generan como estáticas y la sesión de Supabase vive en `localStorage`, así que el servidor no puede leerla antes de hidratar; un middleware exigiría cambiar a sesiones por cookie. El guardián solo mejora la navegación (vuelve a `/login?next=…` y saca del formulario a quien ya entró): la protección real de los datos sigue siendo RLS | Aceptada |
| ADR-034 | 2026-11-26 | Respaldar los datos personales con una exportación JSON desde `/profile`, sin importación automática | El MVP pide una estrategia de respaldo, no una restauración completa. El JSON conserva los nombres de columna de la base y omite `account_id`, así que se puede reimportar a mano con la cuenta de destino; el contenido compartido no se duplica porque vive en el `seed`. El historial se pagina para no truncarse en las 1000 filas de PostgREST. La importación automática queda para cuando haya una necesidad real | Aceptada |
| ADR-035 | 2026-11-28 | Modelar la lectura como texto → frases → tokens | Una frase necesita traducción y lectura completa, pero el furigana y el detalle de una palabra se pintan por token; una simple división por caracteres no distingue partículas, formas conjugadas ni compuestos. Los tokens guardan lectura y significado, y enlazan opcionalmente con `learning_items` para añadir la palabra al estudio. El seed comprueba que la suma de `surface` reconstruye la frase. Las frases guardadas se retiraron el 2026-12-01 | Aceptada |
| ADR-036 | 2026-11-28 | Añadir «Lectura» como sexto destino de la navegación principal | La lectura es una pantalla de primer nivel y no debía quedar escondida tras el diccionario o los cursos. En móvil la barra pasa a seis columnas con texto de 11 px y etiquetas truncables; las áreas táctiles siguen teniendo al menos 56 px. Ajusta ADR-025 | Aceptada |

### Plantilla para nuevas decisiones

```text
ID:
Fecha:
Contexto:
Opciones consideradas:
Decisión:
Motivo:
Consecuencias:
Estado: propuesta / aceptada / reemplazada
```

---

## 16. Referencias técnicas

Consultar la documentación oficial durante la implementación y comprobar las versiones compatibles.

- Astro: https://docs.astro.build/
- React: https://react.dev/
- TypeScript: https://www.typescriptlang.org/docs/
- Tailwind CSS: https://tailwindcss.com/docs
- Supabase: https://supabase.com/docs
- FSRS: https://github.com/open-spaced-repetition
- JMdict / EDRDG: https://www.edrdg.org/jmdict/edict.html
- KANJIDIC2: https://www.edrdg.org/wiki/index.php/KANJIDIC_Project
- Tatoeba: https://tatoeba.org/
- JLPT: https://www.jlpt.jp/e/

---

## 17. Plantilla de cierre de sesión

Copiar y completar al terminar una sesión importante:

```markdown
### Sesión — AAAA-MM-DD

**Objetivo**
- 

**Completado**
- [ ] 

**Archivos o módulos modificados**
- 

**Pruebas ejecutadas**
- 

**Problemas pendientes**
- 

**Decisiones tomadas**
- 

**Siguiente paso concreto**
- 
```

---

## 18. Regla final de dirección

El proyecto avanza cuando existe una funcionalidad completa, probada y utilizable; no cuando aumenta el número de carpetas o tablas.

Prioridad permanente:

1. Fiabilidad del ciclo de estudio.
2. Calidad del contenido.
3. Persistencia y seguridad.
4. Facilidad de uso.
5. Ampliaciones y personalización.

**Siguiente acción:** inicializar el repositorio, crear la aplicación Astro y dejar una página ejecutándose localmente. Después, actualizar la sección 3 con el resultado real.
