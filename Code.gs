/**
 * LISTA DE PRESENTES — CHÁ DE CASA NOVA
 * Backend em Google Apps Script (roda grátis dentro da sua planilha Google).
 *
 * Como usar (resumo — o passo a passo completo está no LEIA-ME):
 *  1. Crie uma planilha Google em branco → Extensões → Apps Script.
 *  2. Apague o conteúdo e cole este arquivo inteiro. Salve.
 *  3. Selecione a função "configurar" no topo e clique em Executar (autorize).
 *  4. Implantar → Nova implantação → App da Web
 *       Executar como: Eu | Quem pode acessar: Qualquer pessoa
 *  5. Copie a URL (termina em /exec) e cole em CONFIG.apiUrl no index.html.
 *
 * Abas da planilha:
 *  - Itens:    a lista de presentes (vocês editam à vontade).
 *  - Reservas: cada presente escolhido vira uma linha aqui.
 *              Para liberar um item de novo, apague a linha
 *              ou escreva "cancelada" na coluna Status.
 */

const ABA_ITENS = 'Itens';
const ABA_RESERVAS = 'Reservas';
const CAB_ITENS = ['ID', 'Nome', 'Categoria', 'Nível', 'Preço', 'Quantidade', 'Imagem', 'Link', 'Descrição'];
// Escala de níveis (aparece como menu suspenso na coluna Nível). Se renomear, troque também em CONFIG.niveis no index.html.
const NIVEIS = ['Essencial', 'Conforto', 'Premium'];
const CAB_RESERVAS = ['Data', 'ID do item', 'Item', 'Convidado', 'Mensagem', 'Status', 'Token', 'Pedido'];
const ABA_PRESENCAS = 'Presenças';
const CAB_PRESENCAS = ['Data', 'Nome', 'Pessoas', 'Recado', 'Pedido'];

// ───────────────────────── Menu e preparo ─────────────────────────

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('🎁 Lista de presentes')
    .addItem('Preparar planilha', 'configurar')
    .addItem('Gerar IDs que faltam', 'gerarIds')
    .addToUi();
}

/** Cria as abas com cabeçalho e, se a aba Itens estiver vazia, preenche com exemplos. */
function configurar() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  let itens = ss.getSheetByName(ABA_ITENS);
  if (!itens) {
    const primeira = ss.getSheets()[0];
    const vazia = primeira && primeira.getLastRow() === 0 && ss.getSheets().length === 1;
    itens = vazia ? primeira.setName(ABA_ITENS) : ss.insertSheet(ABA_ITENS);
  }
  if (itens.getLastRow() === 0) {
    itens.getRange(1, 1, 1, CAB_ITENS.length).setValues([CAB_ITENS]);
    const exemplos = ITENS_EXEMPLO.map(function (it, i) {
      return ['i' + String(i + 1).padStart(3, '0'), it[0], it[1], it[5] || '', it[2], it[3] || 1, '', '', it[4] || ''];
    });
    itens.getRange(2, 1, exemplos.length, CAB_ITENS.length).setValues(exemplos);
  }
  // Planilha criada com a versão antiga, sem a coluna Nível: acrescenta no fim.
  let cabItens = itens.getRange(1, 1, 1, Math.max(1, itens.getLastColumn())).getValues()[0];
  if (colunas_(cabItens).nivel === undefined) {
    itens.getRange(1, cabItens.length + 1).setValue('Nível');
    cabItens = itens.getRange(1, 1, 1, cabItens.length + 1).getValues()[0];
  }
  formatarCabecalho_(itens, cabItens.length);
  const colI = colunas_(cabItens);
  if (colI.preco !== undefined) itens.getRange(2, colI.preco + 1, Math.max(1, itens.getMaxRows() - 1)).setNumberFormat('"R$" #,##0.00');
  const regraNivel = SpreadsheetApp.newDataValidation().requireValueInList(NIVEIS, true).setAllowInvalid(true).build();
  itens.getRange(2, colI.nivel + 1, Math.max(1, itens.getMaxRows() - 1)).setDataValidation(regraNivel);

  let res = ss.getSheetByName(ABA_RESERVAS);
  if (!res) res = ss.insertSheet(ABA_RESERVAS);
  if (res.getLastRow() === 0) {
    res.getRange(1, 1, 1, CAB_RESERVAS.length).setValues([CAB_RESERVAS]);
  }
  formatarCabecalho_(res, CAB_RESERVAS.length);
  res.getRange('A:A').setNumberFormat('dd/MM/yyyy HH:mm');

  abaPresencas_();
  gerarIds();
}

function abaPresencas_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(ABA_PRESENCAS);
  if (!sh) sh = ss.insertSheet(ABA_PRESENCAS);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, CAB_PRESENCAS.length).setValues([CAB_PRESENCAS]);
    formatarCabecalho_(sh, CAB_PRESENCAS.length);
    sh.getRange('A:A').setNumberFormat('dd/MM/yyyy HH:mm');
  }
  return sh;
}

function formatarCabecalho_(sh, n) {
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, n).setFontWeight('bold').setBackground('#f3e9df');
}

/** Dá um ID para toda linha da aba Itens que tem nome mas ainda não tem ID. */
function gerarIds() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ABA_ITENS);
  if (!sh || sh.getLastRow() < 2) return 0;
  const dados = sh.getDataRange().getValues();
  const col = colunas_(dados[0]);
  if (col.id === undefined || col.nome === undefined) return 0;

  const usados = {};
  dados.slice(1).forEach(function (l) { const v = String(l[col.id]).trim(); if (v) usados[v] = true; });

  let criados = 0;
  for (let r = 1; r < dados.length; r++) {
    const nome = String(dados[r][col.nome]).trim();
    const id = String(dados[r][col.id]).trim();
    if (nome && !id) {
      let novo;
      do { novo = 'i' + Math.random().toString(36).slice(2, 8); } while (usados[novo]);
      usados[novo] = true;
      sh.getRange(r + 1, col.id + 1).setValue(novo);
      criados++;
    }
  }
  return criados;
}

// ───────────────────────── API (App da Web) ─────────────────────────

/** GET → lista de itens com quantos ainda restam. Não expõe quem escolheu o quê. */
function doGet() {
  try {
    garantirIds_();
    return json_({ ok: true, itens: listarItens_(), presencas: totalPresencas_() });
  } catch (err) {
    return json_({ ok: false, erro: String(err) });
  }
}

/** POST (corpo JSON enviado como text/plain) → reservar ou cancelar. */
function doPost(e) {
  let body;
  try {
    body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return json_({ ok: false, erro: 'requisicao_invalida' });
  }

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return json_({ ok: false, erro: 'ocupado' });
  try {
    if (body.action === 'reservar') return json_(reservar_(body));
    if (body.action === 'cancelar') return json_(cancelar_(body));
    if (body.action === 'presenca') return json_(presenca_(body));
    return json_({ ok: false, erro: 'acao_desconhecida' });
  } catch (err) {
    return json_({ ok: false, erro: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// ───────────────────────── Regras ─────────────────────────

function listarItens_() {
  const sh = aba_(ABA_ITENS);
  const dados = sh.getDataRange().getValues();
  if (dados.length < 2) return [];
  const col = colunas_(dados[0]);
  const ativas = contarReservasAtivas_();

  const lista = [];
  for (let r = 1; r < dados.length; r++) {
    const l = dados[r];
    const nome = texto_(l, col.nome);
    const id = texto_(l, col.id);
    if (!nome || !id) continue;
    const qtd = quantidade_(col.quantidade === undefined ? '' : l[col.quantidade]);
    lista.push({
      id: id,
      nome: nome,
      categoria: texto_(l, col.categoria) || 'Outros',
      nivel: texto_(l, col.nivel),
      preco: preco_(col.preco === undefined ? '' : l[col.preco]),
      quantidade: qtd,
      restantes: Math.max(0, qtd - (ativas[id] || 0)),
      imagem: texto_(l, col.imagem),
      link: texto_(l, col.link),
      descricao: texto_(l, col.descricao),
    });
  }
  return lista;
}

function reservar_(body) {
  const convidado = limpar_(body.nome, 80);
  const mensagem = limpar_(body.mensagem, 500);
  if (!convidado) return { ok: false, erro: 'nome_obrigatorio' };

  const pedidos = Array.isArray(body.itens) ? body.itens.map(function (x) { return String(x).trim(); }) : [];
  const unicos = pedidos.filter(function (x, i) { return x && pedidos.indexOf(x) === i; });
  if (!unicos.length) return { ok: false, erro: 'sacola_vazia' };
  if (unicos.length > 50) return { ok: false, erro: 'itens_demais' };

  const sh = aba_(ABA_RESERVAS);
  const dadosRes = sh.getDataRange().getValues();
  const cab = dadosRes[0];
  const col = colunas_(cab);

  // Se a internet do convidado caiu depois de gravar e ele tentou de novo,
  // devolvemos as reservas já feitas em vez de duplicar.
  const pedido = limpar_(body.pedido, 64);
  if (pedido && col.pedido !== undefined) {
    const anteriores = [];
    for (let r = 1; r < dadosRes.length; r++) {
      const l = dadosRes[r];
      if (texto_(l, col.pedido) === pedido && normalizar_(l[col.status]) !== 'cancelada') {
        anteriores.push({ id: texto_(l, col['id do item']), token: texto_(l, col.token) });
      }
    }
    if (anteriores.length) return { ok: true, reservas: anteriores };
  }

  const porId = {};
  listarItens_().forEach(function (it) { porId[it.id] = it; });

  // Tudo ou nada: se qualquer item já foi escolhido, nada é gravado.
  const indisponiveis = unicos.filter(function (id) { return !porId[id] || porId[id].restantes < 1; });
  if (indisponiveis.length) return { ok: false, erro: 'indisponivel', indisponiveis: indisponiveis };

  const agora = new Date();
  const reservas = [];
  const linhas = unicos.map(function (id) {
    const token = Utilities.getUuid();
    reservas.push({ id: id, token: token });
    const linha = new Array(cab.length).fill('');
    colocar_(linha, col.data, agora);
    colocar_(linha, col['id do item'], id);
    colocar_(linha, col.item, seguro_(porId[id].nome));
    colocar_(linha, col.convidado, seguro_(convidado));
    colocar_(linha, col.mensagem, seguro_(mensagem));
    colocar_(linha, col.status, 'ativa');
    colocar_(linha, col.token, token);
    colocar_(linha, col.pedido, pedido);
    return linha;
  });
  sh.getRange(sh.getLastRow() + 1, 1, linhas.length, cab.length).setValues(linhas);

  return { ok: true, reservas: reservas };
}

function cancelar_(body) {
  const id = String(body.id || '').trim();
  const token = String(body.token || '').trim();
  if (!id || !token) return { ok: false, erro: 'dados_faltando' };

  const sh = aba_(ABA_RESERVAS);
  const dados = sh.getDataRange().getValues();
  const col = colunas_(dados[0]);
  for (let r = 1; r < dados.length; r++) {
    const l = dados[r];
    if (texto_(l, col['id do item']) === id && texto_(l, col.token) === token) {
      if (normalizar_(l[col.status]) === 'cancelada') return { ok: true };
      sh.getRange(r + 1, col.status + 1).setValue('cancelada');
      return { ok: true };
    }
  }
  return { ok: false, erro: 'reserva_nao_encontrada' };
}

/** Confirmação de presença: uma linha por envio na aba Presenças. */
function presenca_(body) {
  const nome = limpar_(body.nome, 80);
  if (!nome) return { ok: false, erro: 'nome_obrigatorio' };
  let pessoas = parseInt(body.pessoas, 10);
  if (isNaN(pessoas) || pessoas < 1) pessoas = 1;
  pessoas = Math.min(pessoas, 20);
  const recado = limpar_(body.mensagem, 500);
  const pedido = limpar_(body.pedido, 64);

  const sh = abaPresencas_();
  const dados = sh.getDataRange().getValues();
  const col = colunas_(dados[0]);
  if (pedido && col.pedido !== undefined) {
    for (let r = 1; r < dados.length; r++) if (texto_(dados[r], col.pedido) === pedido) return { ok: true };
  }
  const linha = new Array(dados[0].length).fill('');
  colocar_(linha, col.data, new Date());
  colocar_(linha, col.nome, seguro_(nome));
  colocar_(linha, col.pessoas, pessoas);
  colocar_(linha, col.recado, seguro_(recado));
  colocar_(linha, col.pedido, pedido);
  sh.getRange(sh.getLastRow() + 1, 1, 1, linha.length).setValues([linha]);
  return { ok: true };
}

/** Soma de pessoas confirmadas (só o número vai para a página, nunca os nomes). */
function totalPresencas_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ABA_PRESENCAS);
  if (!sh || sh.getLastRow() < 2) return 0;
  const dados = sh.getDataRange().getValues();
  const col = colunas_(dados[0]);
  if (col.pessoas === undefined) return 0;
  let total = 0;
  for (let r = 1; r < dados.length; r++) {
    const n = parseInt(dados[r][col.pessoas], 10);
    if (!isNaN(n) && n > 0) total += n;
  }
  return total;
}

/** Conta reservas que não estão "cancelada" por ID de item. Linha apagada = item liberado. */
function contarReservasAtivas_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ABA_RESERVAS);
  const cont = {};
  if (!sh || sh.getLastRow() < 2) return cont;
  const dados = sh.getDataRange().getValues();
  const col = colunas_(dados[0]);
  for (let r = 1; r < dados.length; r++) {
    const id = texto_(dados[r], col['id do item']);
    if (!id) continue;
    if (normalizar_(dados[r][col.status]) === 'cancelada') continue;
    cont[id] = (cont[id] || 0) + 1;
  }
  return cont;
}

function garantirIds_() {
  const sh = aba_(ABA_ITENS);
  const dados = sh.getDataRange().getValues();
  const col = colunas_(dados[0] || []);
  if (col.id === undefined || col.nome === undefined) return;
  const falta = dados.slice(1).some(function (l) { return texto_(l, col.nome) && !texto_(l, col.id); });
  if (!falta) return;
  const lock = LockService.getScriptLock();
  if (lock.tryLock(10000)) {
    try { gerarIds(); } finally { lock.releaseLock(); }
  }
}

// ───────────────────────── Utilitários ─────────────────────────

function aba_(nome) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nome);
  if (!sh) throw new Error('Aba "' + nome + '" não encontrada. Rode a função configurar.');
  return sh;
}

/** Mapeia cabeçalhos para índices, ignorando maiúsculas, acentos e ordem das colunas. */
function colunas_(cab) {
  const m = {};
  cab.forEach(function (h, i) { const k = normalizar_(h); if (k && m[k] === undefined) m[k] = i; });
  if (m.preco === undefined && m.valor !== undefined) m.preco = m.valor;
  if (m.foto !== undefined && m.imagem === undefined) m.imagem = m.foto;
  if (m.descricao === undefined && m.observacao !== undefined) m.descricao = m.observacao;
  ['tag', 'tags', 'etiqueta', 'prioridade', 'faixa'].forEach(function (k) { if (m.nivel === undefined && m[k] !== undefined) m.nivel = m[k]; });
  return m;
}

function normalizar_(v) {
  return String(v == null ? '' : v).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

function texto_(linha, i) {
  return i === undefined ? '' : String(linha[i] == null ? '' : linha[i]).trim();
}

function quantidade_(v) {
  if (v === '' || v == null) return 1;
  const n = parseInt(v, 10);
  return isNaN(n) ? 1 : Math.max(0, n);
}

function preco_(v) {
  if (typeof v === 'number') return v;
  let s = String(v == null ? '' : v).replace(/[^\d.,]/g, '');
  if (!s) return null;
  if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.');
  const n = parseFloat(s);
  return isNaN(n) ? null : n;
}

function limpar_(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

/** Impede que um texto digitado pelo convidado vire fórmula na planilha. */
function seguro_(s) {
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function colocar_(linha, i, v) {
  if (i !== undefined) linha[i] = v;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ───────────────────────── Exemplos (só usados no "configurar") ─────────────────────────
// [Nome, Categoria, Preço de referência, Quantidade, Descrição, Nível]
const ITENS_EXEMPLO = [
  ['Air fryer', 'Cozinha', 450, 1, 'De 4 litros ou mais', 'Premium'],
  ['Jogo de panelas antiaderente', 'Cozinha', 380, 1, '', 'Essencial'],
  ['Panela de pressão', 'Cozinha', 180, 1, '', 'Essencial'],
  ['Liquidificador', 'Cozinha', 200, 1, '', 'Conforto'],
  ['Cafeteira', 'Cozinha', 250, 1, '', 'Conforto'],
  ['Jogo de facas', 'Cozinha', 150, 1, '', 'Essencial'],
  ['Aparelho de jantar', 'Cozinha', 260, 1, 'Pratos rasos, fundos e de sobremesa', 'Essencial'],
  ['Jogo de copos', 'Cozinha', 90, 1, '', 'Essencial'],
  ['Faqueiro', 'Cozinha', 160, 1, '', 'Essencial'],
  ['Potes herméticos', 'Cozinha', 120, 1, 'Kit com tamanhos variados', 'Conforto'],
  ['Tábua de corte de madeira', 'Cozinha', 80, 1, '', 'Essencial'],
  ['Escorredor de louça', 'Cozinha', 100, 1, '', 'Essencial'],
  ['Manta para sofá', 'Sala', 150, 1, '', 'Conforto'],
  ['Kit de almofadas', 'Sala', 160, 1, '', 'Conforto'],
  ['Tapete para sala', 'Sala', 400, 1, '', 'Premium'],
  ['Luminária de chão', 'Sala', 280, 1, '', 'Premium'],
  ['Jogo de cama queen', 'Quarto', 250, 2, '', 'Essencial'],
  ['Edredom queen', 'Quarto', 300, 1, '', 'Conforto'],
  ['Par de travesseiros', 'Quarto', 180, 1, '', 'Essencial'],
  ['Jogo de toalhas', 'Banheiro', 160, 2, 'Banho e rosto', 'Essencial'],
  ['Tapete de banheiro', 'Banheiro', 70, 1, '', 'Conforto'],
  ['Kit organizador de banheiro', 'Banheiro', 90, 1, '', 'Conforto'],
  ['Aspirador de pó vertical', 'Lavanderia', 450, 1, '', 'Premium'],
  ['Ferro a vapor', 'Lavanderia', 150, 1, '', 'Conforto'],
  ['Varal de chão', 'Lavanderia', 120, 1, '', 'Essencial'],
  ['Cesto de roupas', 'Lavanderia', 90, 1, '', 'Essencial'],
  ['Vaso com planta', 'Decoração', 120, 1, '', 'Conforto'],
  ['Espelho de parede', 'Decoração', 350, 1, '', 'Premium'],
];
