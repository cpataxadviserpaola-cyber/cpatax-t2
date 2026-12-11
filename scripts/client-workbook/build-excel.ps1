# Usage: powershell -File build-excel.ps1 <spec.json> <output.xlsx>   (normally run through build.ps1)
# Builds the client fee estimator workbook in Excel from spec.json (made by make-spec.mjs).
# ASCII only: every client-facing word comes from the spec.
param([string]$SpecPath, [string]$OutPath)
$ErrorActionPreference = 'Stop'
$spec = Get-Content -Raw -Encoding UTF8 $SpecPath | ConvertFrom-Json
$missing = [Type]::Missing

function Col([string]$hex) { [int]("0x" + $hex.Substring(0, 2)) + 256 * [int]("0x" + $hex.Substring(2, 2)) + 65536 * [int]("0x" + $hex.Substring(4, 2)) }
$C = @{
  wine900 = Col '2a0f18'; wine800 = Col '3b1722'; wine700 = Col '5e2536'; wine100 = Col 'f4edeb'; crimson = Col '971a32'
  gold500 = Col 'dfbe86'; goldIn = Col 'fbf0dc'; ink = Col '241519'; muted = Col '76686d'; line = Col 'ebe3dc'; bg = Col 'fbf8f3'
  white = Col 'ffffff'; blue = Col '0000ff'; greyFill = Col 'efeded'; greyText = Col 'a39a9c'; onDark = Col 'f1e6e8'; onDarkMuted = Col 'cdbfc3'
}
function SetP($target, [string]$prop, $value) { [void][System.__ComObject].InvokeMember($prop, [System.Reflection.BindingFlags]::SetProperty, $null, $target, @(,$value)) }
function Plain($v) { if ($v -is [string]) { return [string]$v } if ($null -eq $v) { return '' } return [double]$v }
$xlCenter = -4108; $xlLeft = -4131; $xlRight = -4152; $xlTop = -4160; $xlBottom = -4107

$xl = New-Object -ComObject Excel.Application
$xl.Visible = $false
$xl.DisplayAlerts = $false
$xl.ScreenUpdating = $false
try {
  $wb = $xl.Workbooks.Add()
  while ($wb.Worksheets.Count -lt 3) { [void]$wb.Worksheets.Add($missing, $wb.Worksheets.Item($wb.Worksheets.Count)) }
  $start = $wb.Worksheets.Item(1); $start.Name = 'Start Here'
  $est = $wb.Worksheets.Item(2); $est.Name = 'Fee Estimator'
  $calc = $wb.Worksheets.Item(3); $calc.Name = 'Calculation'
  $xl.Calculation = -4135
  $normal = $wb.Styles.Item('Normal'); $normal.Font.Name = 'Arial'; $normal.Font.Size = 10
  $names = @{}
  function Set-Name([string]$name, $range) {
    $addr = $range.Address($true, $true)
    [void]$wb.Names.Add($name, "='" + $range.Worksheet.Name + "'!" + $addr)
    $script:names[$name] = $range
  }
  function Merge-Row($sheet, [string]$cols, [int]$row) { $m = $sheet.Range(($cols -replace ":", "$($row):") + "$row"); [void]$m.Merge(); return ,$m }

  # ================= Calculation sheet: static blocks and names =================
  $calc.Range('A1').Value2 = 'Calculation'
  $calc.Range('A1').Font.Size = 14; $calc.Range('A1').Font.Bold = $true
  $note = $calc.Range('A2:K2'); $note.Merge(); $note.Cells.Item(1, 1).Value2 = $spec.texts.calcNote; $note.WrapText = $true; $note.VerticalAlignment = $xlTop
  SetP ($calc.Rows.Item(2)) 'RowHeight' ([double](40))
  $heads = @('Key', 'Quote Builder row', 'Form', 'Description', 'Part', 'Counts toward business minimum', '$ / Form', '$ / Item', '# Forms', '# Items', 'Line total')
  for ($i = 0; $i -lt $heads.Count; $i++) { $calc.Cells.Item(4, $i + 1).Value2 = $heads[$i] }
  $n = $spec.lines.Count
  $first = 5; $last = $first + $n - 1
  $vals = New-Object 'object[,]' $n, 8
  for ($i = 0; $i -lt $n; $i++) {
    $l = $spec.lines[$i]
    $vals[$i, 0] = [string]$l.key; $vals[$i, 1] = [double]$l.row; $vals[$i, 2] = [string]$l.form; $vals[$i, 3] = [string]$l.label; $vals[$i, 4] = [string]$l.part
    $vals[$i, 5] = [string]$(if ($l.bizMin) { "Yes" } else { "No" }); $vals[$i, 6] = [double]$l.perForm; $vals[$i, 7] = [double]$l.perItem
  }
  for ($i = 0; $i -lt $n; $i++) { for ($j = 0; $j -lt 8; $j++) { SetP ($calc.Cells.Item($first + $i, $j + 1)) 'Value2' ($vals[$i, $j]) } }
  $calc.Range("G$($first):H$($last)").NumberFormat = '$#,##0.00'
  $calc.Range("K$($first):K$($last)").NumberFormat = '$#,##0.00'
  $calc.Range("I$($first):J$($last)").NumberFormat = '0'

  # Summary (Quote Builder I5-I16)
  $calc.Range('M4').Value2 = 'Quote summary - same formulas as Quote Builder I5-I16'
  $summary = @(
    @('Schedules & forms (A)', 'I5'), @('Complexity adjustment', 'I6'), @('International component (B)', 'I7'), @('Rush fee', 'I8'),
    @('Discount', 'I9'), @('Minimum fee adjustment', 'I10'), @('Return preparation fee', 'I11'), @('Bookkeeping (hourly)', 'I12'),
    @('Planning services (C)', 'I13'), @('New client setup', 'I14'), @('Rounding', 'I15'), @('TOTAL QUOTE', 'I16'), @('Anything chosen?', '')
  )
  for ($i = 0; $i -lt $summary.Count; $i++) {
    $calc.Cells.Item(5 + $i, 13).Value2 = $summary[$i][0]
    $calc.Cells.Item(5 + $i, 15).Value2 = $summary[$i][1]
  }
  $calc.Range('N5:N16').NumberFormat = '$#,##0.00'
  Set-Name 'q_total' $calc.Range('N16')
  Set-Name 'hasAnything' $calc.Range('N17')

  # Gates
  $gRow = 20
  $calc.Cells.Item($gRow, 13).Value2 = 'Answers in use'
  $gateRows = @{}
  for ($i = 0; $i -lt $spec.gates.Count; $i++) {
    $r = $gRow + 1 + $i
    $calc.Cells.Item($r, 13).Value2 = $spec.gates[$i][1]
    $calc.Cells.Item($r, 15).Value2 = $spec.gates[$i][0]
    Set-Name $spec.gates[$i][0] $calc.Cells.Item($r, 14)
  }
  # Rates
  $rRow = $gRow + $spec.gates.Count + 3
  $calc.Cells.Item($rRow, 13).Value2 = 'Rates (from the original workbook)'
  $calc.Cells.Item($rRow, 15).Value2 = 'Source cell'
  for ($i = 0; $i -lt $spec.rates.Count; $i++) {
    $rate = $spec.rates[$i]; $r = $rRow + 1 + $i
    $calc.Cells.Item($r, 13).Value2 = $rate[1]
    SetP $calc.Cells.Item($r, 14) 'Value2' ([double]$rate[2])
    $calc.Cells.Item($r, 14).NumberFormat = $(switch ($rate[3]) { '$' { '$#,##0' } '%' { '0%' } default { '0.0' } })
    $calc.Cells.Item($r, 15).Value2 = $rate[4]
    Set-Name $rate[0] $calc.Cells.Item($r, 14)
  }
  # Complexity levels and bookkeeping levels
  $lRow = $rRow + $spec.rates.Count + 3
  $calc.Cells.Item($lRow, 13).Value2 = 'Client wording'; $calc.Cells.Item($lRow, 14).Value2 = 'Level'
  $calc.Cells.Item($lRow, 15).Value2 = 'Workbook name'; $calc.Cells.Item($lRow, 16).Value2 = 'Multiplier (Settings D30:D33)'
  for ($i = 0; $i -lt $spec.levels.Count; $i++) {
    $lv = $spec.levels[$i]; $r = $lRow + 1 + $i
    $calc.Cells.Item($r, 13).Value2 = $lv.label; $calc.Cells.Item($r, 14).Value2 = $lv.code
    $calc.Cells.Item($r, 15).Value2 = $lv.name; SetP $calc.Cells.Item($r, 16) 'Value2' ([double]$lv.value)
  }
  $lEnd = $lRow + $spec.levels.Count
  Set-Name 'lvl_label' $calc.Range("M$($lRow + 1):M$lEnd")
  Set-Name 'lvl_code' $calc.Range("N$($lRow + 1):N$lEnd")
  Set-Name 'lvl_mult' $calc.Range("P$($lRow + 1):P$lEnd")
  $bRow = $lEnd + 2
  $calc.Cells.Item($bRow, 13).Value2 = 'Client wording'; $calc.Cells.Item($bRow, 14).Value2 = 'Level'
  $calc.Cells.Item($bRow, 15).Value2 = 'Workbook name'; $calc.Cells.Item($bRow, 16).Value2 = 'Hours per business (Settings D38:D41)'
  for ($i = 0; $i -lt $spec.books.Count; $i++) {
    $bk = $spec.books[$i]; $r = $bRow + 1 + $i
    $calc.Cells.Item($r, 13).Value2 = $bk.label; $calc.Cells.Item($r, 14).Value2 = $bk.code
    $calc.Cells.Item($r, 15).Value2 = $bk.name; SetP $calc.Cells.Item($r, 16) 'Value2' ([double]$bk.value)
  }
  $bEnd = $bRow + $spec.books.Count
  Set-Name 'bk_label' $calc.Range("M$($bRow + 1):M$bEnd")
  Set-Name 'bk_code' $calc.Range("N$($bRow + 1):N$bEnd")
  Set-Name 'bk_hours' $calc.Range("P$($bRow + 1):P$bEnd")

  # Drop-down lists (columns R onward)
  $col = 18
  foreach ($p in $spec.lists.PSObject.Properties) {
    $calc.Cells.Item(4, $col).Value2 = $p.Name
    $items = @($p.Value)
    for ($i = 0; $i -lt $items.Count; $i++) { $calc.Cells.Item(5 + $i, $col).Value2 = $items[$i] }
    Set-Name $p.Name $calc.Range($calc.Cells.Item(5, $col), $calc.Cells.Item(4 + $items.Count, $col))
    $col++
  }
  # Answer counts (after the lists)
  $nCol = $col + 1
  $calc.Cells.Item(4, $nCol).Value2 = 'Count name'; $calc.Cells.Item(4, $nCol + 1).Value2 = 'Answer'; $calc.Cells.Item(4, $nCol + 2).Value2 = 'Count used by the lines'
  for ($i = 0; $i -lt $spec.counts.Count; $i++) {
    $cn = $spec.counts[$i]; $r = 5 + $i
    $calc.Cells.Item($r, $nCol).Value2 = $cn[0]
    $calc.Cells.Item($r, $nCol + 1).Value2 = $cn[1]
    Set-Name $cn[0] $calc.Cells.Item($r, $nCol + 2)
  }

  # ================= Fee Estimator =================
  SetP ($est.Columns.Item(1)) 'ColumnWidth' ([double](2.5))
  SetP ($est.Columns.Item(2)) 'ColumnWidth' ([double](58))
  SetP ($est.Columns.Item(3)) 'ColumnWidth' ([double](26))
  SetP ($est.Columns.Item(4)) 'ColumnWidth' ([double](64))
  SetP ($est.Columns.Item(5)) 'ColumnWidth' ([double](2.5))
  $est.Cells.Font.Color = $C.ink
  SetP ($est.Rows.Item(1)) 'RowHeight' ([double](8))
  $t = $est.Range('B2'); $t.Value2 = $spec.texts.title; $t.Font.Size = 18; $t.Font.Bold = $true; $t.Font.Color = $C.wine900; $t.VerticalAlignment = $xlCenter
  $est.Range('C2').Value2 = $spec.texts.firm; $est.Range('C2').Font.Color = $C.crimson; $est.Range('C2').Font.Bold = $true; $est.Range('C2').VerticalAlignment = $xlCenter
  SetP ($est.Rows.Item(2)) 'RowHeight' ([double](32))
  $m = Merge-Row $est 'B:D' 3; $m.Cells.Item(1, 1).Value2 = $spec.texts.instructions; $m.WrapText = $true; $m.VerticalAlignment = $xlTop
  SetP ($est.Rows.Item(3)) 'RowHeight' ([double](30))
  $h = $est.Range('B4:D4')
  for ($i = 0; $i -lt 3; $i++) { $est.Cells.Item(4, 2 + $i).Value2 = $spec.texts.header[$i] }
  $h.Interior.Color = $C.wine900; $h.Font.Color = $C.white; $h.Font.Bold = $true; $h.VerticalAlignment = $xlCenter
  $est.Range('C4').HorizontalAlignment = $xlCenter
  SetP ($est.Rows.Item(4)) 'RowHeight' ([double](22))
  SetP ($est.Rows.Item(5)) 'RowHeight' ([double](6))

  $row = 6
  $firstSection = $true
  $greys = New-Object System.Collections.ArrayList
  $answerCells = New-Object System.Collections.ArrayList
  $feeRow = 0
  foreach ($item in $spec.rows) {
    switch ($item.type) {
      'section' {
        if (-not $firstSection) { SetP ($est.Rows.Item($row)) 'RowHeight' ([double](12)); $row++ }
        $firstSection = $false
        $m = Merge-Row $est 'B:D' $row; $m.Cells.Item(1, 1).Value2 = $item.title
        $m.Interior.Color = $C.wine800; $m.Font.Color = $C.white; $m.Font.Bold = $true; $m.Font.Size = 12
        $m.IndentLevel = 1; $m.VerticalAlignment = $xlCenter
        SetP ($est.Rows.Item($row)) 'RowHeight' ([double](24))
        $row++
      }
      'intro' {
        $m = Merge-Row $est 'B:D' $row; $m.Cells.Item(1, 1).Value2 = $item.text
        $m.Font.Italic = $true; $m.Font.Color = $C.muted; $m.Interior.Color = $C.wine100
        $m.WrapText = $true; $m.VerticalAlignment = $xlCenter; $m.IndentLevel = 1
        $lines = [Math]::Max(1, [Math]::Ceiling($item.text.Length / 135))
        SetP ($est.Rows.Item($row)) 'RowHeight' ([double](13 * $lines + 9))
        $row++
      }
      'lead' {
        $leadCell = $est.Range("B$row"); $leadCell.Value2 = $item.text; $leadCell.Font.Bold = $true; $leadCell.Font.Color = $C.wine700; $leadCell.VerticalAlignment = $xlBottom
        SetP ($est.Rows.Item($row)) 'RowHeight' ([double](20))
        $row++
      }
      'subhead' {
        $m = Merge-Row $est 'B:D' $row; $m.Cells.Item(1, 1).Value2 = $item.title
        $m.Font.Bold = $true; $m.Font.Size = 11; $m.Font.Color = $C.wine700; $m.Interior.Color = $C.bg; $m.VerticalAlignment = $xlCenter
        $b = $m.Borders.Item(9); $b.LineStyle = 1; $b.Weight = -4138; $b.Color = $C.gold500
        SetP ($est.Rows.Item($row)) 'RowHeight' ([double](24))
        $row++
      }
      'question' {
        $q = $est.Range("B$row"); $q.Value2 = $item.label; $q.WrapText = $true; $q.VerticalAlignment = $xlCenter; $q.IndentLevel = 1
        $a = $est.Range("C$row")
        SetP $a 'Value2' (Plain $item.default)
        $a.Locked = $false
        $a.Interior.Color = $C.goldIn; $a.Font.Color = $C.blue; $a.Font.Bold = $true
        $a.HorizontalAlignment = $xlCenter; $a.VerticalAlignment = $xlCenter
        if ($item.kind -eq 'number') { $a.NumberFormat = '0' }
        foreach ($edge in 7, 8, 9, 10) { $b = $a.Borders.Item($edge); $b.LineStyle = 1; $b.Weight = 2; $b.Color = $C.gold500 }
        $d = $est.Range("D$row"); $d.Value2 = $item.hint; $d.WrapText = $true; $d.Font.Size = 9; $d.Font.Color = $C.muted; $d.VerticalAlignment = $xlCenter
        $sep = $est.Range("B$($row):D$row").Borders.Item(9); $sep.LineStyle = 1; $sep.Weight = 1; $sep.Color = $C.line
        Set-Name $item.name $a
        [void]$answerCells.Add(@{ row = $row; item = $item })
        if ($item.grey) { [void]$greys.Add(@{ row = $row; flag = $item.grey }) }
        $row++
      }
      'result' { $feeRow = $row; $row += 12 }
    }
  }
  # Row heights for questions: fit the wrapped text, at least 22pt
  foreach ($ac in $answerCells) {
    $rr = $est.Rows.Item($ac.row); [void]$rr.AutoFit()
    if ($rr.RowHeight -lt 22) { SetP ($rr) 'RowHeight' ([double](22)) } else { SetP ($rr) 'RowHeight' ([double]($rr.RowHeight + 6)) }
  }

  # ================= Calculation formulas =================
  for ($i = 0; $i -lt $spec.gates.Count; $i++) { $names[$spec.gates[$i][0]].Formula = $spec.gates[$i][2] }
  for ($i = 0; $i -lt $spec.counts.Count; $i++) { $names[$spec.counts[$i][0]].Formula = $spec.counts[$i][2] }
  $forms = New-Object 'object[,]' $n, 3
  for ($i = 0; $i -lt $n; $i++) {
    $r = $first + $i
    $forms[$i, 0] = [string]$spec.lines[$i].formsFormula; $forms[$i, 1] = [string]$spec.lines[$i].itemsFormula; $forms[$i, 2] = [string]"=I$r*G$r+J$r*H$r"
  }
  for ($i = 0; $i -lt $n; $i++) { for ($j = 0; $j -lt 3; $j++) { SetP ($calc.Cells.Item($first + $i, $j + 9)) 'Formula' ($forms[$i, $j]) } }
  $K = "`$K`$$($first):`$K`$$last"; $E = "`$E`$$($first):`$E`$$last"; $F = "`$F`$$($first):`$F`$$last"
  $calc.Range('N5').Formula = "=SUMIFS($K,$E,""A"")"
  $calc.Range('N6').Formula = '=ROUND(N5*(levelMult-1),2)+r_cxHours*r_cxHour'
  $calc.Range('N7').Formula = "=SUMIFS($K,$E,""B"")"
  $calc.Range('N8').Formula = '=IF(rushOn,ROUND((N5+N6+N7)*r_rush,2),0)'
  $calc.Range('N9').Formula = '=-ROUND((N5+N6+N7)*r_discount,2)'
  $calc.Range('N10').Formula = "=IF(N5>0,MAX(0,IF(SUMIFS($K,$F,""Yes"")>0,r_minBiz,r_minInd)-SUM(N5:N9)),0)"
  $calc.Range('N11').Formula = '=SUM(N5:N10)'
  $calc.Range('N12').Formula = '=ROUND((bkHours*bkBusinesses+r_extraHours)*r_bkRate,2)'
  $calc.Range('N13').Formula = "=SUMIFS($K,$E,""C"")"
  $calc.Range('N14').Formula = '=IF(isNew,r_newClient,0)'
  $calc.Range('N15').Formula = '=IF(SUM(N11:N14)>0,CEILING(SUM(N11:N14),r_roundTo)-SUM(N11:N14),0)'
  $calc.Range('N16').Formula = '=SUM(N11:N15)'
  $calc.Range('N17').Formula = "=SUM(`$I`$$($first):`$J`$$last)>0"
  SetP ($calc.Columns.Item(1)) 'ColumnWidth' ([double](24)); SetP ($calc.Columns.Item(3)) 'ColumnWidth' ([double](22)); SetP ($calc.Columns.Item(4)) 'ColumnWidth' ([double](44))
  SetP ($calc.Columns.Item(13)) 'ColumnWidth' ([double](52)); SetP ($calc.Columns.Item(14)) 'ColumnWidth' ([double](14)); SetP ($calc.Columns.Item(15)) 'ColumnWidth' ([double](22))
  foreach ($r in 4, $gRow, $rRow, $lRow, $bRow) { $calc.Rows.Item($r).Font.Bold = $true }
  $calc.Range('M16:N16').Font.Bold = $true

  # ================= Fee Estimator: drop-downs, number checks, grey-out, result =================
  foreach ($ac in $answerCells) {
    $item = $ac.item
    $v = $est.Range("C$($ac.row)").Validation
    $v.Delete()
    if ($item.kind -eq 'list') {
      $v.Add(3, 1, 1, "=$($item.list)")
      $v.ErrorTitle = 'Please choose from the list'
      $v.ErrorMessage = 'Click the arrow in the cell and pick an answer.'
    } else {
      $v.Add(1, 1, 1, "$($item.min)", "$($item.max)")
      $v.ErrorTitle = 'Please type a whole number'
      $v.ErrorMessage = "Type a whole number from $($item.min) to $($item.max)."
    }
    $v.IgnoreBlank = $true
    $v.ShowError = $true
  }
  foreach ($g in $greys) {
    $rng = $est.Range("B$($g.row):D$($g.row)")
    $fc = $rng.FormatConditions.Add(2, $missing, "=$($g.flag)")
    $fc.Font.Color = $C.greyText
    $fc.Interior.Color = $C.greyFill
  }

  $r0 = $feeRow
  $box = $est.Range("B$($r0):D$($r0 + 3)"); $box.Interior.Color = $C.wine900
  $m = Merge-Row $est 'B:D' $r0; $m.Cells.Item(1, 1).Value2 = $spec.texts.feeLabel; $m.Font.Bold = $true; $m.Font.Color = $C.gold500; $m.HorizontalAlignment = $xlCenter; $m.VerticalAlignment = $xlBottom
  SetP ($est.Rows.Item($r0)) 'RowHeight' ([double](28))
  $m = Merge-Row $est 'B:D' ($r0 + 1); $m.Cells.Item(1, 1).Formula = $spec.texts.feeFormula; $m.NumberFormat = '$#,##0'
  $m.Font.Size = 28; $m.Font.Bold = $true; $m.Font.Color = $C.white; $m.HorizontalAlignment = $xlCenter; $m.VerticalAlignment = $xlCenter
  SetP ($est.Rows.Item($r0 + 1)) 'RowHeight' ([double](46))
  Set-Name 'shown_fee' $est.Range("B$($r0 + 1)")
  $m = Merge-Row $est 'B:D' ($r0 + 2); $m.Cells.Item(1, 1).Formula = $spec.texts.feeTextFormula; $m.Font.Color = $C.onDark; $m.WrapText = $true; $m.HorizontalAlignment = $xlCenter; $m.VerticalAlignment = $xlCenter
  SetP ($est.Rows.Item($r0 + 2)) 'RowHeight' ([double](24))
  $m = Merge-Row $est 'B:D' ($r0 + 3); $m.Cells.Item(1, 1).Formula = $spec.texts.fineFormula; $m.Font.Size = 9; $m.Font.Color = $C.onDarkMuted; $m.WrapText = $true; $m.HorizontalAlignment = $xlCenter; $m.VerticalAlignment = $xlTop
  SetP ($est.Rows.Item($r0 + 3)) 'RowHeight' ([double](30))
  SetP ($est.Rows.Item($r0 + 4)) 'RowHeight' ([double](12))
  $r = $r0 + 5
  foreach ($nx in $spec.texts.next) {
    $est.Range("B$r").Value2 = $nx[0]; $est.Range("B$r").Font.Bold = $true; $est.Range("B$r").IndentLevel = 1
    $cell = $est.Range("C$r")
    if ($nx[1] -like 'tel:*') { $cell.Value2 = $nx[2] } else { [void]$est.Hyperlinks.Add($cell, $nx[1], $missing, $nx[1], $nx[2]) }
    $cell.Font.Color = $C.crimson
    SetP ($est.Rows.Item($r)) 'RowHeight' ([double](20))
    $r++
  }
  SetP ($est.Rows.Item($r)) 'RowHeight' ([double](8)); $r++
  $m = Merge-Row $est 'B:D' $r; $m.Cells.Item(1, 1).Value2 = $spec.texts.address; $m.Font.Size = 9; $m.Font.Color = $C.muted; $m.IndentLevel = 1
  $lastRow = $r
  [void]$est.Hyperlinks.Add($est.Range('D2'), '', "'Fee Estimator'!B$r0", '', $spec.texts.goToFee)
  $est.Range('D2').HorizontalAlignment = $xlRight; $est.Range('D2').VerticalAlignment = $xlCenter; $est.Range('D2').Font.Color = $C.crimson; $est.Range('D2').Font.Bold = $true

  # ================= Start Here =================
  SetP ($start.Columns.Item(1)) 'ColumnWidth' ([double](2.5))
  SetP ($start.Columns.Item(2)) 'ColumnWidth' ([double](5))
  SetP ($start.Columns.Item(3)) 'ColumnWidth' ([double](40))
  SetP ($start.Columns.Item(4)) 'ColumnWidth' ([double](14))
  SetP ($start.Columns.Item(5)) 'ColumnWidth' ([double](58))
  $start.Cells.Font.Color = $C.ink
  SetP ($start.Rows.Item(1)) 'RowHeight' ([double](10))
  $r = 2
  foreach ($s in $spec.texts.start) {
    switch ($s[0]) {
      'title' { $m = Merge-Row $start 'B:E' $r; $m.Cells.Item(1, 1).Value2 = $s[1]; $m.Font.Size = 20; $m.Font.Bold = $true; $m.Font.Color = $C.wine900; SetP ($start.Rows.Item($r)) 'RowHeight' ([double](32)) }
      'firm' { $m = Merge-Row $start 'B:E' $r; $m.Cells.Item(1, 1).Value2 = $s[1]; $m.Font.Bold = $true; $m.Font.Color = $C.crimson; SetP ($start.Rows.Item($r)) 'RowHeight' ([double](18)) }
      'gap' { SetP ($start.Rows.Item($r)) 'RowHeight' ([double](12)) }
      'heading' {
        $m = Merge-Row $start 'B:E' $r; $m.Cells.Item(1, 1).Value2 = $s[1]; $m.Font.Bold = $true; $m.Font.Size = 12; $m.Font.Color = $C.wine800; $m.VerticalAlignment = $xlBottom
        $b = $m.Borders.Item(9); $b.LineStyle = 1; $b.Weight = -4138; $b.Color = $C.gold500
        SetP ($start.Rows.Item($r)) 'RowHeight' ([double](24))
      }
      'text' { $m = Merge-Row $start 'B:E' $r; $m.Cells.Item(1, 1).Value2 = $s[1]; $m.WrapText = $true; $m.VerticalAlignment = $xlCenter; SetP ($start.Rows.Item($r)) 'RowHeight' ([double](13 * [Math]::Max(1, [Math]::Ceiling($s[1].Length / 130)) + 8)) }
      'step' {
        $nb = $start.Range("B$r"); $nb.Value2 = $s[1]; $nb.Font.Bold = $true; $nb.Font.Color = $C.white; $nb.Interior.Color = $C.wine900; $nb.HorizontalAlignment = $xlCenter; $nb.VerticalAlignment = $xlCenter
        $m = Merge-Row $start 'C:E' $r; $m.Cells.Item(1, 1).Value2 = $s[2]; $m.WrapText = $true; $m.VerticalAlignment = $xlCenter; $m.IndentLevel = 1
        SetP ($start.Rows.Item($r)) 'RowHeight' ([double](13 * [Math]::Max(1, [Math]::Ceiling($s[2].Length / 125)) + 10))
      }
      'swatch' {
        $start.Range("C$r").Value2 = $(if ($s[1] -eq 'gold') { 'Gold cell' } else { 'Grey cell' }); $start.Range("C$r").IndentLevel = 1
        $sw = $start.Range("D$r"); $sw.Value2 = $s[2]; $sw.HorizontalAlignment = $xlCenter; $sw.Font.Bold = $true
        if ($s[1] -eq 'gold') { $sw.Interior.Color = $C.goldIn; $sw.Font.Color = $C.blue } else { $sw.Interior.Color = $C.greyFill; $sw.Font.Color = $C.greyText }
        foreach ($edge in 7, 8, 9, 10) { $b = $sw.Borders.Item($edge); $b.LineStyle = 1; $b.Weight = 2; $b.Color = $(if ($s[1] -eq 'gold') { $C.gold500 } else { $C.line }) }
        $start.Range("E$r").Value2 = $s[3]; $start.Range("E$r").IndentLevel = 1
        SetP ($start.Rows.Item($r)) 'RowHeight' ([double](22))
      }
      'example' {
        $start.Range("C$r").Value2 = $s[1]; $start.Range("C$r").WrapText = $true; $start.Range("C$r").IndentLevel = 1
        $sw = $start.Range("D$r"); SetP $sw 'Value2' $(if ($s[2] -match '^[0-9]+$') { [double]$s[2] } else { [string]$s[2] }); $sw.HorizontalAlignment = $xlCenter; $sw.Font.Bold = $true; $sw.Interior.Color = $C.goldIn; $sw.Font.Color = $C.blue
        foreach ($edge in 7, 8, 9, 10) { $b = $sw.Borders.Item($edge); $b.LineStyle = 1; $b.Weight = 2; $b.Color = $C.gold500 }
        $e = $start.Range("E$r"); $e.Value2 = $s[3]; $e.Font.Size = 9; $e.Font.Color = $C.muted; $e.WrapText = $true; $e.IndentLevel = 1
        $start.Range("C$($r):E$r").VerticalAlignment = $xlCenter
        SetP ($start.Rows.Item($r)) 'RowHeight' ([double](24))
      }
      'bullet' { $start.Range("B$r").Value2 = [string][char]0x2022; $start.Range("B$r").HorizontalAlignment = $xlCenter; $start.Range("B$r").Font.Color = $C.crimson; $m = Merge-Row $start 'C:E' $r; $m.Cells.Item(1, 1).Value2 = $s[1]; $m.WrapText = $true; SetP ($start.Rows.Item($r)) 'RowHeight' ([double](13 * [Math]::Max(1, [Math]::Ceiling($s[1].Length / 105)) + 6)) }
      'bulletFormula' { $start.Range("B$r").Value2 = [string][char]0x2022; $start.Range("B$r").HorizontalAlignment = $xlCenter; $start.Range("B$r").Font.Color = $C.crimson; $m = Merge-Row $start 'C:E' $r; $m.Cells.Item(1, 1).Formula = $s[1]; $m.WrapText = $true; SetP ($start.Rows.Item($r)) 'RowHeight' ([double](19)) }
    }
    $r++
  }
  [void]$start.Hyperlinks.Add($start.Range("C$($r + 1)"), '', "'Fee Estimator'!C$(($answerCells[0]).row)", '', 'Start the Fee Estimator')
  $start.Range("C$($r + 1)").Font.Bold = $true; $start.Range("C$($r + 1)").Font.Color = $C.crimson; $start.Range("C$($r + 1)").IndentLevel = 1

  # ================= Finish: view, print, protection =================
  $start.Tab.Color = $C.gold500
  $est.Tab.Color = $C.wine900
  foreach ($sh in $start, $est) {
    $sh.Activate()
    $xl.ActiveWindow.DisplayGridlines = $false
    $xl.ActiveWindow.Zoom = 100
  }
  $est.Activate()
  $xl.ActiveWindow.ScrollRow = 1
  [void]$est.Range('A5').Select()
  $xl.ActiveWindow.FreezePanes = $true
  [void]$est.Range("C$(($answerCells[0]).row)").Select()
  try {
    $xl.PrintCommunication = $false
    foreach ($sh in $start, $est) {
      $ps = $sh.PageSetup
      $ps.Orientation = 1; $ps.Zoom = $false; $ps.FitToPagesWide = 1; $ps.FitToPagesTall = $false
      $ps.LeftMargin = $xl.InchesToPoints(0.4); $ps.RightMargin = $xl.InchesToPoints(0.4)
      $ps.TopMargin = $xl.InchesToPoints(0.5); $ps.BottomMargin = $xl.InchesToPoints(0.5)
      $ps.CenterHorizontally = $true
    }
    $est.PageSetup.PrintTitleRows = '$4:$4'
    $est.PageSetup.PrintArea = "`$A`$1:`$E`$$lastRow"
    $xl.PrintCommunication = $true
  } catch { Write-Host "Page setup skipped: $($_.Exception.Message)"; try { $xl.PrintCommunication = $true } catch {} }

  $xl.Calculation = -4105
  $xl.CalculateFull()
  $est.Protect()
  $start.Protect()
  $calc.Protect()
  $calc.Visible = 0
  $start.Activate()
  [void]$start.Range('A1').Select()
  [void]$wb.Protect($missing, $true, $false)
  if (Test-Path $OutPath) { Remove-Item $OutPath }
  $wb.SaveAs($OutPath, 51)
  Write-Host "Saved $OutPath  (fee row $r0, answers $($answerCells.Count), last row $lastRow)"
  Write-Host "Default answers fee: $($est.Range("B$($r0 + 1)").Text)"
  $wb.Close($false)
} catch {
  Write-Host "FAILED: $($_.Exception.Message)"
  Write-Host $_.ScriptStackTrace
  exit 1
} finally {
  $xl.ScreenUpdating = $true
  $xl.Quit()
  [void][Runtime.InteropServices.Marshal]::ReleaseComObject($xl)
  [GC]::Collect(); [GC]::WaitForPendingFinalizers()
}
