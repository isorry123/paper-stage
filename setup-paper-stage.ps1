<#
  Paper Stage one-time setup (Windows, PowerShell 5 or newer).
  Run from the folder where this pack was unzipped:
    powershell -ExecutionPolicy Bypass -File .\setup-paper-stage.ps1 -ProjectDir "C:\Projects\paper-stage"

  What it does (safe to run again; it never deletes anything and never overwrites a file you already have):
    1. Installs Node.js LTS and Git with winget if they're missing.
    2. Copies this pack into -ProjectDir.
    3. Installs the packages, type-checks, and runs the starter tests.
    4. Makes a local Git repository and first commit. Nothing is uploaded.
#>
param(
  [Parameter(Mandatory)][string]$ProjectDir,
  [switch]$AllowOneDrive
)
$ErrorActionPreference = "Stop"
$Pack = $PSScriptRoot
function Step($m) { Write-Host "`n== $m" -ForegroundColor Magenta }
function Have($cmd) { [bool](Get-Command $cmd -ErrorAction SilentlyContinue) }
function Test-Node { if (-not (Have node)) { return $false }; return ([version]((& node -v).TrimStart("v")) -ge [version]"22.22.2") }
function Invoke-Npm { & npm @args; if ($LASTEXITCODE -ne 0) { throw "npm $args failed. The message is above." } }

if ($ProjectDir -match "OneDrive" -and -not $AllowOneDrive) {
  Write-Host "That folder is inside OneDrive. This project has thousands of small package files that OneDrive will try to sync and sometimes lock." -ForegroundColor Yellow
  Write-Host "Pick a folder like C:\Projects\paper-stage, or add -AllowOneDrive to use it anyway."
  exit 1
}

Step "1/4 Tools"
$need = @()
if (-not (Test-Node)) { $need += "OpenJS.NodeJS.LTS" }
if (-not (Have git)) { $need += "Git.Git" }
foreach ($id in $need) { Write-Host "Installing $id"; winget install --id $id -e --accept-source-agreements --accept-package-agreements }
if ($need.Count) { $env:Path = [Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [Environment]::GetEnvironmentVariable("Path", "User") }
if (-not (Test-Node)) { throw "Node.js 22.22.2 or newer is needed. If it was just installed, close PowerShell, open it again and re-run this script." }
if (-not (Have git)) { throw "Git isn't available yet. Close PowerShell, open it again and re-run this script." }
Write-Host "Node $(& node -v), Git OK"

Step "2/4 Copy the pack"
New-Item -ItemType Directory -Force -Path $ProjectDir | Out-Null
$ProjectDir = (Resolve-Path $ProjectDir).Path
$copied = 0; $kept = 0
foreach ($f in Get-ChildItem $Pack -Recurse -File -Force) {
  $rel = $f.FullName.Substring($Pack.Length).TrimStart("\", "/")
  if ($rel -match "^(node_modules|dist|\.git)[\\/]" -or $rel -like "*.zip") { continue }
  $to = Join-Path $ProjectDir $rel
  if (Test-Path $to) { $kept++; continue }
  New-Item -ItemType Directory -Force -Path (Split-Path $to) | Out-Null
  Copy-Item $f.FullName $to; $copied++
}
Write-Host "$copied files copied, $kept already there and left alone"

Push-Location $ProjectDir
try {
  Step "3/4 Packages and starter tests"
  Invoke-Npm install --no-fund --no-audit
  Invoke-Npm run types
  Invoke-Npm test

  Step "4/4 Local Git"
  if (-not (Test-Path ".git")) {
    & git init -q -b main
    & git add -A
    & git commit -q -m "Project setup: Paper Stage build pack"
    if ($LASTEXITCODE -ne 0) { Write-Host "Git needs your name once. Run: git config --global user.name `"You`"; git config --global user.email `"you@example.com`"; then: git commit -m `"Project setup`"" -ForegroundColor Yellow }
  } else { Write-Host "Already a Git repository, left alone." }
} finally { Pop-Location }

Write-Host "`nDone. Next:" -ForegroundColor Green
Write-Host "  1. cd `"$ProjectDir`"; npm run dev      (two characters at a shrine gate = it works)"
Write-Host "  2. Open PROMPTS.md and paste Prompt 0 into a new Claude chat."
