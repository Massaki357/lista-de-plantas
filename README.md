# Lista de Plantas

App Android para montar a lista de produtos fotografando a etiqueta de preço e compartilhar em Excel.

## Instalar no celular

1. No celular, abra a página de versões: <https://github.com/Massaki357/lista-de-plantas/releases/latest> e toque em `lista-plantas.apk` para baixar.
2. Toque no arquivo baixado. Se aparecer "instalação bloqueada", toque em **Configurações** e ative **Permitir desta fonte** para o app que abriu o arquivo (Chrome, Arquivos…). Volte e toque em **Instalar**.
3. Abra **Lista de Plantas**. Na primeira foto, permita o uso da câmera.
4. Na primeira leitura, o celular precisa de **internet**: o leitor de texto é baixado pelo Google Play Services uma única vez. Depois funciona sem internet.

Requisitos: Android 7 ou superior, com Google Play Services.

## Atualizações

Sempre que o app é aberto (com internet), ele verifica se há uma versão nova no GitHub Releases. Se houver, aparece a mensagem **Nova versão disponível** com o botão **Atualizar**: o app baixa a versão nova e abre a tela de instalação do Android; basta tocar em **Instalar** (ou **Atualizar**). A lista salva é mantida.

Na primeira atualização o Android pede para **permitir que a Lista de Plantas instale apps**: toque em **Configurações**, ative a opção, volte e confirme. O Android não permite que um app se instale sem essa confirmação da pessoa.

## Uso

- **Fotografar etiqueta**: tire a foto, recorte só a etiqueta e confirme. O formulário abre preenchido; confira nome, valor e quantidade e toque em **Adicionar**.
- **Digitar item**: abre o formulário vazio.
- Toque num item para editar ou **Excluir**.
- **Compartilhar Excel**: gera `lista-AAAA-MM-DD.xlsx` e abre o menu para WhatsApp, Discord etc.
- **Nova lista**: apaga todos os itens (pede confirmação).

## Para quem desenvolve

```bash
npm install
npm test            # testes do parser, dinheiro, lista e Excel
npm run typecheck   # checagem de tipos
```

Gerar o APK (Windows, precisa do Android Studio instalado):

```powershell
.\scripts\gerar-apk.ps1
```

O script copia o projeto para `C:\b\etiquetas` (o caminho original é longo demais para a compilação C++ no Windows), compila, assina e coloca `lista-plantas.apk` na pasta `LISTAR PRODUTOS`. A pasta `android/` é gerada pelo `expo prebuild` a partir do `app.json`; não edite à mão.

### Publicar uma nova versão

Com todas as alterações já em commit:

```powershell
.\scripts\publicar-versao.ps1 -Versao 1.0.1 -Notas "O que mudou nesta versão"
```

O script sobe `version` e `versionCode` no `app.json`, roda os testes, gera o APK assinado, faz commit e tag `v1.0.1`, envia ao GitHub e cria a release com o APK. Os celulares recebem o aviso na próxima abertura do app. A versão precisa ser maior que a anterior.

### Chave de assinatura — faça backup

O APK é assinado com a chave em `%USERPROFILE%\.chaves-android\` (`lista-plantas.jks` e `lista-plantas-senha.txt`). Ela **não** fica no repositório. O Android só instala uma atualização por cima se ela tiver a mesma assinatura: **se a chave for perdida, os celulares terão de desinstalar o app (perdendo a lista) e instalar de novo**. Guarde uma cópia desses dois arquivos em lugar seguro (pendrive, cofre de senhas).

Desenvolvimento com recarga ao vivo: instale um *development build* (`npx expo run:android` com o celular no USB, a partir de um caminho curto) e rode `npx expo start`.

### Arquivos

| Arquivo | O que faz |
| --- | --- |
| `App.tsx` | Tela principal: lista, total, botões |
| `src/Formulario.tsx` | Modal de adicionar/editar |
| `src/parseEtiqueta.ts` | Interpreta o texto lido da etiqueta (função pura, com testes) |
| `src/ocr.ts` | Reduz a foto para 1280 px e faz a leitura no aparelho |
| `src/camera.ts` | Abre a câmera e recupera a foto se o Android fechar o app |
| `src/dinheiro.ts` | Centavos ↔ texto |
| `src/lista.ts` | Item, totais, item repetido |
| `src/armazenamento.ts` | Salva a lista no celular |
| `src/planilha.ts` / `src/compartilhar.ts` | Gera o .xlsx e abre o compartilhamento |
| `src/versao.ts` | Compara versões e lê a resposta do GitHub (com testes) |
| `src/atualizacao.ts` / `src/AvisoAtualizacao.tsx` | Verifica, baixa e instala a versão nova |
| `scripts/gerar-apk.ps1` / `scripts/publicar-versao.ps1` | Gera o APK / publica uma versão |
