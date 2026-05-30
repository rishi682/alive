Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Windows.Forms

$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$outDir = Join-Path $root "assets\images"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

function New-Canvas([int]$w = 1600, [int]$h = 900) {
  $bmp = New-Object System.Drawing.Bitmap $w, $h
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit
  $g.Clear([System.Drawing.Color]::FromArgb(6, 6, 15))
  return @($bmp, $g)
}

function Color([string]$hex, [int]$alpha = 255) {
  $hex = $hex.TrimStart("#")
  return [System.Drawing.Color]::FromArgb(
    $alpha,
    [Convert]::ToInt32($hex.Substring(0, 2), 16),
    [Convert]::ToInt32($hex.Substring(2, 2), 16),
    [Convert]::ToInt32($hex.Substring(4, 2), 16)
  )
}

function Brush([string]$hex, [int]$alpha = 255) {
  return New-Object System.Drawing.SolidBrush (Color $hex $alpha)
}

function PenC([string]$hex, [float]$width = 2, [int]$alpha = 255) {
  $p = New-Object System.Drawing.Pen (Color $hex $alpha), $width
  $p.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $p.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  return $p
}

function FontC([float]$size, [System.Drawing.FontStyle]$style = [System.Drawing.FontStyle]::Regular) {
  return [System.Drawing.Font]::new("Segoe UI", [single]$size, $style, [System.Drawing.GraphicsUnit]::Pixel)
}

function Mono([float]$size, [System.Drawing.FontStyle]$style = [System.Drawing.FontStyle]::Regular) {
  return [System.Drawing.Font]::new("Consolas", [single]$size, $style, [System.Drawing.GraphicsUnit]::Pixel)
}

function RoundRectPath([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $r * 2
  $path.AddArc($x, $y, $d, $d, 180, 90)
  $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $path.CloseFigure()
  return $path
}

function FillRound($g, [float]$x, [float]$y, [float]$w, [float]$h, [float]$r, [string]$fill, [string]$stroke = "#2f3142", [int]$alpha = 255) {
  $path = RoundRectPath $x $y $w $h $r
  $g.FillPath((Brush $fill $alpha), $path)
  if ($stroke) { $g.DrawPath((PenC $stroke 2 220), $path) }
}

function Text($g, [string]$text, [float]$x, [float]$y, [float]$size, [string]$color = "#ffffff", [string]$weight = "Regular", [float]$w = 1200, [float]$h = 80, [bool]$mono = $false) {
  $style = if ($weight -eq "Bold") { [System.Drawing.FontStyle]::Bold } else { [System.Drawing.FontStyle]::Regular }
  $font = if ($mono) { Mono $size $style } else { FontC $size $style }
  $fmt = New-Object System.Drawing.StringFormat
  $fmt.Trimming = [System.Drawing.StringTrimming]::Word
  $rect = New-Object System.Drawing.RectangleF $x, $y, $w, $h
  $g.DrawString($text, $font, (Brush $color), $rect, $fmt)
}

function Node($g, [string]$label, [float]$x, [float]$y, [float]$w = 210, [float]$h = 78, [string]$accent = "#9b6cff", [string]$sub = "") {
  FillRound $g $x $y $w $h 18 "#12121d" $accent 245
  $g.FillEllipse((Brush $accent 70), $x + 16, $y + 22, 34, 34)
  Text $g $label ($x + 62) ($y + 18) 21 "#f8f7ff" "Bold" ($w - 76) 30
  if ($sub.Length -gt 0) { Text $g $sub ($x + 62) ($y + 45) 13 "#9da1b7" "Regular" ($w - 76) 22 $true }
}

function Arrow($g, [float]$x1, [float]$y1, [float]$x2, [float]$y2, [string]$color = "#6f6b89") {
  $pen = PenC $color 3 220
  $pen.CustomEndCap = New-Object System.Drawing.Drawing2D.AdjustableArrowCap 6, 7
  $g.DrawLine($pen, $x1, $y1, $x2, $y2)
}

function HeaderArt($g, [string]$title, [string]$subtitle, [string]$badge) {
  FillRound $g 56 48 70 70 22 "#17162a" "#8f69ff"
  $g.FillEllipse((Brush "#6e6cff"), 70, 62, 42, 42)
  Text $g "ALIVE" 148 50 34 "#ffffff" "Bold" 400 44
  Text $g "Adaptive LLM with Iterative Verification" 150 92 18 "#8a8fa3" "Regular" 520 28 $true
  FillRound $g 1250 58 235 48 24 "#13131f" "#7b64ff"
  Text $g $badge 1285 70 18 "#c9b8ff" "Bold" 180 28
  Text $g $title 86 172 54 "#ffffff" "Bold" 1220 142
  Text $g $subtitle 90 292 25 "#a7abbd" "Regular" 1180 96
}

function SaveCanvas($bmp, $g, [string]$name) {
  $path = Join-Path $outDir $name
  $g.Dispose()
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

function Draw-Banner {
  $c = New-Canvas 1600 900; $bmp = $c[0]; $g = $c[1]
  $lg = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    (New-Object System.Drawing.Rectangle 0, 0, 1600, 900),
    (Color "#06060f"), (Color "#151026"), 35
  )
  $g.FillRectangle($lg, 0, 0, 1600, 900)
  HeaderArt $g "Research-grade reasoning, not guesswork." "Multi-agent debate, confidence estimation, contradiction detection, semantic memory, and safe failure in one verification pipeline." "ALIVE 3.0"
  $cards = @(
    @("Confidence Engine", "Stability + evidence + agreement", "#f6cf4f", 92),
    @("Multi-Agent Debate", "Alpha defends, Beta critiques, Gamma judges", "#9b6cff", 390),
    @("Contradiction Detection", "Semantic conflicts surfaced, not hidden", "#f17893", 688),
    @("Safe Failure Mode", "Partial answers when certainty is unsafe", "#6ee7b7", 986)
  )
  foreach ($card in $cards) {
    FillRound $g $card[3] 440 266 220 22 "#10101a" $card[2] 230
    Text $g $card[0] ($card[3] + 28) 478 23 "#ffffff" "Bold" 220 58
    Text $g $card[1] ($card[3] + 28) 542 16 "#999fb5" "Regular" 205 68
    $g.FillRectangle((Brush $card[2] 170), ($card[3] + 28), 640, 150, 8)
  }
  Arrow $g 360 550 382 550 "#5c5975"; Arrow $g 658 550 680 550 "#5c5975"; Arrow $g 956 550 978 550 "#5c5975"
  FillRound $g 420 720 760 76 22 "#12121d" "#f6cf4f" 220
  Text $g "Failure is a feature: ALIVE would rather refuse than hallucinate." 468 738 22 "#f7d957" "Bold" 660 54
  SaveCanvas $bmp $g "github-banner.png"
}

function Draw-VerticalFlow([string]$name, [string]$title, [array]$steps, [string]$footer = "") {
  $c = New-Canvas 1600 1400; $bmp = $c[0]; $g = $c[1]
  HeaderArt $g $title "System flow rendered in ALIVE's research console style." "diagram"
  $y = 330
  for ($i = 0; $i -lt $steps.Count; $i++) {
    $s = $steps[$i]
    Node $g $s[0] 600 $y 400 76 $s[1] $s[2]
    if ($i -lt $steps.Count - 1) { Arrow $g 800 ($y + 82) 800 ($y + 112) "#5c5975" }
    $y += 116
  }
  if ($footer.Length -gt 0) {
    FillRound $g 300 1262 1000 68 18 "#14111d" "#f6cf4f" 220
    Text $g $footer 334 1283 20 "#f7d957" "Bold" 930 30
  }
  SaveCanvas $bmp $g $name
}

function Draw-Pipeline {
  $c = New-Canvas 1600 900; $bmp = $c[0]; $g = $c[1]
  HeaderArt $g "Pipeline flow with decision branches" "Query -> Generate -> Estimate -> Debate -> Refine -> Answer, with safe failure when evidence does not stabilize." "pipeline"
  $steps = @(
    @("Query", "#75f0b0", 96), @("Generate", "#75f0b0", 328), @("Estimate", "#f6cf4f", 560),
    @("Debate", "#f17893", 792), @("Refine", "#9b6cff", 1024), @("Answer", "#75f0b0", 1256)
  )
  foreach ($s in $steps) { Node $g $s[0] $s[2] 430 188 80 $s[1] "stage" }
  for ($i=0; $i -lt 5; $i++) { Arrow $g ($steps[$i][2] + 192) 470 ($steps[$i+1][2] - 8) 470 "#5c5975" }
  FillRound $g 470 610 650 82 18 "#17111c" "#f6cf4f" 220
  Text $g "Decision: confidence >= threshold and no high-severity conflict?" 504 637 22 "#f7d957" "Bold" 590 32
  Arrow $g 795 530 795 608 "#f6cf4f"
  Arrow $g 1135 648 1260 520 "#75f0b0"
  Arrow $g 470 648 330 520 "#f17893"
  Text $g "stable" 1160 602 18 "#75f0b0" "Bold" 120 24 $true
  Text $g "unsafe" 340 602 18 "#f17893" "Bold" 120 24 $true
  FillRound $g 128 690 290 86 18 "#1a0f19" "#f17893" 230
  Text $g "Safe Failure" 168 711 24 "#ffc0cb" "Bold" 220 30
  Text $g "partial answer + uncertainty map" 168 744 15 "#a7abbd" "Regular" 220 22
  SaveCanvas $bmp $g "pipeline-flow.png"
}

function Draw-AgentDebate {
  $c = New-Canvas 1600 900; $bmp = $c[0]; $g = $c[1]
  HeaderArt $g "Multi-agent debate" "Independent roles make disagreement visible before refinement." "agents"
  Node $g "Alpha" 180 390 300 100 "#9b6cff" "Defender: support claims"
  Node $g "Beta" 650 390 300 100 "#f17893" "Critic: expose flaws"
  Node $g "Gamma" 1120 390 300 100 "#6ee7b7" "Judge: resolve or refuse"
  Arrow $g 490 440 640 440 "#7d7796"; Arrow $g 960 440 1110 440 "#7d7796"
  $items = @(
    @("Arguments", "evidence, assumptions, stable components", 185, 565, "#9b6cff"),
    @("Counterarguments", "contradictions, gaps, high-risk claims", 655, 565, "#f17893"),
    @("Judgement", "resolved issues, remaining uncertainty", 1125, 565, "#6ee7b7")
  )
  foreach ($it in $items) {
    FillRound $g $it[2] $it[3] 290 120 18 "#11111d" $it[4] 230
    Text $g $it[0] ($it[2]+26) ($it[3]+24) 24 "#ffffff" "Bold" 236 32
    Text $g $it[1] ($it[2]+26) ($it[3]+62) 16 "#a7abbd" "Regular" 230 48
  }
  SaveCanvas $bmp $g "agent-debate.png"
}

function Draw-Confidence {
  $c = New-Canvas 1600 900; $bmp = $c[0]; $g = $c[1]
  HeaderArt $g "Confidence engine" "Agreement, evidence, stability, memory, and contradictions combine into a calibrated publishability signal." "scoring"
  $inputs = @(
    @("Agreement", "#75f0b0", 150, 390), @("Evidence", "#69c7ff", 150, 520),
    @("Stability", "#9b6cff", 150, 650), @("Memory", "#f6cf4f", 940, 390),
    @("Contradictions", "#f17893", 940, 520), @("Difficulty", "#ffb86b", 940, 650)
  )
  foreach ($i in $inputs) {
    Node $g $i[0] $i[2] $i[3] 300 82 $i[1] "normalized factor"
    if ($i[2] -lt 500) { Arrow $g 460 ($i[3]+42) 690 560 "#5c5975" } else { Arrow $g 940 ($i[3]+42) 910 560 "#5c5975" }
  }
  FillRound $g 650 490 300 150 34 "#161329" "#f6cf4f" 235
  Text $g "Confidence" 704 522 34 "#ffffff" "Bold" 210 42
  Text $g "publish / partial / refuse" 705 574 18 "#f7d957" "Bold" 230 30
  Text $g "score = support - calibrated penalties" 675 612 14 "#a7abbd" "Regular" 250 22 $true
  SaveCanvas $bmp $g "confidence-engine.png"
}

function Draw-Roadmap {
  $c = New-Canvas 1600 900; $bmp = $c[0]; $g = $c[1]
  HeaderArt $g "Research roadmap" "A staged path from prototype reasoning UI to measurable verification framework." "roadmap"
  $versions = @(
    @("ALIVE 1.0", "single UI prototype", "#69c7ff", 170),
    @("ALIVE 2.0", "multi-agent debate", "#9b6cff", 495),
    @("ALIVE 3.0", "memory + research mode", "#f6cf4f", 820),
    @("ALIVE 4.0", "benchmarks + paper", "#6ee7b7", 1145)
  )
  $g.DrawLine((PenC "#4b4862" 5), 230, 520, 1375, 520)
  foreach ($v in $versions) {
    $g.FillEllipse((Brush $v[2]), $v[3], 490, 58, 58)
    FillRound $g ($v[3]-72) 590 210 110 18 "#11111d" $v[2] 225
    Text $g $v[0] ($v[3]-42) 613 24 "#ffffff" "Bold" 160 30
    Text $g $v[1] ($v[3]-42) 650 15 "#a7abbd" "Regular" 150 36
  }
  SaveCanvas $bmp $g "roadmap.png"
}

Draw-Banner
Draw-VerticalFlow "architecture-diagram.png" "Architecture diagram" @(
  @("User", "#69c7ff", "question + intent"),
  @("Query Reframer", "#9b6cff", "ambiguity reduction"),
  @("Multi Generator", "#9b6cff", "independent answers"),
  @("Confidence Engine", "#f6cf4f", "risk scoring"),
  @("Debate Layer", "#f17893", "Alpha, Beta, Gamma"),
  @("Refinement Engine", "#9b6cff", "issue-targeted repair"),
  @("Safe Failure Mode", "#ffb86b", "partial or refusal"),
  @("Final Answer", "#75f0b0", "calibrated response")
) "Backend: FastAPI + Groq + SQLite memory. Frontend: React + Tailwind."
Draw-Pipeline
Draw-AgentDebate
Draw-Confidence
Draw-VerticalFlow "safe-failure.png" "Safe failure mode" @(
  @("Failure Detection", "#f17893", "high-severity conflicts"),
  @("Failure Mapping", "#f6cf4f", "stable vs uncertain claims"),
  @("Partial Answer", "#69c7ff", "only supported components"),
  @("Uncertainty Disclosure", "#75f0b0", "clear epistemic status")
) "ALIVE refuses to overstate certainty when contradictions remain."
Draw-Roadmap

Get-ChildItem $outDir -Filter *.png | Select-Object -ExpandProperty FullName
