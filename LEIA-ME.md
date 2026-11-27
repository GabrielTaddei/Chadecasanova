# Lista de presentes: chá de casa nova

São três peças:

- **index.html** é a página que os convidados abrem. Fica no GitHub Pages.
- **img/** tem o céu, o recorte do casal e as fotos da pilha. Vai junto com o index.html.
- **Code.gs** é o "banco de dados". Roda grátis dentro de uma planilha Google, que guarda os itens, quem escolheu cada um e as confirmações de presença.

Leva uns 10 minutos para colocar no ar.

---

## 1. Criar a planilha

1. Abra **sheets.new** e dê um nome para a planilha (ex.: *Chá de casa nova*).
2. Menu **Extensões → Apps Script**.
3. Apague o que estiver no editor, cole o conteúdo inteiro do **Code.gs** e clique em salvar (ícone de disquete).
4. No seletor de função, no topo do editor, escolha **configurar** e clique em **Executar**.
5. O Google pede autorização. Escolha sua conta. Se aparecer "O Google não verificou este app", clique em **Avançado → Acessar (não seguro)**. É o seu próprio script, rodando na sua conta.
6. Volte para a planilha: agora ela tem as abas **Itens** (com 28 exemplos), **Reservas** e **Presenças**.

> **Onde fica a planilha:** no Google Drive da conta que fez o passo 1 (abra drive.google.com e procure pelo nome que você deu). É lá que vocês veem tudo: a aba **Itens** é a lista, **Reservas** mostra quem escolheu o quê e **Presenças** mostra quem confirmou. Vale compartilhar a planilha com quem mais for acompanhar (botão Compartilhar, como editor).
>
> Já tinha colado a versão anterior do Code.gs? Cole a nova e rode **configurar** de novo: a coluna Nível é criada sozinha, já com o menu suspenso.

## 2. Publicar o App da Web

1. Ainda no Apps Script: **Implantar → Nova implantação**.
2. Na engrenagem ao lado de "Selecionar tipo", escolha **App da Web**.
3. Preencha assim:
   - Executar como: **Eu**
   - Quem pode acessar: **Qualquer pessoa**
4. Clique em **Implantar** e copie a **URL do app da Web**. Ela termina em `/exec`.

> Se um dia você mudar o código do Code.gs, vá em **Implantar → Gerenciar implantações → lápis → Versão: Nova versão → Implantar**. Editar a *planilha* (itens, preços, fotos) **não** precisa disso: a página lê os itens direto dela.

## 3. Configurar a página

Abra o **index.html** num editor de texto. Logo no começo tem o bloco `CONFIG`:

| Campo | O que é |
|---|---|
| `apiUrl` | A URL `/exec` do passo 2. **Vazia = modo demonstração.** |
| `casal`, `frase` | Os nomes na etiqueta vinho e a frase do convite |
| `quando` | `iso` é a data e hora exatas (alimenta a contagem regressiva e o "Adicionar à agenda"); os outros campos são o texto do convite |
| `endereco`, `bairro` | Endereço do convite e do botão "Abrir no mapa" |
| `recadoLista`, `entrega` | Texto acima da lista e instrução depois que a pessoa confirma |
| `niveis` | Nome, descrição e cores da escala de níveis. Se renomear um nível aqui, troque também em `NIVEIS`, no começo do Code.gs, para o menu suspenso da planilha acompanhar |
| `fotos` | As fotos da pilha, na ordem. Cada uma aceita uma `legenda` curta, escrita à mão no polaroid |
| `pix` | Opcional. Mostra a chave PIX com botão de copiar |
| `whatsapp` | Opcional. Só números com DDI e DDD (ex.: `5521999998888`) |

Também no topo, confira os textos das tags `og:title` e `og:description`: é o que aparece quando o link é colado no WhatsApp. Para ter imagem na prévia, descomente a linha `og:image` e troque pelo endereço real do site (ex.: `https://SEU-USUARIO.github.io/cha-casa-nova/img/ceu.jpg`).

## 4. Subir no GitHub Pages

1. Crie um repositório **público** (ex.: `cha-casa-nova`).
2. Envie o `index.html` **e a pasta `img/` inteira**, mantendo o nome da pasta.
3. **Settings → Pages → Build and deployment → Deploy from a branch → main / (root) → Save**.
4. Em 1 ou 2 minutos a página fica em `https://SEU-USUARIO.github.io/cha-casa-nova/`. É esse link que vai para os convidados.

O código fica público, mas a planilha não: ninguém vê quem deu o quê. A página só recebe "disponível" ou "já escolhido".

---

## Montando a lista (aba Itens)

Cada linha é um presente. A ordem das linhas é a ordem na página.

| Coluna | Como preencher |
|---|---|
| **ID** | Deixe em branco: ele é criado sozinho. Não mude o ID de um item depois que a lista estiver no ar. |
| **Nome** | Obrigatório |
| **Categoria** | Vira os filtros do topo (Cozinha, Quarto…) |
| **Nível** | Escolha no menu suspenso: **Essencial** (o que a casa precisa primeiro), **Conforto** (deixa o dia a dia mais gostoso) ou **Premium** (presentes maiores, ótimos para dar em grupo). Vira a etiqueta colorida do item e os cartões de filtro acima da lista. Pode deixar vazio. |
| **Preço** | Valor de referência. Pode deixar vazio. |
| **Quantidade** | Quantas unidades podem ser dadas (ex.: 2 jogos de toalha). Vazio = 1. |
| **Imagem** | Link `https://` da foto. No Mercado Livre ou na Amazon: botão direito na foto → *Copiar endereço da imagem*. Também aceita link do Google Drive compartilhado como "Qualquer pessoa com o link" ou um caminho do repositório, como `img/airfryer.jpg`. Sem imagem, aparece um desenho a traço do item (panela, copo, toalha…) ou da categoria. |
| **Link** | Opcional: onde comprar. Aparece como "Ver onde comprar" depois que a pessoa confirma. |
| **Descrição** | Opcional: cor, tamanho, voltagem… |

Para tirar um item, apague a linha (de preferência antes de alguém escolher).

## Acompanhando (aba Reservas)

Cada presente confirmado vira uma linha com data, item, nome do convidado e o recado deixado para vocês. Bom para os agradecimentos depois.

Para **liberar** um item que alguém escolheu por engano, apague a linha dele ou escreva `cancelada` na coluna Status. Ele volta para a lista na hora.

## Confirmações de presença (aba Presenças)

Cada confirmação vira uma linha com nome, quantas pessoas vão e o recado. A página mostra só o total ("12 pessoas já confirmaram presença"), nunca os nomes. Para tirar uma confirmação, apague a linha.

## Como a trava funciona

- Quando alguém confirma, a planilha processa um pedido por vez. Se duas pessoas confirmarem o mesmo item juntas, a segunda recebe o aviso "acabou de ser escolhido" e nada é gravado para ela.
- A página se atualiza sozinha a cada 30 segundos e sempre que o convidado volta para a aba.
- O convidado pode **desfazer** a própria escolha pelo mesmo celular ou computador onde confirmou. De outro aparelho, só vocês na planilha.
- Se a internet cair no meio da confirmação, a página tenta de novo sem duplicar a reserva.

## Testar antes de mandar

Abra o `index.html` com `apiUrl` vazia: ele roda em **modo demonstração**, com as escolhas salvas só no seu navegador. O botão "Recomeçar demonstração", no aviso amarelo do topo, zera tudo.

Depois de ligar a planilha, faça uma reserva de teste e confira se ela apareceu na aba Reservas. Depois apague a linha.
