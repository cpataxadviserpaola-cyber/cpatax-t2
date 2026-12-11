# Usage: powershell -File verify-excel.ps1 <workbook.xlsx> <scenarios.json> <pdf dir>   (normally run through build.ps1)
# Opens the client workbook in Excel, checks every formula for errors, checks protection and the
# answer cells, then enters each scenario's answers and compares the fee Excel shows with the
# expected fee. Also exports the two visible sheets to PDF for a visual check.
param([string]$Path, [string]$ScenarioPath, [string]$PdfDir)
$ErrorActionPreference = 'Stop'
function SetP($target, [string]$prop, $value) { [void][System.__ComObject].InvokeMember($prop, [System.Reflection.BindingFlags]::SetProperty, $null, $target, @(,$value)) }
function Plain($v) { if ($v -is [string]) { return [string]$v } return [double]$v }
$scenarios = Get-Content -Raw -Encoding UTF8 $ScenarioPath | ConvertFrom-Json
$xl = New-Object -ComObject Excel.Application
$xl.Visible = $false; $xl.DisplayAlerts = $false
$fails = 0
try {
  $wb = $xl.Workbooks.Open($Path)
  # ---- 1. Formula errors and structure
  $errors = @(); $formulaCount = 0
  foreach ($ws in $wb.Worksheets) {
    foreach ($cell in $ws.UsedRange.Cells) {
      if ($cell.HasFormula) {
        $formulaCount++
        if ($cell.Text -like '#*') { $errors += "$($ws.Name)!$($cell.Address($false, $false)) $($cell.Text) $($cell.Formula)" }
      }
    }
  }
  "1. Formulas: $formulaCount, errors: $($errors.Count)"
  $errors | Select-Object -First 10 | ForEach-Object { "   $_" }
  if ($errors.Count) { $fails++ }
  $sheets = @($wb.Worksheets | ForEach-Object { "$($_.Name) (visible=$($_.Visible), protected=$($_.ProtectContents))" })
  "   Sheets: $($sheets -join '; ')"
  "   Workbook structure protected: $($wb.ProtectStructure)"
  $est = $wb.Worksheets.Item('Fee Estimator')
  $unlocked = 0
  foreach ($cell in $est.UsedRange.Cells) { if (-not $cell.Locked) { $unlocked++ } }
  $names = @{}
  foreach ($nm in $wb.Names) { $names[$nm.Name] = $nm }
  $answerNames = @($scenarios[0].values.PSObject.Properties | ForEach-Object { $_.Name })
  $missingNames = @($answerNames | Where-Object { -not $names.ContainsKey($_) })
  "   Unlocked (answer) cells on Fee Estimator: $unlocked; answers in scenarios: $($answerNames.Count); missing names: $($missingNames.Count)"
  if ($missingNames.Count -or $unlocked -ne $answerNames.Count) { $fails++ }
  $tries = 0; try { $est.Range('B6').Value2 = 'x' } catch { $tries = 1 }
  "   Typing over a question is blocked: $([bool]$tries)"
  if (-not $tries) { $fails++ }

  # ---- 2. Scenarios
  $cells = @{}
  foreach ($a in $answerNames) { $cells[$a] = $names[$a].RefersToRange }
  $total = $names['q_total'].RefersToRange
  $any = $names['hasAnything'].RefersToRange
  $shown = $names['shown_fee'].RefersToRange
  $xl.Calculation = -4135
  $ok = 0; $results = @()
  foreach ($s in $scenarios) {
    foreach ($p in $s.values.PSObject.Properties) { SetP $cells[$p.Name] 'Value2' (Plain $p.Value) }
    $xl.Calculate()
    $fee = [double]$total.Value2
    $hasAny = [bool]$any.Value2
    $text = $shown.Text
    $good = ([Math]::Abs($fee - [double]$s.fee) -lt 0.005) -and ($hasAny -eq [bool]$s.any)
    if ($hasAny) { $good = $good -and ($text -eq ('$' + ([double]$s.fee).ToString('#,##0'))) } else { $good = $good -and -not ($text -like '$*') }
    if ($good) { $ok++ } else { $fails++ }
    if (-not $good -or $s.name -notlike 'Random*') { $results += ("   {0} {1}: Excel shows {2} (total {3}), expected {4}" -f $(if ($good) { 'OK  ' } else { 'FAIL' }), $s.name, $text, $fee, $s.fee) }
  }
  "`n2. Answers entered in Excel vs the original workbook's formulas: $ok of $($scenarios.Count) match"
  $results | ForEach-Object { $_ }
  $xl.Calculation = -4105

  # ---- 3. PDF of the visible sheets with the sample client's answers
  foreach ($p in $scenarios[1].values.PSObject.Properties) { SetP $cells[$p.Name] 'Value2' (Plain $p.Value) }
  $xl.Calculate()
  foreach ($name in 'Start Here', 'Fee Estimator') {
    $file = Join-Path $PdfDir (($name -replace ' ', '-') + '.pdf')
    $wb.Worksheets.Item($name).ExportAsFixedFormat(0, $file)
  }
  "`n3. PDFs written to $PdfDir"
  $wb.Close($false)
} catch {
  "FAILED: $($_.Exception.Message)"; $_.ScriptStackTrace; $fails++
} finally {
  $xl.Quit(); [void][Runtime.InteropServices.Marshal]::ReleaseComObject($xl); [GC]::Collect()
}
if ($fails) { "`n$fails FAILED"; exit 1 } else { "`nALL EXCEL CHECKS PASSED" }
