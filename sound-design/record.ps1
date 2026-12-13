# Optional regeneration only. Requires PowerShell 7 on Windows, Microsoft Yaoyao and FFmpeg with libmp3lame.
# Synthesis is directed to a WAV file. The game contains the result and needs no TTS service.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$copy = [ordered]@{
    c1='尊敬的顾客，金海广场已结束营业。请从最近的出口离场。'
    c2='本层橱窗正在换装。请勿协助模特离开展台。'
    c3='最后一份晚餐已经备好。请勿给空位添加餐具。'
    c4='停留在四楼的顾客，请勿看向商店橱窗。请将视线留在银幕上。'
    c5='林秋，林秋。请到儿童乐园，领回你自己。'
    c6='地下超市正在盘点。请勿与货架上的商品交换位置。'
    c7='地下三层的车主请注意。请以第一次看见的楼层为准。'
    c8='林秋，您的编号是，三四七。请到管理处报到。'
    one='商场内目前还剩一位顾客。'
    two='商场内目前还剩两位顾客。'
    many='商场内目前还剩三百四十七位顾客。'
    thanks='感谢您一直以来的惠顾。'
    end='各位员工，早上好。请回到各自指定的陈列位置。'
}
$voice = [System.Speech.Synthesis.SpeechSynthesizer]::new()
$wav = Join-Path $PSScriptRoot 'pa.wav'
$mp3 = Join-Path $PSScriptRoot 'pa.mp3'
$out = [ordered]@{}
try {
    $voice.SelectVoice('Microsoft Yaoyao')
    foreach($key in $copy.Keys) {
        $voice.Rate = if ($key -in 'one','two','many','thanks','c5','end') { 0 } else { 1 }
        $voice.SetOutputToWaveFile($wav)
        $voice.Speak($copy[$key])
        $voice.SetOutputToNull()
        # Mild horn coloration and bandwidth constraints of an overhead commercial PA.
        $filters = 'highpass=f=260,highpass=f=170,equalizer=f=1570:width_type=q:width=1.8:g=2.4,lowpass=f=4990,acompressor=threshold=0.055:ratio=3.2:attack=3:release=110:makeup=2,loudnorm=I=-17:TP=-2:LRA=6'
        ffmpeg -y -loglevel error -i $wav -af $filters -ac 1 -ar 22050 -codec:a libmp3lame -b:a 40k -map_metadata -1 $mp3
        if ($LASTEXITCODE -ne 0) { throw "MP3 encoding failed on $key" }
        $data = [Convert]::ToBase64String([IO.File]::ReadAllBytes($mp3))
        $out[$key] = [ordered]@{ text = $copy[$key]; mp3 = $data }
        Write-Host $key (ffprobe -loglevel error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 $mp3) $copy[$key]
    }
    $target = Join-Path $PSScriptRoot '../src/voice-data.ts'
    $src = "// Offline Mandarin PA. Regenerate with sound-design/record.ps1.`nexport const pa: Record<string, { text: string, mp3: string }> = "
    Set-Content -LiteralPath $target -Encoding utf8NoBOM -Value ($src + (ConvertTo-Json $out -Depth 3))
} finally {
    $voice.Dispose()
    Remove-Item -LiteralPath $wav,$mp3 -ErrorAction SilentlyContinue
}
