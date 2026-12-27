<#
.SYNOPSIS
    Validates and uploads Indra Gunawan Ardiansyah's Three.js portfolio directly from Windows
    to vps.irwansyah-saja.id over SSH/SCP, then runs install-vps.sh on the VPS.

.EXAMPLE
    .\deploy\vps\deploy-from-local.ps1 -SshUser root
    .\deploy\vps\deploy-from-local.ps1 -SshUser ubuntu -SshPort 22 -SkipSsl
#>

[CmdletBinding()]
param(
    [string]$HostName = "vps.irwansyah-saja.id",
    [string]$SshUser = "root",
    [int]$SshPort = 22,
    [string]$IdentityFile = "",
    [switch]$SkipSsl,
    [switch]$SkipUfw
)

$ErrorActionPreference = "Stop"

$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$Validator = Join-Path $RepoRoot "scripts\validate_site.py"
$ArchivePath = Join-Path $env:TEMP "irwansyah-portfolio-bundle.tar.gz"
$RemoteTmp = "/tmp/irwansyah-portfolio-bundle"

Write-Host "==> [1/4] Running local portfolio validator..." -ForegroundColor Cyan
python $Validator
if ($LASTEXITCODE -ne 0) {
    throw "Local validation failed. Fix reported errors before deploying."
}

Write-Host "==> [2/4] Packaging site/, scripts/validate_site.py, and deploy/vps/..." -ForegroundColor Cyan
if (Test-Path $ArchivePath) { Remove-Item -Force $ArchivePath }

Push-Location $RepoRoot
try {
    tar -czf $ArchivePath site scripts/validate_site.py deploy/vps
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to create tar.gz bundle (requires Windows built-in tar.exe)."
    }
} finally {
    Pop-Location
}

$sshArgs = @("-p", "$SshPort")
$scpArgs = @("-P", "$SshPort")
if ($IdentityFile) {
    $sshArgs += @("-i", $IdentityFile)
    $scpArgs += @("-i", $IdentityFile)
}

$target = "${SshUser}@${HostName}"

Write-Host "==> [3/4] Uploading bundle to ${target}..." -ForegroundColor Cyan
& scp @scpArgs $ArchivePath "${target}:/tmp/irwansyah-portfolio-bundle.tar.gz"
if ($LASTEXITCODE -ne 0) {
    throw "SCP upload failed. Check SSH credentials, port, and DNS for ${HostName}."
}

$installFlags = "--local-source ${RemoteTmp}"
if ($SkipSsl) { $installFlags += " --no-ssl" }
if ($SkipUfw) { $installFlags += " --no-ufw" }

$sudoPrefix = if ($SshUser -eq "root") { "" } else { "sudo " }
$remoteCmd = "set -e; rm -rf ${RemoteTmp}; mkdir -p ${RemoteTmp}; tar -xzf /tmp/irwansyah-portfolio-bundle.tar.gz -C ${RemoteTmp}; ${sudoPrefix}DOMAIN=${HostName} bash ${RemoteTmp}/deploy/vps/install-vps.sh ${installFlags}; rm -rf ${RemoteTmp} /tmp/irwansyah-portfolio-bundle.tar.gz"

Write-Host "==> [4/4] Running VPS installer on ${HostName}..." -ForegroundColor Cyan
& ssh @sshArgs -t $target $remoteCmd
if ($LASTEXITCODE -ne 0) {
    throw "Remote installation exited with code ${LASTEXITCODE}."
}

Remove-Item -Force $ArchivePath -ErrorAction SilentlyContinue
Write-Host "`nDONE: Portfolio deployed to https://${HostName}/" -ForegroundColor Green
