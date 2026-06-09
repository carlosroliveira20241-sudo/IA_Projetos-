// =============================================================
// PontoDeSalvamento.gs — Sistema de retomada para lotes longos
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

function iniciarPontoDeSalvamento(totalDePessoas) {
  PropertiesService.getScriptProperties().setProperties({
    'LOTE_ATIVO':               'true',
    'LOTE_PESSOAS_PROCESSADAS': JSON.stringify([]),
    'LOTE_TOTAL':               String(totalDePessoas),
    'LOTE_INICIO':              String(Date.now())
  });
  log('Ponto de salvamento iniciado. Total: ' + totalDePessoas + ' pessoas.');
}

function loteEstaAtivo() {
  return PropertiesService.getScriptProperties()
    .getProperty(CHAVES_PONTO_DE_SALVAMENTO.ATIVO) === 'true';
}

function obterPessoasJaProcessadas() {
  var bruto = PropertiesService.getScriptProperties()
    .getProperty(CHAVES_PONTO_DE_SALVAMENTO.PESSOAS_PROCESSADAS);
  if (!bruto) return [];
  try { return JSON.parse(bruto); } catch (e) { return []; }
}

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

function finalizarPontoDeSalvamento() {
  var propriedades = PropertiesService.getScriptProperties();
  propriedades.deleteProperty(CHAVES_PONTO_DE_SALVAMENTO.ATIVO);
  propriedades.deleteProperty(CHAVES_PONTO_DE_SALVAMENTO.PESSOAS_PROCESSADAS);
  propriedades.deleteProperty(CHAVES_PONTO_DE_SALVAMENTO.TOTAL);
  propriedades.deleteProperty(CHAVES_PONTO_DE_SALVAMENTO.INICIO);
  removerTriggersDeContinuacao();
  log('Ponto de salvamento finalizado e triggers removidos.');
}

function aindaTemTempo(inicioDaExecucao) {
  var tempoDecorrido = Date.now() - inicioDaExecucao;
  return (TEMPO_LIMITE_DE_EXECUCAO_MS - tempoDecorrido) > FOLGA_DE_SEGURANCA_MS;
}

function agendarContinuacaoDoLote() {
  removerTriggersDeContinuacao();
  ScriptApp.newTrigger('continuarLote')
    .timeBased()
    .after(60 * 1000)
    .create();
  log('Continuação agendada para daqui a 1 minuto.');
}

function removerTriggersDeContinuacao() {
  ScriptApp.getProjectTriggers().forEach(function(trigger) {
    if (trigger.getHandlerFunction() === 'continuarLote') {
      ScriptApp.deleteTrigger(trigger);
    }
  });
}

// Chamada automaticamente pelo trigger time-based
function continuarLote() {
  log('Trigger disparou: retomando lote.');
  if (!loteEstaAtivo()) {
    log('Nenhum lote ativo. Saindo.');
    removerTriggersDeContinuacao();
    return;
  }
  atualizarTodos();
}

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

// Validar consistência dos dados, ou seja, vai ver se os dados que tão na planilha e as respostas do formulário estão sincronzizadas

function validarConsistencia(){
  log('=== validar se as respostas batem ===')

  var dados = lerDadosDosMembros()
  var dadosDoFormulario = lerRespostasDoFormulario()

  var nomesDoCadastroNormalizados = Object.keys(dados)
  var nomesDoFormNormalizados = Object.keys(dadosDoFormulario.indiceDeNotas)

  // Usa o mesmo matching do pipeline real (encontrarChaveFuzzy) pra não reportar
  // como "fora de sincronia" pessoas que o sistema casa depois via fuzzy.
  var somenteNoForm = nomesDoFormNormalizados.filter(function(nome){
    return !encontrarChaveFuzzy(nome, dados)
  })

  var somenteNoCadastro = nomesDoCadastroNormalizados.filter(function(nome){
    return !encontrarChaveFuzzy(nome, dadosDoFormulario.indiceDeNotas)
  })

  var linhasDoRelatorio = ['=== Validação de Consistência ===']
  // vai falar o que tem em um e não tem em outro

  if(somenteNoForm.length === 0 && somenteNoCadastro.length === 0){
    linhasDoRelatorio.push('Cadastro e forms em sincronia')
  }else{
    if (somenteNoForm.length) {
      linhasDoRelatorio.push('\n No Form mas NÃO no Cadastro (' + somenteNoForm.length + '):');
      somenteNoForm.forEach(function(nome) {
        linhasDoRelatorio.push('  • ' + (dadosDoFormulario.nomeOriginal[nome] || nome));
      });
    }
    if (somenteNoCadastro.length) {
      linhasDoRelatorio.push('\n No Cadastro mas NÃO no Form (' + somenteNoCadastro.length + '):');
      somenteNoCadastro.forEach(function(nome) {
        linhasDoRelatorio.push('  • ' + dados[nome].nome + ' (' + dados[nome].coordenacao + ')');
      });
    }
  }
   var relatorio = linhasDoRelatorio.join('\n')
   log(relatorio)

   var ui = SpreadsheetApp.getUi()
   if(relatorio.length < 1200){
    ui.alert(relatorio)
   }else{
    ui.alert("Relatório completo gravado na aba 'Log' da planilha índice")
   }
}

// utilitários de menu, basicamente são alguns caras que vão facilitar a sua vida

function abrirPastaDePaineis(){
  var propriedades = PropertiesService.getScriptProperties()
  var idDaPasta = propriedades.getProperty('PASTA_PAINEIS_ID')


  if(!idDaPasta){
    SpreadsheetApp.getUi().alert('Pasta ainda não criada, gere ao menos um painel primeiro');
    return
  }

  var linkDaPasta = 'https://drive.google.com/drive/folders/' + idDaPasta;

  SpreadsheetApp.getUi().showModalDialog(
    HtmlService.createHtmlOutput(
      '<script>window.open("' + linkDaPasta + '","_blank");google.script.host.close();</script>'
    ),
    'Abrindo pasta...'
  )
}

function limparLog(){
  var spreadsheet = SpreadsheetApp.openById(ID_INDICE)
  var abaDeLog = spreadsheet.getSheetByName(ABA_LOG)

  if(!abaDeLog) return

  abaDeLog.clearContents()
  abaDeLog.appendRow(['Data/Hora', 'Mensagem'])
  abaDeLog.getRange('A1:B1').setFontWeight('bold')
}


function cancelarLote() {
  var ui = SpreadsheetApp.getUi();
  var statusDoLote = obterStatusDoLote();
  if (!statusDoLote.ativo) {
    ui.alert('Nenhum lote ativo no momento.');
    return;
  }
  var resposta = ui.alert(
    'Cancelar lote?',
    'Processadas até agora: ' + statusDoLote.processadas + ' / ' + statusDoLote.total + '\n\n' +
    'Cancela o ponto de salvamento e os triggers de continuação.\n' +
    'Painéis já gerados ficam intactos.',
    ui.ButtonSet.YES_NO
  );
  if (resposta === ui.Button.YES) {
    finalizarPontoDeSalvamento();
    ui.alert('Lote cancelado.');
  }
}