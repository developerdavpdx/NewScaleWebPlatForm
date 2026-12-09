# AGENTS.md — PTM NewScale (portal + Web API)

Guia para agentes y desarrolladores. Complementa a `cambios.txt` (bitacora
detallada) y a `SQL_MIGRACION/MIGRACIONES_APLICADAS.md` (BD).

---

## 1. Arquitectura

- **Portal**: ASP.NET MVC 5 sobre .NET Framework 4.8 (Visual Studio 2022).
  - `PTM/Controllers`, `PTM/Views`, `PTM/Scripts`, `PTM/Styles`, `PTM/Content`.
- **API**: ASP.NET Core (.NET 9) en
  `C:\Paradox\PTM\DEVELOPMENT\NEWSCALE\NewScaleWebApi` (proyecto
  `WebApiPtmHana`). El portal la consume por HTTP; no habla directo con HANA.
- **BD**: SAP HANA Cloud. El equipo **no** tiene DBADMIN: los scripts los
  aplica el usuario en el ambiente correspondiente.
- **SQL Server local**: el portal tambien usa `sqlConnection` (Web.config)
  para algunos modulos; cada ambiente conserva su cadena.

## 2. Ambientes

| Ambiente | Portal | API | BD |
|---|---|---|---|
| LOCAL | `https://localhost:44390` (IIS Express) | `https://localhost:7227` | local |
| TEST | `http://129.80.97.150:9099/` | `http://129.80.97.150:9098` | `TEST_JUNIO_2026` |
| PROD | (definir con el usuario) | (definir) | produccion |

- `Web.config` y `appsettings*.json` **no viajan** en los kits.
- En TEST: `Ambiente=TEST`, `WebApiURL=http://129.80.97.150:9098`.
- Sello del Login: `sello-test` / `sello-prod` (segun `Ambiente`).

## 3. Despliegue

- **Cambios de .js / .css / .cshtml**: bandejas
  `SCRIPTJS_MIGRACION_RAPIDA`, `CSS_MIGRACION_RAPIDA`,
  `VIEWS_MIGRACION_RAPIDA` → subcarpeta por esquema → al publicar, mover a
  `PUBLICADOS/<yyyyMMdd>/`.
- **Cambios de C# / bin / Web.config**: kit completo (`deploy/`).
  - `deploy/build.ps1` → `dist/<version>/site`
  - `deploy/build-api.ps1` → `dist/<version>/api`
  - `deploy/build-kit.ps1 -Environment TEST` → `dist/deploy-kit_TEST_<version>.zip`
- El usuario publica por Escritorio Remoto (no hay acceso directo al
  servidor desde desarrollo).
- Rutas del servidor: portal `C:\inetpub\wwwroot\NewScaleTest`, API
  `C:\inetpub\wwwroot\NewScaleApiTest`.

## 4. Base de datos

- Scripts en `SQL_MIGRACION/PENDIENTES/TEST_JUNIO_2026/` con encabezado y
  rollback. El usuario los aplica.
- Al validar: mover a `APLICADOS/` y registrar en `MIGRACIONES_APLICADAS.md`.
- Respaldar definiciones previas en `SQL_ORIGINALES/`.
- Si un SP cambia, el cambio equivalente en la API debe quedar listado.

## 5. Mapa de modulos

| Modulo | Vista | JS | Controller | API / SP |
|---|---|---|---|---|
| Dashboard | `Inicio/Index` | `Scripts/Inicio/InicioJS.js` | `InicioController` | `GetAllPtPvc`, `GetAllPtIny`, `GetDataGraph` |
| Ordenes de Fabricacion | `OrdenesFabricacion/Index` | `OrdenesFabricacion/OrdenesFabricacion.js` | `OrdenesFabricacionController` | por confirmar |
| Detalles OF | `DetallesFO/Index` | `DetallesFO/DetallesFO.js` | `DetallesFOController` | por confirmar |
| Datos Maestros | `DatosMaestros/Index` | `DatosMaestros/DatosMaestroJS.js` | `DatosMaestrosController` | SkuInfos |
| Datos Maestros Corrugado | `DatosMaestros/DatosMaestrosCorrugado` | `Corrugado/DatoasMaestros/DatosMaestrosCorrugado.js` | `DatosMaestrosController` | SkuInfos, SKUkgHrporLinea |
| Asignacion de Lineas | `AsignacionLinia/Index` | `AsignacionLineas/AsignacionLineasJS.js` | `AsignacionLiniaController` | Lineas |
| Asignacion Corrugado | `AsignacionLinia/AsignacionLineaCorrugado` | `Corrugado/AsignacionLineas/AsignacionLineasCorrugado.js` | `CorrugadosController` | `GetLiniesCorrugados`, `AsignarLinea`, `DeleteLinie` |
| Producto Terminado PVC | `ProductoTerminado/Index` | `ProductoTerminado/ProductoTerminado.js` | `ProductoTerminadoController` | `FiltrarProductoTerminado` |
| Producto Terminado INY | `ProdTerminadoINY/Index` | `ProductoTerminadoINY/ProductoTermInyJS.js` | `ProdTerminadoINYController` | `FiltrarProductoTerminado` |
| Historial de Pesadas | `HistorialPedidas/Index` | `HistorialPesadas/HistorialPesada.js` | `HistorialPedidasController` | `SPPDX_GetSkuPT` |
| Taras / Kg-Hora | `Taras/Index` | `Taras/Taras.js` | `TarasController` | por confirmar |
| Molinos: inventario | `Molinos/Index` | `Molinos/MolinosJs.js` | `MolinosController` | `/api/Scrap/GetAllScrap` |
| Molinos: ingresos | `Molinos/Ingresos` | `Molinos/Ingresos.js` | `MolinosController` | TVP `TvpdxMolinoIngresos` |
| Molinos: dashboard | `Molinos/DashboardMolinos` | `Molinos/DashboardMolinos.js` | `MolinosController` | `DatosDashboard` |
| Molinos: catalogos | `Molinos/CatalogosMolino` | `Molinos/CatalogosMolino.js` | `MolinosController` | por confirmar |
| Molinos: articulos | `Molinos/CatalogosArticulosMolino` | `Molinos/CatalogosArticuloMolino.js` | `MolinosController` | por confirmar |
| Molinos: molineros | `Molinos/CatalogosMolinerosMolino` | `Molinos/CatalogosMolinerosMolino.js` | `MolinosController` | por confirmar |
| Molinos: reporte | `Molinos/ReporteMolinos` | `Molinos/ReporteMolinos.js` | `MolinosController` | `ObtenerDatosReporteMolinos` |
| Molinos: concentrado | `Molinos/ConcentradoDeInventariosMolino` | `Molinos/ConcentradoDeInventariosMolino.js` | `MolinosController` | prototipo con datos fijos |
| Operador: dashboard | `Operador/DashboardCorrugados` | `Operadores/Corrugado/Dashboard/DashboardCorrugados.js` | `OperadorController` | `GetAllPtPvc`, `GetDataGraph` |
| Operador: pesaje PT | `Operador/PesajePTCorrugados` | `Operadores/Corrugado/PesajePT/PesajePTCorrugados.js` | `CorrugadosController` | `/api/Basculas`, `/api/Corrugados` |
| Operador: envio scrap | `Operador/EnvioScrapCorrugados` | `Operadores/Corrugado/EnvioScrap/EnvioScrapCorrugados.js` | `CorrugadosController` | `/api/Corrugados` |
| Operador: reimpresiones | `Operador/ReimpresionesCorrugados` | `Operadores/Corrugado/Reimpresion/ReimpresionCorrugados.js` | `OperadorController` | `InfoTickets/GetTickets2` |
| Pesaje de Molinos | `PesajeMolinos/Index` | `PesajeMolinosJS/PesajeMolinosJS.js` | `PesajeMolinosController` | `getTicketTemplateMolinos` |
| Pesaje PT (PVC/INY) | `PesajePt/Index` | `PesajePtJS/PesajePtScripts.js` | `PesajePtController` | `ProductTerminado/GetLineas` |

> Las columnas "API / SP" se completan cuando se toque cada modulo.

## 6. Reglas de negocio PT CORR (pendientes del documento de observaciones)

- Embalaje del SKU: **Atado** o **Rollo** (no Tarima).
- Cantidades por material: **no aplican costales ni arpilla**.
- **Tara unica** (hoy se duplica con "Variable (Tara)" y "Tarima").
- **Anillos si aplica**.
- Lineas de Corrugado: **7 lineas**; se debe poder eliminar; proceso
  **PT CORR** (no PVC).
- Corrugador por defecto segun linea:
  `1=15-30, 2=30-30, 3=60-30, 4=08-30, 5=04-30, 6=15-30, 7=30-30`.
- Producto Terminado: columna **Corrugador** despues de Linea.
- **Dos tipos de scrap**: scrap de proceso y scrap por cortes de sierra
  (kg y % separados).
- Scrap escaneado: **diametro** (O menor / O mayor), no familia.
- Historiales: **PT** (base para SAP) y **Scrap** (editable).
- Etiquetas: revisar la estructura ZPL vigente antes de cambiarla.

## 7. Convenciones de codigo

- Solo presentacion en vistas: conservar IDs y funciones que usa el JS.
- CSS scopeado por vista (`.xx-page`) para no filtrar reglas globales.
- Iconos: **Font Awesome 5 por JS** (el layout carga `Scripts/all.min.js`).
  Los nombres con `-o` no existen (usar `fa-clock`, `fa-file-excel`, etc.).
- `.cshtml` guardados con **BOM UTF-8** (Razor compila ANSI sin BOM).
- CSS/JS propios con cache-buster `?v=<ticks>`.
- Modales con `data-toggle` / `data-dismiss` (Bootstrap 4 JS).
- No tocar controladores ni logica de negocio si el cambio es visual.

## 8. Documentos

- `cambios.txt`: bitacora general del proyecto.
- `RESUMEN_AJUSTES.txt`: historial corto de ajustes por sesion.
- `SQL_MIGRACION/`: scripts y bitacora de BD.
- `deploy/`: kit de despliegue.
