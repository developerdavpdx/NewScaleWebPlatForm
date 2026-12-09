-- =====================================================================
-- Objetivo   : Agregar el corrugador por defecto a las lineas de Corrugado
-- Ambiente   : SQL Server de la API (ConnectionStrings:SQLConnection)
--              OJO: NO es HANA / TEST_JUNIO_2026
-- Objeto(s)  : tabla Lineas (columna Corrugador)
--              SP Sppdx_CorrugadosGeneral (pendiente de ajustar)
-- Aplica     : Usuario
-- Orden      : 01
-- Depende de : ninguno
-- Rollback   : ALTER TABLE Lineas DROP COLUMN Corrugador;
-- API        : Corrugados/GetLiniesCorrugados (leer)
--              Corrugados/CreateNewLinieCorrugados (guardar)
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) Columna nueva
-- ---------------------------------------------------------------------
IF COL_LENGTH('Lineas', 'Corrugador') IS NULL
BEGIN
    ALTER TABLE Lineas ADD Corrugador NVARCHAR(20) NULL;
    PRINT 'Columna Corrugador agregada a Lineas.';
END
ELSE
BEGIN
    PRINT 'La columna Corrugador ya existe.';
END
GO

-- ---------------------------------------------------------------------
-- 2) Valor por defecto segun el numero de linea (solo si esta vacio)
--    Linea 1=15-30, 2=30-30, 3=60-30, 4=08-30, 5=04-30, 6=15-30, 7=30-30
-- ---------------------------------------------------------------------
UPDATE Lineas
SET Corrugador = CASE NumLinea
        WHEN 1 THEN '15-30'
        WHEN 2 THEN '30-30'
        WHEN 3 THEN '60-30'
        WHEN 4 THEN '08-30'
        WHEN 5 THEN '04-30'
        WHEN 6 THEN '15-30'
        WHEN 7 THEN '30-30'
        ELSE Corrugador
    END
WHERE Proceso = 'Corrugado'
  AND (Corrugador IS NULL OR LTRIM(RTRIM(Corrugador)) = '');
GO

-- ---------------------------------------------------------------------
-- 3) SP Sppdx_CorrugadosGeneral  ->  PENDIENTE
-- ---------------------------------------------------------------------
-- Para completar este script necesitamos la definicion actual del SP.
-- En el servidor ejecutar:
--
--     EXEC sp_helptext 'Sppdx_CorrugadosGeneral';
--
-- y guardarla en SQL_ORIGINALES/Sppdx_CorrugadosGeneral_<fecha>.sql.
--
-- Cambios que hay que aplicarle:
--   a) OPC = 0 (obtener lineas): incluir la columna en el SELECT, con alias
--      "corrugador", para que la API la pueda leer.
--   b) OPC = 1 (crear linea): recibir un parametro @Corrugador (NVARCHAR(20))
--      y guardarlo en la fila nueva.
--   c) (opcional) OPC de actualizacion si se permite editar el corrugador.
--
-- La API y el portal ya estan preparados para mostrar el corrugador por
-- defecto segun el numero de linea (15-30, 30-30, ...).
-- =====================================================================
