<#
    build-api.ps1 - Publica la Web API (WebApiPtmHana) en una carpeta plana.

    Uso:
        powershell -ExecutionPolicy Bypass -File deploy\build-api.ps1
        powershell -ExecutionPolicy Bypass -File deploy\build-api.ps1 -Version 20261209_01

    Salida:
        dist\<version>\api

    Notas:
    - Se compila con MSBuild de Visual Studio porque el proyecto tiene una
      referencia COM ("dotnet build" falla con MSB4803).
    - Los appsettings*.json NO se incluyen: cada ambiente conserva los suyos.
#>
param(
    [string]$Configuration = "Release",
    [string]$Version = "",
    [string]$ApiPath = "C:\Paradox\PTM\DEVELOPMENT\NEWSCALE\NewScaleWebApi"
)

$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($Version)) {
    $Version = Get-Date -Format "yyyyMMdd_HHmm"
}

$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $root "dist\$Version\api"
$proyecto = Join-Path $ApiPath "WebApiPtmHana\WebApiPtmHana.csproj"

if (-not (Test-Path $proyecto)) {
    throw "No se encontro el proyecto de la API: $proyecto"
}

if (Test-Path $out) { Remove-Item $out -Recurse -Force }
New-Item -ItemType Directory -Path $out -Force | Out-Null

function Get-MSBuild {
    $vswhere = Join-Path ${env:ProgramFiles(x86)} "Microsoft Visual Studio\Installer\vswhere.exe"
    if (-not (Test-Path $vswhere)) {
        throw "No se encontro vswhere.exe. Instala Visual Studio con la carga de MSBuild."
    }
    $msbuild = & $vswhere -latest -requires Microsoft.Component.MSBuild -find "MSBuild\**\Bin\MSBuild.exe" | Select-Object -First 1
    if (-not $msbuild) { throw "No se encontro MSBuild." }
    return $msbuild
}

$msbuild = Get-MSBuild
Write-Host "MSBuild : $msbuild"
Write-Host "API     : $proyecto"
Write-Host "Destino : $out"

# El proyecto apunta a net9.0. Si MSBuild toma un SDK mayor (10.x) falla con
# NETSDK1127 porque no trae el targeting pack de .NET 9. Forzamos el SDK 9
# instalado mas reciente.
$sdk9 = Get-ChildItem "C:\Program Files\dotnet\sdk" -Directory -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -like "9.*" } |
    Sort-Object Name -Descending |
    Select-Object -First 1

$extra = @()
if ($sdk9) {
    $extra += "/p:MSBuildSDKsPath=$($sdk9.FullName)\Sdks"
    Write-Host "SDK     : $($sdk9.Name)"
}
else {
    Write-Host "ADVERTENCIA: no se encontro un SDK 9.x; se usara el predeterminado." -ForegroundColor Yellow
}

& $msbuild $proyecto `
    /restore `
    /t:Publish `
    /p:Configuration=$Configuration `
    /p:PublishDir="$out\" `
    /p:DeleteExistingFiles=True `
    @extra `
    /v:minimal /nologo

if ($LASTEXITCODE -ne 0) { throw "MSBuild fallo con codigo $LASTEXITCODE" }

# Configuracion por ambiente: no viaja en el kit
Get-ChildItem $out -Filter "appsettings*.json" -File -ErrorAction SilentlyContinue | ForEach-Object {
    Remove-Item $_.FullName -Force
    Write-Host ("Excluido: " + $_.Name)
}

$archivos = (Get-ChildItem $out -Recurse -File | Measure-Object).Count
Write-Host "Listo. Archivos publicados: $archivos"
Write-Host "Carpeta: $out"
