# Scripts pendientes — TEST_JUNIO_2026

Aqui se dejan los scripts que el usuario debe aplicar en la base de pruebas
`TEST_JUNIO_2026`. **No se ejecutan desde el portal.**

## Convencion de nombre

```
<yyyyMMdd>_<consecutivo>_<descripcion_corta>.sql
```

Ejemplo: `20261209_01_scrap_cortes_sierra.sql`

## Encabezado obligatorio

```sql
-- =====================================================================
-- Objetivo   :
-- Ambiente   : TEST_JUNIO_2026
-- Objeto(s)  : (tabla / SP / vista)
-- Aplica     : Usuario (DBA de guardia)
-- Orden      : 01 de NN
-- Depende de : (otro script o "ninguno")
-- Rollback   : (como revertir; si no aplica, indicarlo)
-- API        : (endpoint/modelo que depende de este cambio o "ninguno")
-- =====================================================================
```

## Notas del proyecto

- La base de produccion es **SAP HANA Cloud**. El equipo de desarrollo no
  tiene DBADMIN; el usuario aplica los scripts.
- En HANA usar `CREATE OR REPLACE PROCEDURE` cuando corresponda. Si el
  objeto se migra a on-premise, usar `ALTER PROCEDURE` (ver guia de
  despliegues).
- Antes de cambiar un SP, respaldar su definicion en `SQL_ORIGINALES/`.
- Al aplicarlo y validarlo, mover el archivo a `../APLICADOS/` y registrar
  la fila en `../../MIGRACIONES_APLICADAS.md`.
