# Gera o APK de release assinado com a chave própria do app.
# O caminho original do projeto é longo demais para a compilação C++ no Windows (limite de 260 caracteres),
# então o projeto é copiado para C:\b\etiquetas e compilado lá. O APK final volta para a pasta LISTAR PRODUTOS.
#
# Chave de assinatura (NUNCA vai para o GitHub; faça backup!):
#   %USERPROFILE%\.chaves-android\lista-plantas.jks
#   %USERPROFILE%\.chaves-android\lista-plantas-senha.txt
# Sem ela não é possível publicar atualizações que instalem por cima da versão atual.
$ErrorActionPreference = 'Stop'
$origem  = Split-Path -Parent $PSScriptRoot
$destino = 'C:\b\etiquetas'
$chaves  = Join-Path $env:USERPROFILE '.chaves-android'
$keystore = Join-Path $chaves 'lista-plantas.jks'
$senha    = Join-Path $chaves 'lista-plantas-senha.txt'
if (-not (Test-Path $keystore) -or -not (Test-Path $senha)) { throw "Chave de assinatura não encontrada em $chaves" }

robocopy $origem $destino /MIR /NFL /NDL /NJH /NJS /XD node_modules .git .expo (Join-Path $origem "android") (Join-Path $origem "ios") | Out-Null
if ($LASTEXITCODE -ge 8) { throw "Falha ao copiar o projeto (robocopy $LASTEXITCODE)" }

Set-Location $destino
$env:CI = '1'  # sem perguntas interativas
npm ci --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { throw 'npm ci falhou' }
npx expo prebuild -p android --no-install --clean
if ($LASTEXITCODE -ne 0) { throw 'prebuild falhou' }

$env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
Set-Location "$destino\android"
.\gradlew.bat assembleRelease '-PreactNativeArchitectures=armeabi-v7a,arm64-v8a' --no-daemon
if ($LASTEXITCODE -ne 0) { throw 'Compilação falhou' }

# Assina com a chave própria (substitui a assinatura de desenvolvimento)
$buildTools = Get-ChildItem "$env:ANDROID_HOME\build-tools" | Sort-Object { [version]$_.Name } | Select-Object -Last 1
$apksigner = Join-Path $buildTools.FullName 'apksigner.bat'
$apk = Join-Path (Split-Path -Parent $origem) 'lista-plantas.apk'
& $apksigner sign --ks $keystore --ks-key-alias lista-plantas --ks-pass "file:$senha" `
  --out $apk "$destino\android\app\build\outputs\apk\release\app-release.apk"
if ($LASTEXITCODE -ne 0) { throw 'Falha ao assinar o APK' }
& $apksigner verify $apk
if ($LASTEXITCODE -ne 0) { throw 'Assinatura inválida' }
Remove-Item "$apk.idsig" -ErrorAction SilentlyContinue
Write-Host "APK pronto: $apk"
