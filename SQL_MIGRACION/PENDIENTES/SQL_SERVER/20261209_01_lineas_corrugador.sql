-- =====================================================================
-- Objetivo   : Corrugador por defecto en las lineas de Corrugado
-- Ambiente   : SQL Server de la API (ConnectionStrings:SQLConnection)
--              OJO: NO es HANA / TEST_JUNIO_2026
-- Objeto(s)  : tabla Lineas (columna Corrugador)
--              SP Sppdx_CorrugadosGeneral
-- Aplica     : Usuario
-- Orden      : 01
-- Depende de : ninguno
-- Rollback   : ver el bloque ROLLBACK al final
-- API        : Corrugados/GetLiniesCorrugados (leer)
--              Corrugados/CreateNewLinieCorrugados (crear)
--              Corrugados/UpdateCorrugadorLinea (editar)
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
--    1=15-30, 2=30-30, 3=60-30, 4=08-30, 5=04-30, 6=15-30, 7=30-30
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
-- 3) SP Sppdx_CorrugadosGeneral
--    - OPC 0: devuelve Corrugador
--    - OPC 1: guarda Corrugador (o el default segun la linea)
--    - OPC 5 (nuevo): actualiza el Corrugador de una linea
-- ---------------------------------------------------------------------
ALTER PROCEDURE Sppdx_CorrugadosGeneral

    @OPC INT,

    @Planta INT,

	@Linea INT,

	@Proceso NVARCHAR(50),

	@Json NVARCHAR(MAX),	--Datos varios



	@Result INT OUTPUT,	--Bandera para responder en operaciones de insert

	@ErrorMessage NVARCHAR(4000) OUTPUT,	--capturamos los posibles errores generados en las operaciones para responderlos hacia el API

	@Corrugador NVARCHAR(20) = NULL		--Corrugador de la linea (PT CORR)

AS

BEGIN

	SET NOCOUNT ON;

	SET @Result = 0;

    SET @ErrorMessage = '';



			---------------ASIGNACION DE LINEAS------------

    IF (@OPC = 0)	--Obtenemos las lineas existentes y sus datos respectivos

    BEGIN

        SELECT

            COUNT(*) AS NumeroLineas,

            OrdenFabricacion,

            kgXHr,

            itemCodeLinea,

			asignado,

			numLinea,

			proceso,

			Corrugador

        FROM Lineas

        WHERE Planta = @Planta

			AND Proceso = @Proceso

        GROUP BY OrdenFabricacion, kgXHr, itemCodeLinea, asignado, numLinea, proceso, Corrugador

		ORDER BY NumLinea;

    END

    

	IF (@OPC = 1)	--Creamos una nueva linea (Corrugados)

    BEGIN

        BEGIN TRY

            INSERT INTO Lineas (Descripcion, Asignado, Proceso, KgXHr, Planta, NumLinea, Corrugador)

            VALUES ('Linea de producción de corrugado', 0, @Proceso, 0.00, @Planta, @Linea,
                    ISNULL(NULLIF(LTRIM(RTRIM(@Corrugador)), ''), CASE @Linea
                        WHEN 1 THEN '15-30'
                        WHEN 2 THEN '30-30'
                        WHEN 3 THEN '60-30'
                        WHEN 4 THEN '08-30'
                        WHEN 5 THEN '04-30'
                        WHEN 6 THEN '15-30'
                        WHEN 7 THEN '30-30'
                    END));



			--Si la creacion fue exitosa

            IF @@ROWCOUNT > 0

                SET @Result = 1; -- Éxito

        END TRY

        BEGIN CATCH

			--si no se realiza la insercion, capturamos el error para devolverlo

            SET @ErrorMessage = ERROR_MESSAGE(); -- Captura el mensaje de error

            SET @Result = 0;

        END CATCH

    END



	IF (@OPC = 2)	--eliminamos una linea (Corrugados)

    BEGIN

        BEGIN TRY

            DELETE FROM Lineas 

				WHERE Planta = @Planta

					AND NumLinea = @Linea

					AND Proceso = @Proceso



			--Si se elimina correctamente

            IF @@ROWCOUNT > 0

                SET @Result = 1; -- Éxito

        END TRY

        BEGIN CATCH

			--si surge un error, capturamos el error para devolverlo

            SET @ErrorMessage = ERROR_MESSAGE(); -- Captura el mensaje de error

            SET @Result = 0;

        END CATCH

    END



	IF (@OPC = 3)	--obtenemos el historial de asignaciones de una linea seleccionada (Corrugados)

    BEGIN

        SELECT 

			Trabajador AS 'Usuario',

			FechaAsignacion AS 'Fecha',

			CodigoItem AS 'Codigo'

		FROM BitacoraAsignacionLinias

		WHERE Planta =  @Planta

			AND Linea = @Linea

			AND Proceso = @Proceso

			--AND FechaAsignacion BETWEEN '2025-01-25' AND '2025-03-25'

			AND FechaAsignacion BETWEEN DATEADD(DAY, -30, CAST(GETDATE() AS DATE)) AND CAST(GETDATE() AS DATE) --registros entre hoy, y hace 30 dias

    END



	---------------PESAJE PT------------

	IF (@OPC = 4)	--Validamos que el codigo escaneado exista en la linea escaneada (buscamos solo en lineas asignadas)

    BEGIN

		DECLARE @code NVARCHAR(100);



		-- Extraemos "code" del JSON enviado en @Json

		SELECT @code = [value]

		FROM OPENJSON(@Json)

		WITH ([value] NVARCHAR(100) '$.code');



		-- Verificamos si existe la linea con el code asignado

		IF EXISTS (

			SELECT 1

			FROM Lineas

			WHERE Planta = @Planta

			  AND NumLinea = @Linea

			  AND Proceso = @Proceso

			  AND ItemCodeLinea = @code

			  AND Asignado = 1  -- solo líneas asignadas

		)

		BEGIN

			-- Retornamos algo indicativo que sí se encontró

			SELECT 1 AS ExisteCodigo;

		END

		ELSE

		BEGIN

			-- Retornamos que no se encontró

			SELECT 0 AS ExisteCodigo;

		END

	END



	-- OPC 5: actualizar el corrugador de una linea (PT CORR)

	IF (@OPC = 5)

	BEGIN

		BEGIN TRY

			UPDATE Lineas

			SET Corrugador = NULLIF(LTRIM(RTRIM(@Corrugador)), '')

			WHERE Planta = @Planta

				AND NumLinea = @Linea

				AND Proceso = @Proceso;



			IF @@ROWCOUNT > 0

				SET @Result = 1;

			ELSE

				SET @ErrorMessage = 'No se encontró la línea para actualizar el corrugador.';

		END TRY

		BEGIN CATCH

			SET @ErrorMessage = ERROR_MESSAGE();

			SET @Result = 0;

		END CATCH

	END



	--Next OPC

END;
GO

-- =====================================================================
-- ROLLBACK (solo si hay que revertir)
-- ---------------------------------------------------------------------
-- ALTER TABLE Lineas DROP COLUMN Corrugador;
-- (y restaurar el SP desde SQL_ORIGINALES/Sppdx_CorrugadosGeneral_20261209.sql)
-- =====================================================================
