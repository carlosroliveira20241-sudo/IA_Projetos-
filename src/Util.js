// =============================================================
// funções auxiliares: gravar coisas no log e normalizar os nomes, é uma parte mais técnica
// =============================================================


// escrever mensagens de log, pra documentar uso e possíveis erros da planilha
function log(msg) {
  try {
    var ss  = SpreadsheetApp.openById(ID_INDICE);
    var aba = ss.getSheetByName(ABA_LOG);
    if (!aba) {
      aba = ss.insertSheet(ABA_LOG);
      aba.appendRow(['Data/hora', 'Mensagem']);
      aba.getRange('A1:B1').setFontWeight('bold');
    }
    aba.appendRow([new Date(), String(msg)]);
  } catch (e) {
    Logger.log(msg + ' | erro: ' + e);
  }
}

// Deixa todos os nomes no mesmo formato, pra ajudar a tratar esses dados depois
function normalizarNome(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/*
 * Acha uma chave em `mapa` que corresponda a `nomeBuscado` de forma flexível.
 *
 * Ordem das tentativas:
 *   1. Match EXATO depois de normalizar (mesmo nome, ignorando acento/maiúscula).
 *   2. Match por SUBSTRING em qualquer direção:
 *      - "Anna Júlia" (busca) bate com "Anna Júlia Mendes" (cadastro)
 *      - "Anna Júlia Mendes" (busca) bate com "Anna Júlia" (form)
 *   3. Match por PRIMEIRO + ÚLTIMO nome (tokens):
 *      - "Anna Mendes" (busca) bate com "Anna Júlia Mendes" (cadastro)
 *      - "Pedro Angelo" (busca) bate com "Pedro de Souza Angelo" (cadastro)
 *      Tokeniza por espaço e exige que o primeiro E o último token do nome
 *      buscado apareçam como tokens no candidato (ou vice-versa).
 *
 * Em todas as etapas (2 e 3), só aceita se o resultado for ÚNICO. Se houver
 * mais de um candidato ("Anna" → "Anna Júlia" e "Anna Paula"), retorna null
 * pra evitar atualizar a pessoa errada.
 *
 * @param {string} nomeBuscado — nome do jeito que veio (com ou sem acento)
 * @param {Object} mapa        — objeto cujas chaves são nomes JÁ NORMALIZADOS
 * @returns {string|null}        a chave do mapa que corresponde, ou null
 */
function encontrarChaveFuzzy(nomeBuscado, mapa) {
  var alvo = normalizarNome(nomeBuscado);
  if (!alvo) return null;

  // 1) Match exato
  if (mapa.hasOwnProperty(alvo)) return alvo;

  // 2) Match por substring em qualquer direção
  var candidatas = Object.keys(mapa).filter(function(chave) {
    return chave.indexOf(alvo) !== -1 || alvo.indexOf(chave) !== -1;
  });

  if (candidatas.length === 1) return candidatas[0];

  // 3) Match por primeiro + último nome.
  //    Pega casos onde o nome do meio difere ou tá faltando dos dois lados:
  //    "Anna Mendes" ↔ "Anna Júlia Mendes", "Pedro Angelo" ↔ "Pedro de Souza Angelo".
  var tokensAlvo = alvo.split(/\s+/).filter(function(t) { return t; });
  if (tokensAlvo.length === 0) return null;

  var primeiroAlvo = tokensAlvo[0];
  var ultimoAlvo   = tokensAlvo[tokensAlvo.length - 1];

  var candidatasPorTokens = Object.keys(mapa).filter(function(chave) {
    var tokensChave = chave.split(/\s+/).filter(function(t) { return t; });
    if (tokensChave.length === 0) return false;
    var primeiroChave = tokensChave[0];
    var ultimoChave   = tokensChave[tokensChave.length - 1];

    var alvoCabeNaChave = tokensChave.indexOf(primeiroAlvo) !== -1 &&
                          tokensChave.indexOf(ultimoAlvo)   !== -1;
    var chaveCabeNoAlvo = tokensAlvo.indexOf(primeiroChave) !== -1 &&
                          tokensAlvo.indexOf(ultimoChave)   !== -1;
    return alvoCabeNaChave || chaveCabeNoAlvo;
  });

  if (candidatasPorTokens.length === 1) return candidatasPorTokens[0];

  // 0 ou múltiplas: indeterminado — quem chamou decide o que fazer
  return null;
}
