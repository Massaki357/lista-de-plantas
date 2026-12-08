# Publica uma nova versão no GitHub Releases. Os celulares com o app instalado
# verão o aviso "Nova versão disponível" na próxima vez que abrirem o app.
#
# Uso:  .\scripts\publicar-versao.ps1 -Versao 1.0.1 -Notas "O que mudou"
#
# Sobe a versão no app.json (version e versionCode), roda testes, gera o APK assinado,
# faz commit + tag, envia ao GitHub e cria a release com o APK anexado.
param(
  [Parameter(Mandatory)] [ValidatePattern('^\d+\.\d+\.\d+$')] [string] $Versao,
  [string] $Notas = ''
)
$ErrorActionPreference = 'Stop'
$projeto = Split-Path -Parent $PSScriptRoot
Set-Location $projeto

if (git status --porcelain) { throw 'Há alterações sem commit. Faça o commit antes de publicar.' }
if (git tag --list "v$Versao") { throw "A versão v$Versao já existe." }

# Atualiza version e versionCode no app.json
$appJson = Join-Path $projeto 'app.json'
$config = Get-Content $appJson -Raw -Encoding utf8 | ConvertFrom-Json
$config.expo.version = $Versao
$config.expo.android.versionCode = [int]$config.expo.android.versionCode + 1
[System.IO.File]::WriteAllText($appJson, ($config | ConvertTo-Json -Depth 20) + "`n")
Write-Host "Versão $Versao (versionCode $($config.expo.android.versionCode))"

npm test
if ($LASTEXITCODE -ne 0) { git checkout -- app.json; throw 'Testes falharam' }
npx tsc --noEmit
if ($LASTEXITCODE -ne 0) { git checkout -- app.json; throw 'Checagem de tipos falhou' }

& (Join-Path $PSScriptRoot 'gerar-apk.ps1')
Set-Location $projeto
$apk = Join-Path (Split-Path -Parent $projeto) 'lista-plantas.apk'

git add app.json
git commit -m "Versão $Versao"
git tag "v$Versao"
git push origin HEAD --tags
if ($LASTEXITCODE -ne 0) { throw 'Falha ao enviar para o GitHub' }

if (-not $Notas) { $Notas = "Versão $Versao" }
gh release create "v$Versao" $apk --title "Versão $Versao" --notes $Notas
if ($LASTEXITCODE -ne 0) { throw 'Falha ao criar a release' }
Write-Host "Publicado: v$Versao"
