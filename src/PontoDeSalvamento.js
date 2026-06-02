// =============================================================
// PontoDeSalvamento.gs — Sistema de retomada para lotes longos
// Guarda em Script Properties quais pessoas já tiveram painel
// gerado neste ciclo. Se o lote estourar o tempo máximo de
// execução do Apps Script (6 min), agenda uma continuação via
// trigger e retoma de onde parou.
// =============================================================

var CHAVES_PONTO_DE_SALVAMENTO = {
  ATIVO:               'LOTE_ATIVO',
  PESSOAS_PROCESSADAS: 'LOTE_PESSOAS_PROCESSADAS',
  TOTAL:               'LOTE_TOTAL',
  INICIO:              'LOTE_INICIO'
};

// GAS gratuito = 6 min (360s). Paramos em 5 min pra ter folga pra salvar e agendar.
var TEMPO_LIMITE_DE_EXECUCAO_MS = 5 * 60 * 1000;
var FOLGA_DE_SEGURANCA_MS       = 30 * 1000;

// Inicia um novo ponto de salvamento (zera a lista de processadas)
function iniciarPontoDeSalvamento(totalDePessoas) {
  PropertiesService.getScriptProperties().setProperties({
    'LOTE_ATIVO':               'true',
    'LOTE_PESSOAS_PROCESSADAS': JSON.stringify([]),
    'LOTE_TOTAL':               String(totalDePessoas),
    'LOTE_INICIO':              String(Date.now())
  });
  log('Ponto de salvamento iniciado. Total: ' + totalDePessoas + ' pessoas.');
}

// Existe um lote ativo?
function loteEstaAtivo() {
  return PropertiesService.getScriptProperties()
    .getProperty(CHAVES_PONTO_DE_SALVAMENTO.ATIVO) === 'true';
}

// Devolve a lista (array) de pessoas já processadas no lote ativo
function obterPessoasJaProcessadas() {
  var bruto = PropertiesService.getScriptProperties()
    .getProperty(CHAVES_PONTO_DE_SALVAMENTO.PESSOAS_PROCESSADAS);
  if (!bruto) return [];
  try { return JSON.parse(bruto); } catch (e) { return []; }
}

// Adiciona uma pessoa à lista de processadas (idempotente)
function marcarPessoaComoProcessada(nomeDaPessoa) {
  var listaDeProcessadas = obterPessoasJaProcessadas();
  if (listaDeProcessadas.indexOf(nomeDaPessoa) === -1) {
    listaDeProcessadas.push(nomeDaPessoa);
  }
  PropertiesService.getScriptProperties().setProperty(
    CHAVES_PONTO_DE_SALVAMENTO.PESSOAS_PROCESSADAS,
    JSON.stringify(listaDeProcessadas)
  );
}

// Encerra o lote (apaga estado e remove triggers de continuação)
function finalizarPontoDeSalvamento() {
  var propriedades = PropertiesService.getScriptProperties();
  propriedades.deleteProperty(CHAVES_PONTO_DE_SALVAMENTO.ATIVO);
  propriedades.deleteProperty(CHAVES_PONTO_DE_SALVAMENTO.PESSOAS_PROCESSADAS);
  propriedades.deleteProperty(CHAVES_PONTO_DE_SALVAMENTO.TOTAL);
  propriedades.deleteProperty(CHAVES_PONTO_DE_SALVAMENTO.INICIO);
  removerTriggersDeContinuacao();
  log('Ponto de salvamento finalizado e triggers removidos.');
}

// Ainda dá pra continuar o lote sem estourar o tempo?
function aindaTemTempo(inicioDaExecucao) {
  var tempoDecorrido = Date.now() - inicioDaExecucao;
  return (TEMPO_LIMITE_DE_EXECUCAO_MS - tempoDecorrido) > FOLGA_DE_SEGURANCA_MS;
}

// Agenda uma continuação automática do lote daqui a 1 minuto
function agendarContinuacaoDoLote() {
  removerTriggersDeContinuacao();
  ScriptApp.newTrigger('continuarLote')
    .timeBased()
    .after(60 * 1000)
    .create();
  log('Continuação agendada para daqui a 1 minuto.');
}

// Remove qualquer trigger que aponte pra continuarLote
function removerTriggersDeContinuacao() {
  ScriptApp.getProjectTriggers().forEach(function(trigger) {
    if (trigger.getHandlerFunction() === 'continuarLote') {
      ScriptApp.deleteTrigger(trigger);
    }
  });
}

// Chamada automaticamente pelo trigger time-based — só retoma se ainda houver lote ativo
function continuarLote() {
  log('Trigger disparou: retomando lote.');
  if (!loteEstaAtivo()) {
    log('Nenhum lote ativo. Saindo.');
    removerTriggersDeContinuacao();
    return;
  }
  atualizarTodos();
}

// Status do lote (usado pelo menu de cancelamento)
function obterStatusDoLote() {
  var propriedades = PropertiesService.getScriptProperties();
  if (propriedades.getProperty(CHAVES_PONTO_DE_SALVAMENTO.ATIVO) !== 'true') {
    return { ativo: false };
  }
  return {
    ativo:       true,
    processadas: obterPessoasJaProcessadas().length,
    total:       parseInt(propriedades.getProperty(CHAVES_PONTO_DE_SALVAMENTO.TOTAL) || '0', 10),
    inicio:      new Date(parseInt(propriedades.getProperty(CHAVES_PONTO_DE_SALVAMENTO.INICIO) || '0', 10))
  };
}
