# Migraciones aplicadas — PTM NewScale

Bitacora de scripts SQL. Una fila por script, en orden de aplicacion.

## Reglas

1. Todo script nuevo entra en `PENDIENTES/<AMBIENTE>/` con un encabezado
   (objetivo, objeto, ambiente, rollback y "quien lo aplica").
2. El ambiente de pruebas es **TEST_JUNIO_2026**. En este proyecto los
   scripts los aplica el usuario (no hay DBADMIN para el equipo de
   desarrollo).
3. Un script solo pasa a `APLICADOS/` cuando esta **validado en el portal**,
   no solo ejecutado.
4. Antes de modificar un SP o una tabla, guardar su definicion vigente en
   `../SQL_ORIGINALES/`.
5. Si un cambio de BD afecta al portal, debe existir el cambio equivalente
   en la Web API (endpoint/modelo) y quedar anotado en la misma fila.

## Estados

- **Pendiente**: el script esta en `PENDIENTES`, aun no se aplica.
- **Aplicado**: se ejecuto y se valido en el portal.
- **Obsoleto**: se reemplazo por otro script (mover a `OBSOLETO/`).

## Bitacora

| Fecha | Ambiente | Script | Objeto | Estado | Aplica | Notas |
|---|---|---|---|---|---|---|
| 2026-12-09 | SQL Server TEST | 20261209_01_lineas_corrugador.sql | Lineas / Sppdx_CorrugadosGeneral | **Pendiente** | Usuario | Agrega columna Corrugador y valores por linea; falta ajustar el SP con su definicion actual |

<!--
Ejemplo de fila:
| 2026-12-09 | TEST_JUNIO_2026 | 20261209_01_scrap_cortes_sierra.sql | SPPDX_... | Pendiente | Usuario | Agrega el tipo de scrap por cortes de sierra |
-->
