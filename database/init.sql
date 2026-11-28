-- ============================================================
-- Sistema de Gestión Universitaria
-- PostgreSQL 18
-- Ejecutar como superusuario (postgres)
-- ============================================================

-- 1. Base de datos
CREATE DATABASE sistema_universitario;

-- 2. (Opcional) Usuario dedicado para la aplicación
--    Si lo usas, actualiza DB_USERNAME / DB_PASSWORD en application.properties.
-- CREATE USER universidad WITH PASSWORD 'universidad123';
-- ALTER DATABASE sistema_universitario OWNER TO universidad;

-- 3. Las tablas las crea Hibernate (ddl-auto=update).
--    Verificación posterior:
--    \c sistema_universitario
--    \dt
--    SELECT * FROM estudiantes;
