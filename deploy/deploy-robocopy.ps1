<#
    deploy-robocopy.ps1 - Motor de publicacion (se ejecuta EN EL SERVIDOR).

    Uso normal: lo llama desplegar.bat / desplegar.ps1 del kit.
    Tambien se puede ejecutar a mano:
        .\deploy-robocopy.ps1 -Environment TEST -Simular
        .\deploy-robocopy.ps1 -Environment TEST

    Reglas:
      - Pre-escaneo: si no hay archivos por copiar, no toca el sitio.
      - app_offline.htm solo cuando el paquete trae DLL (o -ForzarOffline).
      - Orden de copia: Scripts -> Content -> Views -> resto (bin).
      - Web.config y appsettings*.json nunca se sobrescriben.
      - Valida el sello del Login (sello-test / sello-prod).
      - Log en <kit>\logs\deploy_<ambiente>_<fecha>.log
#>
param(
    [ValidateSet("TEST", "PROD")]
    [string]$Environment = "TEST",

    [string]$Origen = "",
    [string]$ApiOrigen = "",

    [string]$DestinoPortal = "",
    [string]$DestinoApi = "",

    [string]$UrlPortal = "",
    [string]$SelloEsperado = "",

    [switch]$Simular,
    [switch]$ForzarOffline,
    [int]$MinOfflineSegundos = 3,
    [switch]$SinApi
)

$ErrorActionPreference = "Stop"

# ---------- Valores por ambiente ----------
if ($Environment -eq "TEST") {
    if (-not $DestinoPortal) { $DestinoPortal = "C:\inetpub\wwwroot\NewScaleTest" }
    if (-not $DestinoApi) { $DestinoApi = "C:\inetpub\wwwroot\NewScaleApiTest" }
    if (-not $UrlPortal) { $UrlPortal = "http://129.80.97.150:9099/" }
    if (-not $SelloEsperado) { $SelloEsperado = "sello-test" }
}
else {
    if (-not $DestinoPortal) { throw "PROD: indica -DestinoPortal (ruta del sitio de produccion)." }
    if (-not $DestinoApi) { $DestinoApi = "" }
    if (-not $UrlPortal) { throw "PROD: indica -UrlPortal." }
    if (-not $SelloEsperado) { $SelloEsperado = "sello-prod" }
}

if (-not $Origen) { $Origen = Join-Path $PSScriptRoot "site" }
if (-not $ApiOrigen -and -not $SinApi) {
    $apiCandidata = Join-Path $PSScriptRoot "api"
    if (Test-Path $apiCandidata) { $ApiOrigen = $apiCandidata }
}
if ($ApiOrigen -and -not (Test-Path $ApiOrigen)) { $ApiOrigen = $null }
if ($SinApi) { $ApiOrigen = $null }

# ---------- Log ----------
$logs = Join-Path $PSScriptRoot "logs"
if (-not (Test-Path $logs)) { New-Item -ItemType Directory -Path $logs -Force | Out-Null }
$logFile = Join-Path $logs ("deploy_" + $Environment.ToLower() + "_" + (Get-Date -Format "yyyyMMdd_HHmmss") + ".log")

function Write-Log {
    param([string]$Mensaje, [string]$Color = "Gray")
    Write-Host $Mensaje -ForegroundColor $Color
    Add-Content -Path $logFile -Value ("[{0}] {1}" -f (Get-Date -Format "HH:mm:ss"), $Mensaje) -Encoding UTF8
}

Write-Log "==== Despliegue $Environment ====" Cyan
Write-Log "Origen portal : $Origen"
if ($ApiOrigen) { Write-Log "Origen API    : $ApiOrigen" }
Write-Log "Destino portal: $DestinoPortal"
if ($DestinoApi) { Write-Log "Destino API   : $DestinoApi" }
Write-Log "Simulacion    : $Simular"

if (-not (Test-Path $Origen)) { Write-Log "ERROR: no existe el origen $Origen" Red; exit 2 }
if (-not (Test-Path $DestinoPortal)) { Write-Log "ERROR: no existe el destino $DestinoPortal" Red; exit 2 }

# ---------- Utilidades ----------
function Get-RobocopyPlan {
    param([string]$Src, [string]$Dst, [string[]]$Excluir)
    if (-not (Test-Path $Src)) { return @() }
    $params = @($Src, $Dst, "/L", "/E", "/NJH", "/NJS", "/NDL", "/NP")
    if ($Excluir) { $params += "/XF"; $params += $Excluir }
    $salida = & robocopy @params 2>$null
    return @($salida | Where-Object { $_ -and $_.Trim() -ne "" })
}

function Invoke-Robocopy {
    param([string]$Src, [string]$Dst, [string[]]$Excluir)
    if (-not (Test-Path $Src)) { return }
    $params = @($Src, $Dst, "/E", "/R:2", "/W:2", "/NFL", "/NDL", "/NP", "/NJH", "/NJS")
    if ($Excluir) { $params += "/XF"; $params += $Excluir }
    & robocopy @params | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "robocopy fallo ($LASTEXITCODE) copiando $Src" }
}

$excluirPortal = @("Web.config", "app_offline.htm")
$excluirApi = @("app_offline.htm", "appsettings.json", "appsettings.Development.json", "appsettings.Test.json", "appsettings.Production.json")

# ---------- Pre-escaneo ----------
$planPortal = Get-RobocopyPlan -Src $Origen -Dst $DestinoPortal -Excluir $excluirPortal
$planApi = @()
if ($ApiOrigen -and $DestinoApi) { $planApi = Get-RobocopyPlan -Src $ApiOrigen -Dst $DestinoApi -Excluir $excluirApi }

Write-Log ("Archivos por copiar: portal={0} api={1}" -f $planPortal.Count, $planApi.Count)

if (($planPortal.Count + $planApi.Count) -eq 0) {
    Write-Log "Sin cambios que publicar. No se toca el sitio." Green
    exit 0
}

if ($Simular) {
    Write-Log "--- SIMULACION: archivos del portal ---" Cyan
    $planPortal | Select-Object -First 60 | ForEach-Object { Write-Log ("  " + $_) }
    if ($planApi.Count -gt 0) {
        Write-Log "--- SIMULACION: archivos de la API ---" Cyan
        $planApi | Select-Object -First 60 | ForEach-Object { Write-Log ("  " + $_) }
    }
    Write-Log "Simulacion terminada. No se copio nada." Green
    exit 0
}

# ---------- Mantenimiento ----------
$traeDll = $false
$binPortal = Join-Path $Origen "bin"
if (Test-Path $binPortal) {
    $traeDll = @(Get-ChildItem $binPortal -Filter *.dll -File -ErrorAction SilentlyContinue).Count -gt 0
}
$offline = $traeDll -or $ForzarOffline -or ($ApiOrigen -and $DestinoApi)
$offlineActivo = $false

if ($offline) {
    Write-Log "Activando mantenimiento (app_offline.htm)..." Yellow
    Copy-Item (Join-Path $PSScriptRoot "app_offline.htm") (Join-Path $DestinoPortal "app_offline.htm") -Force
    if ($ApiOrigen -and $DestinoApi -and (Test-Path $DestinoApi)) {
        Copy-Item (Join-Path $PSScriptRoot "app_offline.htm") (Join-Path $DestinoApi "app_offline.htm") -Force
    }
    $offlineActivo = $true
    Start-Sleep -Seconds ([Math]::Max(1, $MinOfflineSegundos))
}

try {
    # ---------- Copia del portal ----------
    Write-Log "Copiando portal (Scripts -> Content -> Views -> resto)..."
    Invoke-Robocopy -Src (Join-Path $Origen "Scripts") -Dst (Join-Path $DestinoPortal "Scripts") -Excluir $null
    Invoke-Robocopy -Src (Join-Path $Origen "Content") -Dst (Join-Path $DestinoPortal "Content") -Excluir $null
    Invoke-Robocopy -Src (Join-Path $Origen "Views") -Dst (Join-Path $DestinoPortal "Views") -Excluir $null
    Invoke-Robocopy -Src $Origen -Dst $DestinoPortal -Excluir $excluirPortal

    # ---------- Copia de la API ----------
    if ($ApiOrigen -and $DestinoApi) {
        if (-not (Test-Path $DestinoApi)) { throw "No existe el destino de la API: $DestinoApi" }
        Write-Log "Copiando API..."
        Invoke-Robocopy -Src $ApiOrigen -Dst $DestinoApi -Excluir $excluirApi
    }
}
finally {
    if ($offlineActivo) {
        Remove-Item (Join-Path $DestinoPortal "app_offline.htm") -Force -ErrorAction SilentlyContinue
        if ($ApiOrigen -and $DestinoApi) {
            Remove-Item (Join-Path $DestinoApi "app_offline.htm") -Force -ErrorAction SilentlyContinue
        }
        Write-Log "Mantenimiento desactivado." Yellow
    }
}

# ---------- Warm-up y sello ----------
Write-Log "Warm-up: $UrlPortal"
$selloOk = $false
try {
    $resp = Invoke-WebRequest -Uri $UrlPortal -UseBasicParsing -TimeoutSec 90
    Write-Log ("HTTP {0} ({1} bytes)" -f $resp.StatusCode, $resp.RawContentLength)
    if ($resp.Content -match $SelloEsperado) {
        $selloOk = $true
        Write-Log ("Sello correcto: {0}" -f $SelloEsperado) Green
    }
    else {
        Write-Log ("ADVERTENCIA: la pagina no contiene el sello esperado ({0})." -f $SelloEsperado) Yellow
    }
}
catch {
    Write-Log ("ADVERTENCIA: no se pudo validar la URL: " + $_.Exception.Message) Yellow
}

Write-Log "==== Despliegue terminado ====" Cyan
Write-Log ("Log: " + $logFile)

if (-not $selloOk) { exit 3 }
exit 0
