// =============================================================
// IA.gs — Geração dos textos de feedback via Gemini
// Recebe o objeto `painel` (de calcularPainelDaPessoa) e devolve
// os textos por competência + síntese. NÃO escreve na planilha.
// =============================================================

/*
 * Gera os textos de feedback de um membro usando o Gemini.
 *
 * @param {Object} painel — objeto retornado por calcularPainelDaPessoa()
 * @returns {Object} { textosPorCompetencia: { 'Disciplina': '...', ... }, sintese: '...' }
 *
 * Lança erro se a API falhar ou devolver algo inválido — assim o
 * gravarPainel não grava o painel incompleto e o atualizarTodos
 * registra o erro daquela pessoa.
 */
function gerarTextosIA(painel) {
  var ehGerente    = painel.funcao === 'Gerente';
  var competencias = ehGerente ? COMPETENCIAS_GERENTE : COMPETENCIAS_CONSULTOR;

  // ── Monta o bloco de notas por competência
  var notasTexto = competencias.map(function(nomeCompetencia) {
    var media = painel.medias[nomeCompetencia];
    return '- ' + nomeCompetencia + ': ' + (media !== null ? media : 'sem nota');
  }).join('\n');

  // ── Monta o bloco de feedbacks escritos
  var feedbacksTexto = painel.feedbacks.length > 0
    ? painel.feedbacks.map(function(f, i) { return (i + 1) + '. ' + f; }).join('\n')
    : 'Nenhum feedback escrito recebido.';

  // ── Monta a estrutura JSON esperada (uma chave por competência)
  var estruturaCompetencias = competencias.map(function(nomeCompetencia) {
    return '    "' + nomeCompetencia + '": "..."';
  }).join(',\n');

  // ── Monta o prompt
  var prompt =
    'Você é um especialista em avaliação de desempenho de membros júnior de uma empresa de consultoria de engenharia chamada Fluxo.\n\n' +
    'Analise os dados abaixo e gere um feedback profissional, construtivo e personalizado para ' +
    painel.pessoa + ' (' + painel.funcao + '), da coordenação ' + painel.coordenacao + '.\n\n' +
    'NOTAS POR COMPETÊNCIA (escala 1 a 4 — use apenas como apoio quantitativo):\n' + notasTexto + '\n\n' +
    'FEEDBACKS ESCRITOS RECEBIDOS DOS COLEGAS (esta é a evidência PRINCIPAL — baseie-se neles):\n' + feedbacksTexto + '\n\n' +
    'INSTRUÇÕES IMPORTANTES:\n' +
    '- Os FEEDBACKS ESCRITOS são a base principal da sua análise. A nota é só um complemento.\n' +
    '- TOM GENTIL E ACOLHEDOR: escreva como alguém experiente dando um feedback difícil a uma pessoa que pode estar fragilizada. O objetivo é que ela consiga RECEBER a mensagem e se sentir capaz de evoluir, nunca atacada ou humilhada.\n' +
    '- NUNCA reproduza, cite ou parafraseie ofensas, exageros, ironias ou desabafos emocionais dos colegas. Extraia apenas o CONTEÚDO CONSTRUTIVO (o que precisa melhorar) e reescreva com cuidado e respeito.\n' +
    '- Exemplo: se um colega escreveu "é a pior pessoa em organização que já vi, quase perdemos um cliente por causa dela", você NÃO repete isso. Reescreva como algo do tipo: "A organização aparece como o principal ponto de atenção neste ciclo. Houve momentos em que a equipe sentiu impacto na rotina e na relação com clientes, o que mostra como esse desenvolvimento pode fazer diferença. Com algumas estratégias de planejamento, há bastante espaço para evoluir aqui."\n' +
    '- PODE mencionar o impacto percebido pela equipe ou clientes (não omita), mas sempre de forma factual e suave, focando na situação e não na culpa da pessoa.\n' +
    '- Para pontos fracos, comece reconhecendo algo (esforço, potencial, contexto) antes de apontar a melhoria, e termine com um caminho de evolução. Seja honesto sobre o problema, mas o enquadramento deve ser sempre de cuidado e encorajamento.\n' +
    '- Quanto mais negativo for o conteúdo dos feedbacks, MAIS cuidado e gentileza no tom (sem esconder o que precisa melhorar).\n' +
    '- Ao comentar cada competência, conecte-a ao conteúdo dos feedbacks (já reformulado), quando houver algo relevante.\n' +
    '- Se NENHUM feedback se aplica a uma competência, comente com base na nota, deixando claro que é uma leitura quantitativa.\n' +
    '- NÃO invente elogios ou críticas que não estejam ancorados nos feedbacks ou nas notas.\n' +
    '- Escreva de 2 a 4 frases por competência, em tom profissional, gentil e encorajador.\n' +
    '- Ao final, escreva uma síntese geral de 3 a 5 frases, equilibrando os pontos fortes e os de desenvolvimento, sempre de forma construtiva e acolhedora.\n' +
    '- Responda APENAS em JSON válido, sem markdown, no formato:\n\n' +
    '{\n' +
    '  "competencias": {\n' +
    estruturaCompetencias + '\n' +
    '  },\n' +
    '  "sintese": "..."\n' +
    '}';

  // DEBUG — mostra o prompt completo enviado à IA
  Logger.log('===== PROMPT COMPLETO =====');
  Logger.log(prompt);

  // ── Chama a API
  var resultadoBruto = chamarGeminiAPI(prompt);

  // ── Valida e organiza o retorno
  if (!resultadoBruto.competencias || !resultadoBruto.sintese) {
    throw new Error('IA devolveu JSON sem os campos esperados (competencias/sintese).');
  }

  var textosPorCompetencia = {};
  competencias.forEach(function(nomeCompetencia) {
    var texto = resultadoBruto.competencias[nomeCompetencia];
    if (!texto || !String(texto).trim()) {
      throw new Error('IA não gerou texto para a competência "' + nomeCompetencia + '".');
    }
    textosPorCompetencia[nomeCompetencia] = String(texto).trim();
  });

  return {
    textosPorCompetencia: textosPorCompetencia,
    sintese: String(resultadoBruto.sintese).trim()
  };
}

/*
 * Faz a chamada HTTP ao Gemini e devolve o JSON já parseado.
 * Tenta novamente automaticamente em caso de erro temporário (503/429).
 *
 * @param {string} prompt — texto do prompt
 * @returns {Object} JSON parseado da resposta do modelo
 */
function chamarGeminiAPI(prompt) {
  var url = 'https://generativelanguage.googleapis.com/v1beta/models/' +
            MODELO_GEMINI + ':generateContent?key=' + GEMINI_API_KEY;

  var payload = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 8192,
      responseMimeType: 'application/json'
    }
  };

  var opcoes = {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  var maxTentativas503 = 4;     // 503 = sobrecarga do servidor — vale tentar várias vezes
  var corpoCru = '';
  var codigoHttp = 0;
  var tentativa503 = 0;

  // Loop simples — sai por break em sucesso, ou por throw em falha definitiva.
  while (true) {
    var resposta = UrlFetchApp.fetch(url, opcoes);
    codigoHttp   = resposta.getResponseCode();
    corpoCru     = resposta.getContentText();

    if (codigoHttp === 200) break;

    // 429 = rate limit. A janela de cota por minuto do Gemini é de 60s,
    // então esperamos 35s uma vez. Se persistir, é cota DIÁRIA esgotada
    // (não adianta esperar mais — lance erro tipado pra atualizarTodos
    // abortar o lote inteiro em vez de retry infinito).
    if (codigoHttp === 429) {
      // Marca a chamada como "rate-limited" pra atualizarTodos detectar
      log('IA HTTP 429 (rate limit). Aguardando 35s para janela de cota resetar...');
      Utilities.sleep(35000);
      var respostaRetry = UrlFetchApp.fetch(url, opcoes);
      codigoHttp = respostaRetry.getResponseCode();
      corpoCru   = respostaRetry.getContentText();
      if (codigoHttp === 200) break;
      // Ainda 429 — provável cota diária. Aborta com erro RATE_LIMIT.
      throw new Error('RATE_LIMIT: cota da API Gemini esgotada (HTTP 429 mesmo após esperar). ' +
                      'Pode ser limite por minuto (espere uns minutos) ou cota diária ' +
                      '(1500 chamadas/dia no free tier do gemini-2.5-flash-lite). ' +
                      'Verifique em https://ai.google.dev/gemini-api/docs/rate-limits e tente mais tarde.');
    }

    // 503 = sobrecarga temporária do Gemini. Backoff exponencial curto.
    if (codigoHttp === 503 && tentativa503 < maxTentativas503) {
      tentativa503++;
      var esperaMs = tentativa503 * 8000;
      log('IA HTTP 503 (tentativa ' + tentativa503 + '/' + maxTentativas503 + '). Aguardando ' + (esperaMs / 1000) + 's...');
      Utilities.sleep(esperaMs);
      continue;
    }

    // Outros HTTPs ou 503 exaurido — desiste.
    throw new Error('API Gemini retornou HTTP ' + codigoHttp + ': ' + corpoCru);
  }

  var json = JSON.parse(corpoCru);

  if (!json.candidates || json.candidates.length === 0) {
    var motivo = (json.promptFeedback && json.promptFeedback.blockReason) || 'desconhecido';
    throw new Error('IA não retornou candidatos. Motivo: ' + motivo);
  }

  var texto = json.candidates[0].content &&
              json.candidates[0].content.parts &&
              json.candidates[0].content.parts[0].text;

  if (!texto) {
    var finishReason = json.candidates[0].finishReason || 'desconhecido';
    throw new Error('IA devolveu texto vazio. finishReason: ' + finishReason);
  }

  var limpo = String(texto).replace(/```json|```/g, '').trim();

  try {
    return JSON.parse(limpo);
  } catch (e) {
    throw new Error('IA devolveu JSON inválido: ' + limpo.substring(0, 200));
  }
}
