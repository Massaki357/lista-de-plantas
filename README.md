# Lista de Plantas

App Android para montar a lista de produtos fotografando a etiqueta de preço e compartilhar em Excel.

## Instalar no celular

1. No celular, abra a página de versões: <https://github.com/Massaki357/lista-de-plantas/releases/latest> e toque em `lista-plantas.apk` para baixar.
2. Toque no arquivo baixado. Se aparecer "instalação bloqueada", toque em **Configurações** e ative **Permitir desta fonte** para o app que abriu o arquivo (Chrome, Arquivos…). Volte e toque em **Instalar**.
3. Abra **Lista de Plantas**. Na primeira foto, permita o uso da câmera.

A leitura da etiqueta funciona sem internet: o leitor de texto vem dentro do app.

Requisito: Android 7 ou superior.

## Atualizações

Sempre que o app é aberto (com internet), ele verifica se há uma versão nova no GitHub Releases. Se houver, aparece a mensagem **Nova versão disponível** com o botão **Atualizar**: o app baixa a versão nova e abre a tela de instalação do Android; basta tocar em **Instalar** (ou **Atualizar**). A lista salva é mantida.

Na primeira atualização o Android pede para **permitir que a Lista de Plantas instale apps**: toque em **Configurações**, ative **Permitir desta fonte** e volte. O Android fecha a instalação nesse momento: toque em **Atualizar** de novo (não baixa outra vez) e confirme. O Android não permite que um app se instale sem essa confirmação da pessoa.

Outros avisos que podem aparecer:

- **Google Play Protect – verificação recomendada**: toque em **Mais detalhes** → **Instalar sem verificar** (ou em **Verificar app** e aguarde).
- **Pouco espaço no celular**: a atualização precisa de cerca de 2,5× o tamanho do APK livre (≈ 190 MB para um APK de 55 MB). O app avisa antes de baixar.
- **App não instalado / conflito com pacote existente**: o app instalado foi assinado com outra chave (por exemplo, um APK de teste). Desinstale o app e instale pela página [Releases](https://github.com/Massaki357/lista-de-plantas/releases/latest). A lista salva no celular se perde nesse caso; compartilhe o Excel antes.

Se algo falhar, a mensagem mostra o motivo e o botão **Baixar pelo navegador** abre a página da última versão.

## Uso

- **Fotografar etiqueta**: tire a foto e confirme (sem recorte). O formulário abre preenchido; confira nome, valor e quantidade e toque em **Adicionar**.
- **Adicionar e tirar outra foto**: adiciona o item e já abre a câmera para a próxima etiqueta.
- **Marcar o nome na foto**: se a foto pegar outros textos além da etiqueta, o app mostra a foto com cada linha de texto destacada. Passe o dedo sobre as linhas do nome (elas ficam verdes; passar de novo desmarca) e toque em **Usar este nome**. Ao marcar uma linha, as linhas grudadas nela (nome quebrado em duas linhas) são marcadas juntas; toque numa delas para desmarcar só ela. O nome sai sempre de cima para baixo, na ordem da etiqueta. O valor é o que vem depois do R$ e aparece embaixo da foto; se não aparecer, passe o dedo no preço também. Esse botão também fica no formulário para corrigir o nome quando quiser.
- **Digitar item**: abre o formulário vazio.
- Toque num item para editar ou **Excluir**.
- **Observação**: campo opcional no formulário para anotar o que quiser sobre o item.
- **Compartilhar Excel**: gera `lista-AAAA-MM-DD.xlsx` com as colunas Produto, Quantidade, Valor unitário (R$) e Observação, e abre o menu para WhatsApp, Discord etc. Cada toque guarda a lista no **Histórico**.
- **Histórico**: mostra as listas já compartilhadas (data, hora e itens), só neste celular. Dá para compartilhar o Excel de uma delas de novo. Guarda as 200 mais recentes.
- **Limpar lista**: apaga todos os itens da lista atual (pede confirmação). O histórico continua.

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

A minificação (R8) fica **desligada** no `app.json` de propósito: com ela, o leitor de texto (ML Kit) quebra no APK de release.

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
| `App.tsx` | Tela principal: lista, contagem de itens, botões |
| `src/Formulario.tsx` | Modal de adicionar/editar |
| `src/parseEtiqueta.ts` | Interpreta o texto lido da etiqueta (função pura, com testes) |
| `src/ocr.ts` | Reduz a foto para 1280 px e faz a leitura no aparelho |
| `modules/leitor-etiqueta/` | Módulo nativo: lê o texto com o ML Kit (embutido) e devolve cada linha com a posição |
| `src/leitura.ts` | Ordena as linhas pela posição, separa o nome e decide quando pedir para marcar (com testes) |
| `src/SelecionarNome.tsx` | Tela de marcar o nome passando o dedo na foto |
| `src/camera.ts` | Abre a câmera e recupera a foto se o Android fechar o app |
| `src/dinheiro.ts` | Centavos ↔ texto |
| `src/lista.ts` | Item, totais, item repetido |
| `src/armazenamento.ts` | Salva a lista e o histórico no celular |
| `src/historico.ts` / `src/Historico.tsx` | Regras e tela do histórico de listas compartilhadas (com testes) |
| `src/planilha.ts` / `src/compartilhar.ts` | Gera o .xlsx e abre o compartilhamento |
| `src/versao.ts` | Compara versões e lê a resposta do GitHub (com testes) |
| `src/atualizacao.ts` / `src/AvisoAtualizacao.tsx` | Verifica, baixa e instala a versão nova |
| `scripts/gerar-apk.ps1` / `scripts/publicar-versao.ps1` | Gera o APK / publica uma versão |
