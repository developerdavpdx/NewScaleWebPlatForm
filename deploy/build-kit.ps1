<#
    build-kit.ps1 - Arma el ZIP de despliegue para llevar al servidor.

    Uso:
        powershell -ExecutionPolicy Bypass -File deploy\build-kit.ps1 -Environment TEST
        powershell -ExecutionPolicy Bypass -File deploy\build-kit.ps1 -Environment TEST -Origen dist\20261209_01\site -ApiOrigen dist\20261209_01\api

    Salida:
        dist\deploy-kit_<AMBIENTE>_<version>.zip

    Estructura del kit:
        site\                 portal publicado (sin Web.config)
        api\                  Web API publicada (sin appsettings*.json), opcional
        deploy-robocopy.ps1   motor de publicacion (se ejecuta en el servidor)
        desplegar.bat / .ps1  lanzador con UAC
        simular.bat           simulacion sin copiar
        app_offline.htm       pagina de mantenimiento
        LEEME.txt             instrucciones
#>
param(
    [ValidateSet("TEST", "PROD")]
    [string]$Environment = "TEST",
    [string]$Origen = "",
    [string]$ApiOrigen = "",
    [string]$Version = ""
)

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$distRoot = Join-Path $root "dist"

if (-not (Test-Path $distRoot)) { throw "No existe la carpeta dist. Ejecuta primero deploy\build.ps1" }

# Si no se indica origen, tomamos el dist mas reciente que tenga site
if ([string]::IsNullOrWhiteSpace($Origen)) {
    $candidatos = Get-ChildItem $distRoot -Directory |
        Where-Object { Test-Path (Join-Path $_.FullName "site") } |
        Sort-Object LastWriteTime -Descending
    if (-not $candidatos) { throw "No hay publicaciones en dist\<version>\site. Ejecuta deploy\build.ps1" }
    $Origen = Join-Path $candidatos[0].FullName "site"
    if ([string]::IsNullOrWhiteSpace($Version)) { $Version = $candidatos[0].Name }
}

if (-not (Test-Path $Origen)) { throw "No existe el origen: $Origen" }
if ([string]::IsNullOrWhiteSpace($Version)) { $Version = Get-Date -Format "yyyyMMdd_HHmm" }

# La API es opcional
if ([string]::IsNullOrWhiteSpace($ApiOrigen)) {
    $apiCandidata = Join-Path (Split-Path -Parent $Origen) "api"
    if (Test-Path $apiCandidata) { $ApiOrigen = $apiCandidata }
}

$kit = Join-Path $distRoot ("kit_" + $Environment + "_" + $Version)
if (Test-Path $kit) { Remove-Item $kit -Recurse -Force }
New-Item -ItemType Directory -Path $kit -Force | Out-Null

Write-Host "Armando kit $Environment $Version"
Write-Host "  site: $Origen"
Copy-Item $Origen (Join-Path $kit "site") -Recurse -Force

$incluyeApi = $false
if ($ApiOrigen -and (Test-Path $ApiOrigen)) {
    Write-Host "  api : $ApiOrigen"
    Copy-Item $ApiOrigen (Join-Path $kit "api") -Recurse -Force
    $incluyeApi = $true
}

# Motor y lanzadores
Copy-Item (Join-Path $PSScriptRoot "deploy-robocopy.ps1") $kit -Force
Copy-Item (Join-Path $PSScriptRoot "app_offline.htm") $kit -Force
Copy-Item (Join-Path $PSScriptRoot "kit\*") $kit -Force

$commit = "sin-git"
if (Get-Command git -ErrorAction SilentlyContinue) {
    $hash = git -C $root rev-parse --short HEAD 2>$null
    if ($LASTEXITCODE -eq 0 -and $hash) { $commit = $hash.Trim() }
}

$leeme = @"
KIT DE DESPLIEGUE - PTM NewScale
================================
Ambiente    : $Environment
Version     : $Version
Fecha       : $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')
Commit      : $commit
Incluye API : $(if ($incluyeApi) { "SI" } else { "NO" })

CONTENIDO
  site\                 Portal publicado (sin Web.config)
  api\                  Web API publicada (sin appsettings*.json), si aplica
  deploy-robocopy.ps1   Motor de publicacion
  desplegar.bat/.ps1    Publica el kit
  simular.bat           Solo lista lo que copiaria
  app_offline.htm       Pagina de mantenimiento

COMO PUBLICAR (en el servidor)
  1. Copiar el ZIP por Escritorio Remoto.
  2. Borrar C:\backup\kit_$Environment si existe y descomprimir ahi el ZIP.
     (No descomprimir encima: Windows conserva archivos viejos.)
  3. Abrir C:\backup\kit_$Environment
  4. Opcional: ejecutar simular.bat para ver que archivos cambiarian.
  5. Ejecutar desplegar.bat (pide UAC).

DESTINOS POR DEFECTO
  Portal : C:\inetpub\wwwroot\NewScaleTest      (http://129.80.97.150:9099/)
  API    : C:\inetpub\wwwroot\NewScaleApiTest   (http://129.80.97.150:9098/)

REGLAS
  - Web.config y appsettings*.json NO viajan: cada ambiente conserva los suyos.
  - Si el kit trae DLL, el motor activa app_offline.htm durante la copia.
  - Si no hay archivos por copiar, termina sin tocar el sitio.
  - El motor valida el sello del Login (sello-test / sello-prod).
  - Log en: <kit>\logs\deploy_<ambiente>_<fecha>.log
"@
$leeme | Set-Content -Path (Join-Path $kit "LEEME.txt") -Encoding UTF8

$zip = Join-Path $distRoot ("deploy-kit_" + $Environment + "_" + $Version + ".zip")
if (Test-Path $zip) { Remove-Item $zip -Force }
Compress-Archive -Path (Join-Path $kit "*") -DestinationPath $zip -CompressionLevel Optimal

$peso = [Math]::Round((Get-Item $zip).Length / 1MB, 1)
Write-Host ""
Write-Host "Kit listo: $zip ($peso MB)"
