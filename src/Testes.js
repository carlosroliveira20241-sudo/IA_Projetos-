// =============================================================
// Testes.gs — Funções de teste manuais (apagar após validação)
// Rodar via menu "Executar" no editor do Apps Script.
// =============================================================

// vou rodar uns testes e colocar uns outputs no terminal pra ver se vai tudo funcionar direito


// testa a minha função de normalizar a escrita de um nome
function testeNormalizarNome(){
  Logger.log(normalizarNome('Pedro de Souza Ângelo')); // pedro de souza angelo
  Logger.log(normalizarNome('ANNA CLARA Moura'));      // anna clara moura
  Logger.log(normalizarNome('Lívia Alves da Costa'));  // livia alves da costa
}


// testa a leitura dos dados dos membros (o "cadastro" deles)
function testeLerCadastro(){
  var dados = lerDadosDosMembros()
  var nomes = Object.keys(dados)
  Logger.log('Total de membros até agora: ' + nomes.length)
  nomes.slice(0,5).forEach(function(nomeNormalizado){
    Logger.log(JSON.stringify(dados[nomeNormalizado]))
  })
}


// testando a leitura das respostas do formulário
function testeLerFormsResponses(){
  var dadosDoFormulario = lerRespostasDoFormulario()

  Logger.log('Pessoas com notas no Form: '    + Object.keys(dadosDoFormulario.indiceDeNotas).length);
  Logger.log('Pessoas com feedback no Form: ' + Object.keys(dadosDoFormulario.indiceDeFeedback).length);

  var amostra = Object.keys(dadosDoFormulario.indiceDeNotas).slice(0, 2);
  amostra.forEach(function(nomeNormalizado) {
    Logger.log(
      (dadosDoFormulario.nomeOriginal[nomeNormalizado] || nomeNormalizado) +
      ' (' + dadosDoFormulario.indiceDeFuncao[nomeNormalizado] + '): ' +
      Object.keys(dadosDoFormulario.indiceDeNotas[nomeNormalizado]).join(', ')
    );
  });
}

function testeValidarConsistencia(){
  validarConsistencia(); // aqui, ele usa o menu diretamente
}

// usar sempre um nome real de membro aqui
var NOME_TESTE = 'Pedro de Souza Angelo';

function testeCalcularPainel(){
  var dados = lerDadosDosMembros()
  var dadosDoFormulario = lerRespostasDoFormulario()
  var painel = calcularPainelDaPessoa(NOME_TESTE, dadosDoFormulario, dados)

  gravarPainel(painel)

  Logger.log('OK — painel de ' + painel.pessoa + ' gravado.')
}

// Lista todas as abas do cadastro com nome entre aspas e tamanho em
// caracteres — pra você ver espaço escondido, NBSP, caractere invisível, etc.
// Roda no editor do Apps Script via "Executar".
function testeListarAbasDoCadastro() {
  var ss = SpreadsheetApp.openById(ID_PLANILHA_PROJETOS_E_EQUIPES);
  var esperados = COORDENACOES.map(function(coord) {
    return NOME_DAS_ABAS_DE_PROJETOS_E_EQUIPES.replace('[Coordenação]', coord);
  });

  // Codepoints de cada char de uma string — útil pra ver NBSP, espaço fino, etc.
  function dumpCodepoints(s) {
    var partes = [];
    for (var i = 0; i < s.length; i++) {
      partes.push(s.charCodeAt(i).toString(16));
    }
    return partes.join(' ');
  }

  Logger.log('--- Abas existentes na planilha de cadastro ---');
  ss.getSheets().forEach(function(aba) {
    var nome = aba.getName();
    var bate = esperados.indexOf(nome) !== -1;
    Logger.log('[' + (bate ? 'OK ' : '   ') + '] "' + nome + '" (len=' + nome.length + ')  hex: ' + dumpCodepoints(nome));
  });

  Logger.log('--- Nomes que o script PROCURA (precisam bater 100%) ---');
  esperados.forEach(function(nomeEsperado) {
    Logger.log('"' + nomeEsperado + '" (len=' + nomeEsperado.length + ')  hex: ' + dumpCodepoints(nomeEsperado));
  });
}
