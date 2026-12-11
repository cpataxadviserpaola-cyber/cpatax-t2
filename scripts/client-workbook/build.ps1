# Rebuilds the client fee estimator workbook from the firm's Quote Calculator workbook and the
# website's question wording, then checks it in Excel. Run from anywhere:
#
#   powershell -ExecutionPolicy Bypass -File scripts\client-workbook\build.ps1
#
# Options (paths are relative to the project folder unless absolute):
#   -Original  the firm's workbook to read prices from (it is only read, never changed)
#   -Output    the client workbook to write (replaced if it exists; close it in Excel first)
#   -Checks    how many random answer sets to test on top of the named ones
#   -KeepWork  keep the temporary folder (spec, scenarios, PDFs) and print where it is
#
# Needs Windows with Microsoft Excel installed, and Node.js. ASCII only (Windows PowerShell 5.1).
param(
  [string]$Original = 'Pricing 2027 - Quote Calculator.xlsx',
  [string]$Output = 'Pricing 2027 - Client Fee Estimator.xlsx',
  [int]$Checks = 300,
  [switch]$KeepWork
)
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot
$project = (Resolve-Path (Join-Path $here '..\..')).Path
function FullPath([string]$p) { if ([IO.Path]::IsPathRooted($p)) { return $p } return (Join-Path $project $p) }
$originalPath = FullPath $Original
$outputPath = FullPath $Output
if (-not (Test-Path -LiteralPath $originalPath)) { throw "Original workbook not found: $originalPath" }
if ($originalPath -eq $outputPath) { throw 'Output must be a different file from the original workbook.' }
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Node.js is needed (node was not found on PATH).' }

function Step([string]$title) { Write-Host ''; Write-Host "== $title" -ForegroundColor Cyan }
function Check([string]$what) { if ($LASTEXITCODE -ne 0) { throw "$what failed (exit code $LASTEXITCODE)." } }

$work = Join-Path ([IO.Path]::GetTempPath()) ('client-workbook-' + [Guid]::NewGuid().ToString('N').Substring(0, 8))
New-Item -ItemType Directory -Path $work | Out-Null
$failed = $false
try {
  $hashBefore = (Get-FileHash -LiteralPath $originalPath -Algorithm SHA256).Hash

  Step "1/5 Reading $([IO.Path]::GetFileName($originalPath))"
  $zip = Join-Path $work 'original.zip'
  $unzipped = Join-Path $work 'original'
  Copy-Item -LiteralPath $originalPath -Destination $zip
  Expand-Archive -LiteralPath $zip -DestinationPath $unzipped
  Write-Host 'Unzipped a copy (the original is not opened).'

  Step '2/5 Describing the client workbook (questions from the website, prices from the original)'
  $spec = Join-Path $work 'spec.json'
  & node (Join-Path $here 'make-spec.mjs') $project $unzipped $spec
  Check 'make-spec.mjs'

  Step "3/5 Building $([IO.Path]::GetFileName($outputPath)) in Excel"
  $built = Join-Path $work 'client.xlsx'
  & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $here 'build-excel.ps1') $spec $built
  Check 'build-excel.ps1'

  Step '4/5 Making test answers with the fee the original workbook gives for each'
  $scenarios = Join-Path $work 'scenarios.json'
  & node (Join-Path $here 'make-scenarios.mjs') $project $unzipped $scenarios $Checks
  Check 'make-scenarios.mjs'

  Step '5/5 Checking the new workbook in Excel'
  $pdf = Join-Path $work 'pdf'
  New-Item -ItemType Directory -Path $pdf | Out-Null
  & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $here 'verify-excel.ps1') $built $scenarios $pdf
  Check 'verify-excel.ps1'

  if ((Get-FileHash -LiteralPath $originalPath -Algorithm SHA256).Hash -ne $hashBefore) { throw 'The original workbook changed during the build.' }

  # Only replace the client workbook once every check has passed.
  Copy-Item -LiteralPath $built -Destination $outputPath -Force
  Write-Host ''
  Write-Host "Done: $outputPath" -ForegroundColor Green
  Write-Host 'The original workbook is unchanged.'
} catch {
  $failed = $true
  Write-Host ''
  Write-Host "BUILD STOPPED: $($_.Exception.Message)" -ForegroundColor Red
  Write-Host 'The client workbook was not replaced.'
} finally {
  if ($KeepWork -or $failed) { Write-Host "Work files kept in $work" } else { Remove-Item -LiteralPath $work -Recurse -Force }
}
if ($failed) { exit 1 }
