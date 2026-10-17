-- Elimina las tablas de un proyecto de aprendizaje anterior que ya no se usan.
-- Deben desaparecer antes de crear el modelo de datos de Benkyo (sección 6 del
-- documento de dirección), que reutiliza los nombres `courses` y `lessons`.
--
-- Las tablas dependientes se eliminan primero; `cascade` cubre las claves foráneas.
-- Copia de seguridad previa de los datos: fuera del repositorio.

drop table if exists lesson_tags cascade;
drop table if exists lesson_content_blocks cascade;
drop table if exists lessons cascade;
drop table if exists courses cascade;
drop table if exists tags cascade;
