<#
    desplegar.ps1 - Lanzador del kit (se ejecuta en el servidor).
    Pide elevacion (UAC) y llama al motor deploy-robocopy.ps1.
#>
param(
    [ValidateSet("TEST", "PROD")]
    [string]$Environment = "TEST",
    [switch]$Simular,
    [switch]$ForzarOffline
)

$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = New-Object Security.Principal.WindowsPrincipal($identity)
$esAdmin = $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

if (-not $esAdmin) {
    $argumentos = "-NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`" -Environment $Environment"
    if ($Simular) { $argumentos += " -Simular" }
    if ($ForzarOffline) { $argumentos += " -ForzarOffline" }
    Write-Host "Solicitando permisos de administrador..." -ForegroundColor Yellow
    Start-Process powershell -Verb RunAs -ArgumentList $argumentos
    exit 0
}

$motor = Join-Path $PSScriptRoot "deploy-robocopy.ps1"
if (-not (Test-Path $motor)) {
    Write-Host "ERROR: no se encontro deploy-robocopy.ps1 junto al kit." -ForegroundColor Red
    exit 2
}

$site = Join-Path $PSScriptRoot "site"
$api = Join-Path $PSScriptRoot "api"

$parametros = @{
    Environment    = $Environment
    Origen         = $site
    Simular        = $Simular
    ForzarOffline  = $ForzarOffline
}
if (Test-Path $api) { $parametros.ApiOrigen = $api }

& $motor @parametros
exit $LASTEXITCODE
