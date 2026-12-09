<#
    build.ps1 - Compila y publica el portal PTM NewScale en una carpeta plana.

    Uso:
        powershell -ExecutionPolicy Bypass -File deploy\build.ps1
        powershell -ExecutionPolicy Bypass -File deploy\build.ps1 -Version 20261209_01

    Salida:
        dist\<version>\site            (sitio publicado, SIN Web.config)
        dist\<version>\deploy-manifest.txt
#>
param(
    [string]$Configuration = "Release",
    [string]$Version = ""
)

$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($Version)) {
    $Version = Get-Date -Format "yyyyMMdd_HHmm"
}

$root = Split-Path -Parent $PSScriptRoot
$dist = Join-Path $root "dist\$Version"
$site = Join-Path $dist "site"

if (Test-Path $dist) { Remove-Item $dist -Recurse -Force }
New-Item -ItemType Directory -Path $site -Force | Out-Null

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
Write-Host "Destino : $site"

# Restaurar paquetes NuGet (packages.config) si faltan
Write-Host "Restaurando paquetes NuGet..."
& $msbuild (Join-Path $root "PTM.sln") /t:Restore /p:RestorePackagesConfig=true /v:minimal /nologo
if ($LASTEXITCODE -ne 0) { throw "El restore de NuGet fallo con codigo $LASTEXITCODE" }

# Compilar en Release (deja los DLL en PTM\bin)
Write-Host "Compilando en $Configuration..."
& $msbuild (Join-Path $root "PTM.sln") /t:Build /p:Configuration=$Configuration /m /v:minimal /nologo
if ($LASTEXITCODE -ne 0) { throw "MSBuild fallo con codigo $LASTEXITCODE" }

# Copiar el sitio a la carpeta plana (sin fuentes ni Web.config)
Write-Host "Copiando sitio a $site ..."
$fuente = Join-Path $root "PTM"
$excluirDirs = @("obj", ".vs", "packages")
$excluirArchivos = @("Web.config", "*.csproj", "*.csproj.user", "*.cs", "*.user", "packages.config")

& robocopy $fuente $site /E /XD $excluirDirs /XF $excluirArchivos /R:1 /W:1 /NFL /NDL /NJH /NJS /NP | Out-Null
if ($LASTEXITCODE -ge 8) { throw "robocopy fallo con codigo $LASTEXITCODE" }

# Web.config nunca viaja en el kit: cada ambiente conserva el suyo
$webConfig = Join-Path $site "Web.config"
if (Test-Path $webConfig) {
    Remove-Item $webConfig -Force
    Write-Host "Web.config excluido del paquete."
}

$commit = "sin-git"
if (Get-Command git -ErrorAction SilentlyContinue) {
    $hash = git -C $root rev-parse --short HEAD 2>$null
    if ($LASTEXITCODE -eq 0 -and $hash) { $commit = $hash.Trim() }
}

@(
    "version=$Version"
    "fecha=$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
    "commit=$commit"
    "configuracion=$Configuration"
) | Set-Content -Path (Join-Path $dist "deploy-manifest.txt") -Encoding UTF8

$archivos = (Get-ChildItem $site -Recurse -File | Measure-Object).Count
Write-Host "Listo. Archivos publicados: $archivos"
Write-Host "Carpeta: $site"
