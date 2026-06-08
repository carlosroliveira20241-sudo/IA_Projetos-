// =============================================================
// Main.gs — Aqui são comandadas as ações base na planilha
// =============================================================

// Colocando as funções gerais em um menu na UI
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('AD- Fluxo')
    .addItem('Criar ou Atualizar painel de uma pessoa…', 'atualizarUmaPessoa')
    .addItem('Criar ou Atualizar paineis de TODOS', 'atualizarTodos')
    .addItem('Cancelar script de criação ou atualização em andamento', 'cancelarLote')
    .addSeparator()
    .addItem('Enviar painéis por e-mail (novos)', 'enviarPaineisPorEmail')
    .addSeparator()
    .addItem('Validar consistência cadastro - Form', 'validarConsistencia')
    .addItem('Abrir pasta de painéis no drive', 'abrirPastaDePaineis')
    .addItem('Reiniciar pasta de painéis (pasta nova + limpar índice)', 'reiniciarPastaDePaineis')
    .addSeparator()
    .addItem('Limpar log de mensagens', 'limparLog')
    .addToUi();
}

// Atualizar os dados de um membro específico
function atualizarUmaPessoa() {
  var ui = SpreadsheetApp.getUi();
  var resposta = ui.prompt(
    'AD Fluxo - Atualizar painel',
    'Digite o nome da pessoa:',
    ui.ButtonSet.OK_CANCEL
  );
  if (resposta.getSelectedButton() !== ui.Button.OK) return;

  var nome = resposta.getResponseText().trim();
  if (!nome) return;

  try {
    log('=== Atualizar uma pessoa: "' + nome + '" ===');
    var dados             = lerDadosDosMembros();
    var dadosDoFormulario = lerRespostasDoFormulario();
    var painel            = calcularPainelDaPessoa(nome, dadosDoFormulario, dados);

    if (!painel) {
      ui.alert(
        'Não foi possível gerar o painel de "' + nome + '".\n\n' +
        'Pode ser porque a pessoa não está no Cadastro (planilha de Projetos e Equipes) ' +
        'ou porque não tem avaliações no Form. Veja a aba Log da planilha-índice para ' +
        'o motivo exato.'
      );
      return;
    }

    gravarPainel(painel);
    ui.alert('✅ Painel de "' + painel.pessoa + '" atualizado com sucesso!');
  } catch (e) {
    log('ERRO em atualizarUmaPessoa: ' + e.message, 'ERROR');
    ui.alert('Erro: ' + e.message);
  }
}

// Atualizar dados de todos os membros com ponto de salvamento automático.
// Funciona em duas pontas:
//   - Quando o humano clica no menu, mostra confirmação e inicia/retoma o lote.
//   - Quando o trigger time-based dispara continuarLote(), entra direto pulando o prompt.
function atualizarTodos() {
  var inicioDaExecucao = Date.now();
  var ui;
  try { ui = SpreadsheetApp.getUi(); } catch (e) { ui = null; } // sem UI quando vem do trigger

  try {
    // Lê cadastro e form uma única vez — passa pra dentro do loop
    var dados             = lerDadosDosMembros();
    var dadosDoFormulario = lerRespostasDoFormulario();

    // Lista todas as pessoas que aparecem no Form
    var todasAsPessoas = Object.keys(dadosDoFormulario.nomeOriginal).map(function(nomeNormalizado) {
      return dadosDoFormulario.nomeOriginal[nomeNormalizado];
    }).sort();

    // Inicia ponto de salvamento se não houver lote ativo, senão retoma
    if (!loteEstaAtivo()) {
      if (ui) {
        var confirmacao = ui.alert(
          'Criar ou atualizar paineis de TODOS?',
          'Vai gerar ou atualizar ' + todasAsPessoas.length + ' painéis. Pode demorar e vai pausar/retomar automaticamente se necessário.',
          ui.ButtonSet.YES_NO
        );
        if (confirmacao !== ui.Button.YES) return;
      }
      iniciarPontoDeSalvamento(todasAsPessoas.length);
    } else {
      log('Retomando lote existente.');
    }

    var pessoasJaProcessadas = obterPessoasJaProcessadas();
    var pessoasPendentes = todasAsPessoas.filter(function(nome) {
      return pessoasJaProcessadas.indexOf(nome) === -1;
    });

    log('Pendentes nesta execução: ' + pessoasPendentes.length + ' de ' + todasAsPessoas.length);
    // Mostra as 3 primeiras pendentes — ajuda a saber QUEM está sendo tentado
    log('Próximas pendentes: ' + pessoasPendentes.slice(0, 3).join(' | '));

    // Loop principal com checagem de tempo antes de cada pessoa
    for (var indiceDaPessoa = 0; indiceDaPessoa < pessoasPendentes.length; indiceDaPessoa++) {

      if (!aindaTemTempo(inicioDaExecucao)) {
        log('Tempo limite próximo. Pausando após ' + indiceDaPessoa + ' pessoas nesta execução.');
        agendarContinuacaoDoLote();
        return; // sai sem finalizar — trigger retoma em 1 minuto
      }

      var nome = pessoasPendentes[indiceDaPessoa];
      log('--- [' + (indiceDaPessoa + 1) + '/' + pessoasPendentes.length + '] Processando: "' + nome + '" ---');

      var painel;
      try {
        painel = calcularPainelDaPessoa(nome, dadosDoFormulario, dados);
      } catch (e) {
        // Erro inesperado no cálculo (não inclui "não está no Cadastro" —
        // esse caso devolve null e cai no if abaixo). Registra e tenta de
        // novo na próxima rodada.
        log('ERRO no cálculo de "' + nome + '": ' + e.message + ' — tentará de novo na próxima rodada.', 'ERROR');
        continue;
      }

      if (!painel) {
        // painel === null cobre dois casos: pessoa não está no Cadastro
        // (aviso detalhado já foi logado por calcularPainelDaPessoa), ou
        // não tem avaliações no Form. Em ambos, marca como processada pra
        // não travar o lote.
        marcarPessoaComoProcessada(nome);
        continue;
      }

      try {
        gravarPainel(painel);
        // Marca pelo nome usado na iteração (nome do Form), não pelo nome
        // do Cadastro — assim o filtro de "já processadas" funciona mesmo
        // quando o Cadastro tem grafia diferente.
        marcarPessoaComoProcessada(nome);
      } catch (e) {
        // Cota da IA esgotada: cancelar o lote inteiro. Não adianta tentar
        // mais ninguém porque vai falhar igual. O usuário precisa esperar
        // a cota voltar (ou trocar de chave/modelo) e rodar de novo.
        if (String(e.message).indexOf('RATE_LIMIT') === 0) {
          log('ABORTANDO LOTE — cota da IA esgotada. ' + e.message, 'ERROR');
          finalizarPontoDeSalvamento();
          if (ui) {
            ui.alert(
              'Cota da IA Gemini esgotada',
              e.message + '\n\nO lote foi cancelado. ' +
              'Quando a cota voltar (alguns minutos, ou amanhã se for limite diário), ' +
              'rode "Criar ou Atualizar paineis de TODOS" de novo — vai retomar do zero, mas ' +
              'quem já foi processado não será refeito porque painéis existentes são apenas atualizados.',
              ui.ButtonSet.OK
            );
          }
          return;
        }
        // Outros erros — log e tenta na próxima rodada
        log('ERRO em "' + nome + '" (resolvido como "' + (painel && painel.pessoa) + '"): ' + e.message + ' — tentará de novo na próxima rodada.', 'ERROR');
      }
    }

    // Se chegou aqui, terminou todo mundo
    var statusFinal = obterStatusDoLote();
    log('Lote concluído. Processadas: ' + statusFinal.processadas + ' / ' + statusFinal.total);
    finalizarPontoDeSalvamento();
    if (ui) ui.alert('✅ Pronto! ' + statusFinal.processadas + ' painéis atualizados. Veja a aba Log para detalhes.');

  } catch (erroGlobal) {
    // Erro fatal antes de entrar no loop (ex.: cadastro/Form indisponível,
    // PropertiesService cheio, trigger não pôde ser criado, etc.).
    // Não finaliza o ponto de salvamento — assim o estado fica preservado
    // pra você poder cancelar manualmente pelo menu.
    log('ERRO FATAL em atualizarTodos: ' + erroGlobal.message + '\n' + (erroGlobal.stack || ''), 'ERROR');
    if (ui) {
      ui.alert(
        'Erro ao rodar "Criar ou Atualizar TODOS"',
        erroGlobal.message + '\n\nVeja a aba Log da planilha-índice para o stack trace completo. ' +
        'Se quiser zerar o lote, use "Cancelar script…" no menu.',
        ui.ButtonSet.OK
      );
    }
    throw erroGlobal; // re-lança pro Apps Script logar também no painel de execuções
  }
}

// Cancela o lote em andamento e limpa o ponto de salvamento
function cancelarLote() {
  var ui           = SpreadsheetApp.getUi();
  var statusDoLote = obterStatusDoLote();

  if (!statusDoLote.ativo) {
    ui.alert('Nenhum lote ativo no momento.');
    return;
  }

  var resposta = ui.alert(
    'Cancelar lote em andamento?',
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

// Abre a pasta de painéis no Drive via modal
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

// Cria uma pasta nova de painéis no raiz do Drive, aponta o script pra ela e
// limpa as linhas de dados (L3+) das abas de coordenação da planilha-índice.
// A pasta antiga e os arquivos dentro dela NÃO são tocados — quem quiser
// limpa manualmente depois.
function reiniciarPastaDePaineis() {
  var ui = SpreadsheetApp.getUi();
  var propriedades = PropertiesService.getScriptProperties();

  // Aviso se houver lote em andamento — reiniciar no meio deixa o estado inconsistente
  if (loteEstaAtivo()) {
    var escolha = ui.alert(
      'Lote em andamento',
      'Há um lote "Atualizar TODOS" em andamento. Se reiniciar a pasta agora, ' +
      'o que ele tentar processar daqui pra frente vai pra pasta nova, mas as pessoas ' +
      'já marcadas como processadas não serão refeitas.\n\n' +
      'Quer CANCELAR o lote atual antes de reiniciar?',
      ui.ButtonSet.YES_NO_CANCEL
    );
    if (escolha === ui.Button.CANCEL) return;
    if (escolha === ui.Button.YES) finalizarPontoDeSalvamento();
  }

  // Mostra qual é a pasta atual no aviso (se ainda existir)
  var infoPastaAtual = '';
  var idPastaAtual = propriedades.getProperty('PASTA_PAINEIS_ID');
  if (idPastaAtual) {
    try {
      var pastaAtual = DriveApp.getFolderById(idPastaAtual);
      infoPastaAtual = '\n\nPasta atual: "' + pastaAtual.getName() + '" — continua existindo ' +
                       'no Drive (o script só deixa de usá-la). Mova/exclua manualmente quando quiser.';
    } catch (e) {
      infoPastaAtual = '\n\nO ID atual da pasta não está mais acessível no Drive.';
    }
  }

  // Pede nome (com sugestão que inclui data/hora pra diferenciar da antiga)
  var nomeSugerido = 'Painéis de Membros - AD ' + CICLO_ATUAL +
                     ' (' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH-mm') + ')';
  var respostaNome = ui.prompt(
    'Reiniciar pasta de painéis',
    'Cria uma pasta NOVA no raiz do seu Drive e limpa as linhas (L3+) das abas ' +
    COORDENACOES.join(', ') + ' da planilha-índice. Título e cabeçalho ficam intactos.' +
    infoPastaAtual + '\n\nNome da pasta nova (deixe em branco pra usar o sugerido):',
    ui.ButtonSet.OK_CANCEL
  );
  if (respostaNome.getSelectedButton() !== ui.Button.OK) return;

  var nomePastaNova = respostaNome.getResponseText().trim() || nomeSugerido;

  // Confirmação final
  var confirmacao = ui.alert(
    'Confirmar reinício',
    'Vai:\n' +
    '  1) Criar a pasta "' + nomePastaNova + '" no raiz do Meu Drive\n' +
    '  2) Apontar o script pra essa pasta nova\n' +
    '  3) Limpar as linhas (L3+) das abas ' + COORDENACOES.join(', ') + '\n\n' +
    'A pasta antiga e seus arquivos NÃO serão excluídos automaticamente. Continuar?',
    ui.ButtonSet.YES_NO
  );
  if (confirmacao !== ui.Button.YES) return;

  try {
    log('=== Reiniciando pasta de painéis ===');

    var pastaNova = DriveApp.createFolder(nomePastaNova);
    propriedades.setProperty('PASTA_PAINEIS_ID', pastaNova.getId());
    log('Pasta nova criada: "' + nomePastaNova + '" (' + pastaNova.getId() + '). PASTA_PAINEIS_ID atualizado.');

    var spreadsheet = SpreadsheetApp.openById(ID_INDICE);
    var abasLimpas = 0;
    COORDENACOES.forEach(function(coord) {
      var aba = spreadsheet.getSheetByName(coord);
      if (!aba) {
        log('AVISO: aba "' + coord + '" não encontrada na planilha-índice. Pulando.');
        return;
      }
      var ultimaLinha = aba.getLastRow();
      if (ultimaLinha >= 3) {
        aba.getRange(3, 1, ultimaLinha - 2, aba.getLastColumn()).clearContent();
      }
      abasLimpas++;
    });
    log('Linhas L3+ limpas em ' + abasLimpas + ' abas de coordenação.');

    ui.alert(
      '✅ Pasta reiniciada',
      'Pasta nova: "' + nomePastaNova + '"\n' +
      'Link: https://drive.google.com/drive/folders/' + pastaNova.getId() + '\n\n' +
      'Próximos painéis criados/atualizados vão pra essa pasta. ' +
      'A antiga pode ser movida pra lixeira manualmente quando quiser.',
      ui.ButtonSet.OK
    );
  } catch (e) {
    log('ERRO em reiniciarPastaDePaineis: ' + e.message, 'ERROR');
    ui.alert('Erro ao reiniciar pasta: ' + e.message);
  }
}

// Envia o link do painel por e-mail pra cada pessoa que tem e-mail preenchido
// na planilha-índice e ainda não recebeu o e-mail neste ciclo.
//
// Estrutura esperada das abas de coordenação:
//   L1 = título, L2 = cabeçalho, L3+ = dados
//   A=#  B=Nome  C=E-mail  D=Função  E=Link  F=Reunião Agendada
//   G=Reunião Realizada  H=Observações  I=Enviado em  (nova, criada se não existir)
//
// "Já enviado" = col I tem qualquer valor. Pra forçar reenvio, apague a célula.
function enviarPaineisPorEmail() {
  var ui;
  try { ui = SpreadsheetApp.getUi(); } catch (e) { ui = null; }

  if (ui) {
    var confirmacao = ui.alert(
      'Enviar painéis por e-mail?',
      'Vai varrer todas as abas de coordenação, encontrar linhas com e-mail preenchido ' +
      'que ainda não foram enviadas, e mandar o link do painel pra cada uma. ' +
      'Linhas com data em "Enviado em" são puladas.',
      ui.ButtonSet.YES_NO
    );
    if (confirmacao !== ui.Button.YES) return;
  }

  var COL_NOME        = 2;
  var COL_EMAIL       = 3;
  var COL_LINK        = 5;
  var COL_ENVIADO_EM  = 9;

  var quotaRestante = MailApp.getRemainingDailyQuota();
  log('Quota diária de e-mail restante antes de começar: ' + quotaRestante);

  var spreadsheet = SpreadsheetApp.openById(ID_INDICE);
  var totalEnviados = 0;
  var totalPulados  = 0;
  var totalErros    = 0;

  try {
    COORDENACOES.forEach(function(coord) {
      var aba = spreadsheet.getSheetByName(coord);
      if (!aba) {
        log('AVISO: aba "' + coord + '" não existe na planilha-índice. Pulando.', 'WARN');
        return;
      }

      // Garante o cabeçalho "Enviado em" na L2/col I (idempotente)
      var celulaCabecalho = aba.getRange(2, COL_ENVIADO_EM);
      if (!String(celulaCabecalho.getValue()).trim()) {
        celulaCabecalho.setValue('Enviado em').setFontWeight('bold');
      }

      var dados = aba.getDataRange().getValues();
      // Dados começam em L3 (índice 2)
      for (var i = 2; i < dados.length; i++) {
        var linha     = dados[i];
        var nome      = String(linha[COL_NOME  - 1] || '').trim();
        var email     = String(linha[COL_EMAIL - 1] || '').trim();
        var link      = String(linha[COL_LINK  - 1] || '').trim();
        var enviadoEm = linha[COL_ENVIADO_EM - 1];

        if (!nome || !email || !link) continue;
        if (enviadoEm) { totalPulados++; continue; }

        // Validação mínima — só checa se parece um e-mail
        if (email.indexOf('@') === -1 || email.indexOf('.') === -1) {
          log('AVISO: e-mail inválido em "' + coord + '" linha ' + (i + 1) + ': "' + email + '". Pulando.', 'WARN');
          continue;
        }

        if (MailApp.getRemainingDailyQuota() <= 0) {
          log('Quota diária de e-mail esgotada. Parando. Re-rode amanhã pra mandar o restante.', 'ERROR');
          throw new Error('QUOTA_ESGOTADA');
        }

        try {
          MailApp.sendEmail({
            to: email,
            subject: 'Seu painel de avaliação — ' + CICLO_ATUAL,
            body:
              'Olá, ' + nome + '!\n\n' +
              'Segue o link pro seu painel de avaliação do ciclo ' + CICLO_ATUAL + ':\n\n' +
              link + '\n\n' +
              'Qualquer dúvida, fale conosco.\n\n' +
              '.'
          });

          aba.getRange(i + 1, COL_ENVIADO_EM).setValue(new Date());
          SpreadsheetApp.flush();
          totalEnviados++;
          log('Painel enviado para "' + nome + '" (' + email + ') — aba "' + coord + '".');
        } catch (e) {
          totalErros++;
          log('ERRO ao enviar para "' + nome + '" (' + email + '): ' + e.message, 'ERROR');
        }
      }
    });
  } catch (e) {
    if (e.message !== 'QUOTA_ESGOTADA') throw e;
    // Quota esgotada: cai aqui, mas mostra resumo do que deu pra enviar
  }

  log('Envio concluído. Enviados: ' + totalEnviados + ', pulados (já enviados): ' + totalPulados + ', erros: ' + totalErros + '.');
  if (ui) {
    ui.alert(
      'Envio concluído',
      'Enviados: ' + totalEnviados + '\n' +
      'Já tinham sido enviados antes: ' + totalPulados + '\n' +
      'Erros: ' + totalErros + '\n\n' +
      'Veja a aba Log da planilha-índice pra detalhes.',
      ui.ButtonSet.OK
    );
  }
}


function limparLog(){
  var spreadsheet = SpreadsheetApp.openById(ID_INDICE)
  var abaDeLog = spreadsheet.getSheetByName(ABA_LOG)

  if(!abaDeLog) return

  abaDeLog.clearContents()
  abaDeLog.appendRow(['Data/Hora', 'Mensagem'])
  abaDeLog.getRange('A1:B1').setFontWeight('bold')
}
