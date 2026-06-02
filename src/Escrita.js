// =============================================================
// Escrita.gs — Criar/atualizar painéis individuais + colocar tudo na planilha índice (vulgo essa aqui que os scripts tão)
// =============================================================

function obterOuCriarSubpasta(pastaBase, nomeSubpasta){
  // verifica se a subpasta existe ou não, pra criar ou não a pasta individual com a planilha individual do membro

  var subPastasEncontradas = pastaBase.getFoldersByName(nomeSubpasta)
  return subPastasEncontradas.hasNext() ? subPastasEncontradas.next() : pastaBase.createFolder(nomeSubpasta)
}


function obterOuCriarArquivoDePainel(pastaDaCoordenacao, nomeArquivo, funcao){
  // ele verifica se o arquivo existe, e se não existir, cria ele
  var arquivosEncontrados = pastaDaCoordenacao.getFilesByName(nomeArquivo)
  if(arquivosEncontrados.hasNext()) return {file: arquivosEncontrados.next(), novo: false}

  // criar cópia do template e deletar aba que não corresponde ao que à função faz

  var arquivoCopiado = DriveApp.getFileById(ID_DO_TEMPLATE_DE_EXEMPLO).makeCopy(nomeArquivo, pastaDaCoordenacao)
  var spreadsheet = SpreadsheetApp.openById(arquivoCopiado.getId())

  var nomeAbaParaRemover = funcao === 'Gerente' ? ABA_TEMPLATE_CONSULTOR : ABA_TEMPLATE_GERENTE
  var abaParaRemover = spreadsheet.getSheetByName(nomeAbaParaRemover)

  if(abaParaRemover && spreadsheet.getNumSheets() > 1) spreadsheet.deleteSheet(abaParaRemover);

  return {file: arquivoCopiado, novo: true};
}

/*
 * Aplica as cores da coordenação ao painel.
 * - Header (linhas 1-4): cor primária, texto branco
 * - Labels de competência (linha imediatamente acima de cada nota): cor secundária
 * - Label de síntese geral: cor primária
 */

function aplicarCores(aba,cores,funcao){
  var ultimaColuna = aba.getLastColumn() || 6;

  // cabeçalho
  aba.getRange(1,1,4,ultimaColuna)
  .setBackground(cores.primaria)
  .setFontColor(cores.texto)

  // labels de competência (linha acima de cada nota)
  var celulasNotas = funcao === 'Gerente' ? CELULAS_NOTAS_GERENTE : CELULAS_NOTAS_CONSULTOR;
  celulasNotas.forEach(function(celulaDaNota) {
    var linhaDaNota  = parseInt(celulaDaNota.replace(/[A-Z]/gi, ''));
    var linhaDaLabel = linhaDaNota - 1;
    aba.getRange(linhaDaLabel, 1, 1, ultimaColuna)
       .setBackground(cores.secundaria)
       .setFontColor(cores.primaria)
       .setFontWeight('bold');
  });

  // label da síntese
  var celulaDaSintese = funcao === 'Gerente' ? CELULA_MEDIA_GERENTE : CELULA_MEDIA_CONSULTOR
  var linhaDaSintese  = parseInt(celulaDaSintese.replace(/[A-Z]/gi, ''))

  aba.getRange(linhaDaSintese -1 , 1, 1, ultimaColuna)
     .setBackground(cores.primaria)
     .setFontColor(cores.texto)
     .setFontWeight('bold');

  aba.setTabColor(cores.primaria)
}

/*
 * Grava (cria ou atualiza) o painel de um membro.
 * Idempotente: rodar N vezes produz o mesmo resultado.
 */

function gravarPainel(painel){
  log('Iniciando painel: ' + painel.pessoa + ' (' + painel.coordenacao + ')')

  // Pasta raíz que vai conter todos os paineis
  var propriedades = PropertiesService.getScriptProperties()
  var idDaPastaDePaineis = propriedades.getProperty('PASTA_PAINEIS_ID')
  var pastaDePaineis;

  if(idDaPastaDePaineis){
    try{
      pastaDePaineis = DriveApp.getFolderById(idDaPastaDePaineis)
    }catch (e){
      pastaDePaineis = null
    }
  }

  if(!pastaDePaineis){
    pastaDePaineis = DriveApp.createFolder('Painéis de Membros - AD ' + CICLO_ATUAL)
    propriedades.setProperty('PASTA_PAINEIS_ID', pastaDePaineis.getId())
  }

  // subpasta da coordenação
  var pastaDaCoordenacao = obterOuCriarSubpasta(pastaDePaineis, painel.coordenacao)

  // arquivo de painel do membro
  var nomeArquivo = 'Painel - ' + painel.pessoa
  var resultado = obterOuCriarArquivoDePainel(pastaDaCoordenacao, nomeArquivo, painel.funcao)
  var arquivoDoPainel = resultado.file

  // abrir a planilha sempre na aba correta
  var spreadsheetDoPainel = SpreadsheetApp.openById(arquivoDoPainel.getId())
  var nomeAba = painel.funcao === 'Gerente' ? ABA_TEMPLATE_GERENTE : ABA_TEMPLATE_CONSULTOR
  var abaDoPainel = spreadsheetDoPainel.getSheetByName(nomeAba)
  if(!abaDoPainel){
    throw new Error('Aba "' + nomeAba + '" não encontrada no painel de '+ painel.pessoa)
  }

  var ehGerente = painel.funcao === 'Gerente';

  // ── Limpa SÓ as células de dados, preservando rótulos e estrutura do template
  var celulasParaLimpar = ehGerente
    ? CELULAS_NOTAS_GERENTE.concat(CELULAS_TEXTO_IA_GERENTE, [CELULA_MEDIA_GERENTE, CELULA_TEXTO_SINTESE_GERENTE])
    : CELULAS_NOTAS_CONSULTOR.concat(CELULAS_TEXTO_IA_CONSULTOR, [CELULA_MEDIA_CONSULTOR, CELULA_TEXTO_SINTESE_CONSULTOR]);
  celulasParaLimpar.forEach(function(celula) {
    abaDoPainel.getRange(celula).clearContent();
  });

  // ── Cabeçalho (nome, função, ciclo, coordenação)
  if(ehGerente){
    abaDoPainel.getRange(CELULA_NOME_GERENTE  ).setValue(painel.pessoa);
    abaDoPainel.getRange(CELULA_FUNCAO_GERENTE).setValue('Gerente de Projetos');
    abaDoPainel.getRange(CELULA_CICLO_GERENTE ).setValue(CICLO_ATUAL);
    abaDoPainel.getRange(CELULA_COORD_GERENTE ).setValue(painel.coordenacao)
  }else{
    abaDoPainel.getRange(CELULA_NOME_CONSULTOR  ).setValue(painel.pessoa);
    abaDoPainel.getRange(CELULA_FUNCAO_CONSULTOR).setValue('Consultor de Projetos');
    abaDoPainel.getRange(CELULA_CICLO_CONSULTOR ).setValue(CICLO_ATUAL);
    abaDoPainel.getRange(CELULA_COORD_CONSULTOR ).setValue(painel.coordenacao);
  }

  // ── Notas por competência
  var competencias  = ehGerente ? COMPETENCIAS_GERENTE : COMPETENCIAS_CONSULTOR
  var celulasNotas  = ehGerente ? CELULAS_NOTAS_GERENTE : CELULAS_NOTAS_CONSULTOR;
  var celulaSintese = ehGerente ? CELULA_MEDIA_GERENTE : CELULA_MEDIA_CONSULTOR;

  competencias.forEach(function(nomeCompetencia, indice){
    var celulaDaCompetencia = celulasNotas[indice]
    if(!celulaDaCompetencia) return
    var media = painel.medias[nomeCompetencia]
    abaDoPainel.getRange(celulaDaCompetencia).setValue(media !== null ? media : '-')
  })

  // ── Síntese geral (média)
  abaDoPainel.getRange(celulaSintese).setValue(painel.mediaGeral !== null ? painel.mediaGeral : '-')

  // ── Textos de feedback gerados pela IA
  // Comportamento por tipo de falha:
  //   - RATE_LIMIT (cota esgotada): re-lança pro atualizarTodos abortar o lote
  //     inteiro (não adianta tentar mais ninguém).
  //   - Outro erro: log + escreve placeholder nas células da IA. Painel é
  //     gravado completo (com cores, radar, índice) pra você poder ver as
  //     notas e rodar só a IA depois.
  var resultadoIA;
  var iaFalhou = false;
  try {
    resultadoIA = gerarTextosIA(painel);
  } catch (eIA) {
    if (String(eIA.message).indexOf('RATE_LIMIT') === 0) {
      throw eIA; // propaga pro atualizarTodos cancelar o lote
    }
    log('IA falhou para "' + painel.pessoa + '": ' + eIA.message + '. Gravando painel com placeholder.', 'WARN');
    iaFalhou = true;
    resultadoIA = { textosPorCompetencia: {}, sintese: '⚠ Texto da IA não foi gerado (' + eIA.message + '). Rode "Atualizar painel de uma pessoa" para esta pessoa quando a IA estiver disponível.' };
    competencias.forEach(function(c) {
      resultadoIA.textosPorCompetencia[c] = '⚠ IA falhou — pendente';
    });
  }

  var celulasTextoIA     = ehGerente ? CELULAS_TEXTO_IA_GERENTE : CELULAS_TEXTO_IA_CONSULTOR;
  var celulaTextoSintese = ehGerente ? CELULA_TEXTO_SINTESE_GERENTE : CELULA_TEXTO_SINTESE_CONSULTOR;

  competencias.forEach(function(nomeCompetencia, indice) {
    var celulaTexto = celulasTextoIA[indice];
    if (!celulaTexto) return;
    var texto = resultadoIA.textosPorCompetencia[nomeCompetencia];
    abaDoPainel.getRange(celulaTexto).setValue(texto || '');
  });

  abaDoPainel.getRange(celulaTextoSintese).setValue(resultadoIA.sintese);

  // ── Gráfico de radar das competências
  criarGraficoRadar(abaDoPainel, painel, ehGerente);

  // ── Cores da coordenação
  aplicarCores(abaDoPainel, CorDaCoordenacao(painel.coordenacao), painel.funcao)

  SpreadsheetApp.flush();

  // ── Atualiza a planilha índice
  atualizarIndice(painel, arquivoDoPainel.getUrl())

  log('Painel de ' + painel.pessoa + ' gravado. ' + arquivoDoPainel.getUrl())
}

/*
 * Insere ou atualiza a linha do membro na aba de coordenação da planilha-índice.
 * Estrutura da aba: L1=título, L2=cabeçalho, L3 pra frente=dados.
 * Colunas: A=#  B=Nome  C=E-mail  D=Função  E=Link  F=Reunião Agendada  G=Reunião Realizada  H=Observações
 */


function atualizarIndice(painel, urlDoPainel){
  var spreadsheet = SpreadsheetApp.openById(ID_INDICE);
  var abaDaCoordenacao = spreadsheet.getSheetByName(painel.coordenacao);

  // Se não achou a aba pelo nome exato da coordenação, tenta um match flexível
  // (ex.: aba chama "MNP - Manutenção" e painel.coordenacao é "MNP").
  if (!abaDaCoordenacao) {
    var todasAsAbas = spreadsheet.getSheets().map(function(a){ return a.getName(); });
    var coordNormalizada = normalizarNome(painel.coordenacao);
    var nomeAbaCandidato = todasAsAbas.filter(function(nomeAba) {
      var n = normalizarNome(nomeAba);
      return n === coordNormalizada || n.indexOf(coordNormalizada) === 0;
    })[0];
    if (nomeAbaCandidato) {
      abaDaCoordenacao = spreadsheet.getSheetByName(nomeAbaCandidato);
      log('atualizarIndice: aba "' + painel.coordenacao + '" não existe exata; usando "' + nomeAbaCandidato + '".');
    }
  }

  if (!abaDaCoordenacao) {
    var listaDeAbas = spreadsheet.getSheets().map(function(a){ return '"' + a.getName() + '"'; }).join(', ');
    throw new Error(
      'Aba da coordenação "' + painel.coordenacao + '" não existe na planilha-índice. ' +
      'Abas disponíveis: ' + listaDeAbas + '. ' +
      'Crie a aba com esse nome exato, ou ajuste a coordenação do membro no cadastro.'
    );
  }

  var dadosDaAba = abaDaCoordenacao.getDataRange().getValues();
  var nomePessoaNormalizado = normalizarNome(painel.pessoa);
  var linhaEncontrada = -1;

  // Procurar linha existente pelo nome (col B = índice 1). Linhas de dados começam em L3.
  // Match flexível também aqui: aceita variações de grafia.
  for (var indiceDaLinha = 2; indiceDaLinha < dadosDaAba.length; indiceDaLinha++) {
    var nomeNaLinha = normalizarNome(String(dadosDaAba[indiceDaLinha][1]));
    if (!nomeNaLinha) continue;
    if (nomeNaLinha === nomePessoaNormalizado ||
        nomeNaLinha.indexOf(nomePessoaNormalizado) !== -1 ||
        nomePessoaNormalizado.indexOf(nomeNaLinha) !== -1) {
      linhaEncontrada = indiceDaLinha + 1;
      break;
    }
  }

  var labelDaFuncao = painel.funcao === 'Gerente' ? 'Gerente de Projetos' : 'Consultor de Projetos';

  if (linhaEncontrada !== -1) {
    abaDaCoordenacao.getRange(linhaEncontrada, 2, 1, 4)
      .setValues([[painel.pessoa, painel.email, labelDaFuncao, urlDoPainel]]);
    SpreadsheetApp.flush();
    log('Índice atualizado: ' + painel.pessoa + ' → aba "' + abaDaCoordenacao.getName() + '", linha ' + linhaEncontrada + '.');
  } else {
    var numeroDaLinha = Math.max(1, abaDaCoordenacao.getLastRow() - 1);
    abaDaCoordenacao.appendRow([numeroDaLinha, painel.pessoa, painel.email, labelDaFuncao, urlDoPainel, false, false, '']);
    SpreadsheetApp.flush();
    log('Índice: linha NOVA adicionada para ' + painel.pessoa + ' na aba "' + abaDaCoordenacao.getName() + '".');
  }
}

// =============================================================
// Cria (ou recria) o gráfico de radar de competências no painel.
// Lê os rótulos e notas das células existentes, monta uma tabela
// auxiliar em R:S e ancora um gráfico de radar abaixo dos textos.
// =============================================================
function criarGraficoRadar(abaDoPainel, painel, ehGerente) {
  var competencias  = ehGerente ? COMPETENCIAS_GERENTE : COMPETENCIAS_CONSULTOR;
  var celulasNotas  = ehGerente ? CELULAS_NOTAS_GERENTE : CELULAS_NOTAS_CONSULTOR;

  // Rótulos CURTOS para o gráfico (evita sobreposição dos eixos)
  var rotulosCurtos = {
    'Disciplina': 'Disciplina',
    'Organização': 'Organização',
    'Adaptabilidade': 'Adaptab.',
    'Trabalho em Equipe': 'Trab. Equipe',
    'Influência e Mobilização': 'Influência',
    'Comunicação Assertiva': 'Comunicação',
    'Excelência Técnica': 'Exc. Técnica',
    'Gestão de Riscos': 'Gestão Riscos',
    'Delegar Tarefas': 'Delegar',
    'Gestão de Pessoas': 'Gestão Pessoas',
    'Pensamento Estratégico e Holístico': 'Pens. Estrat.'
  };

  // ── Remove gráficos antigos (pra não duplicar ao rodar de novo)
  abaDoPainel.getCharts().forEach(function(g) {
    abaDoPainel.removeChart(g);
  });

  // ── Monta a tabela de dados (rótulo curto + nota)
  var dados = [['Competência', 'Nota']];
  competencias.forEach(function(nomeCompetencia, indice) {
    var rotulo = rotulosCurtos[nomeCompetencia] || nomeCompetencia;
    var nota = abaDoPainel.getRange(celulasNotas[indice]).getValue();
    var notaNum = parseFloat(String(nota).replace(',', '.'));
    if (isNaN(notaNum)) notaNum = 0;
    dados.push([rotulo, notaNum]);
  });

  var numLinhas = dados.length;

  // Escreve a tabela em R1:S(n) — longe da área visível
  abaDoPainel.getRange(1, 18, numLinhas, 2).setValues(dados);

  // ── Cria o gráfico de radar
  var grafico = abaDoPainel.newChart()
    .asComboChart()
    .setChartType(Charts.ChartType.RADAR)
    .addRange(abaDoPainel.getRange(1, 18, numLinhas, 2))
    .setPosition(ehGerente ? 49 : 37, 2, 0, 0)
    .setOption('title', 'Distribuição das Competências')
    .setOption('legend', {position: 'none'})
    .setOption('chartArea', {left: '18%', top: '14%', width: '64%', height: '70%'})
    .setOption('width', 650)
    .setOption('height', 480)
    .build();

  abaDoPainel.insertChart(grafico);

  // ── Esconde as colunas auxiliares R e S
  abaDoPainel.hideColumns(18, 2);
}
