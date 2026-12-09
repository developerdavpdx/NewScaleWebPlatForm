# Scripts pendientes — SQL Server (API)

Aqui van los cambios que NO son HANA: la API de Corrugados usa SQL Server
(`ConnectionStrings:SQLConnection`), no la base HANA.

- Tabla principal: `Lineas` (EF Core) y el SP `Sppdx_CorrugadosGeneral`.
- El usuario aplica los scripts en el SQL Server de TEST.
- Al validarlos, moverlos a `../../APLICADOS/SQL_SERVER/` y registrar la
  fila en `../../MIGRACIONES_APLICADAS.md`.

Para obtener la definicion vigente de un SP:

```sql
EXEC sp_helptext 'Sppdx_CorrugadosGeneral';
```

Guardar el resultado en `SQL_ORIGINALES/Sppdx_CorrugadosGeneral_<fecha>.sql`
antes de modificarlo.
