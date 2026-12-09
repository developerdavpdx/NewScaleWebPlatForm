CREATE PROCEDURE NombreDelProcedimiento

    @OPC INT,

    @Planta INT,

	@Linea INT,

	@Proceso NVARCHAR(50),

	@Json NVARCHAR(MAX),	--Datos varios



	@Result INT OUTPUT,	--Bandera para responder en operaciones de insert

	@ErrorMessage NVARCHAR(4000) OUTPUT	--capturamos los posibles errores generados en las operaciones para responderlos hacia el API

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

			proceso

        FROM Lineas

        WHERE Planta = @Planta

			AND Proceso = @Proceso

        GROUP BY OrdenFabricacion, kgXHr, itemCodeLinea, asignado, numLinea, proceso

		ORDER BY NumLinea;

    END

    

	IF (@OPC = 1)	--Creamos una nueva linea (Corrugados)

    BEGIN

        BEGIN TRY

            INSERT INTO Lineas (Descripcion, Asignado, Proceso, KgXHr, Planta, NumLinea)

            VALUES ('Linea de producción de corrugado', 0, @Proceso, 0.00, @Planta, @Linea);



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



	--Next OPC

END;
