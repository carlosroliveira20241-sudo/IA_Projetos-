---
title: "Tipos de Projeto QAB"
type: concept
track: research
origin_field: "gestão de projetos / química alimentar"
related_concepts: ["[[gestao-de-conhecimento-organizacional]]"]
tags: [qab, tipos-de-projeto, ev, df, mc, nc, acompanhamento]
created: 2026-06-09
updated: 2026-06-09
source_count: 1
status: draft
---

## Definição

A coordenação [[qab]] classifica seus projetos em quatro tipos, cada um com características de execução e acompanhamento distintas. A distinção mais relevante para gestão é entre **EV** e **DF**, pois implicam fluxos de trabalho completamente diferentes.

## Tipos

### EV — Estudo de Viabilidade
Projeto de análise e pesquisa, entregável exclusivamente textual (relatório). O acompanhamento é feito verificando se cada seção do relatório foi escrita. Rastreável com um Kanban simples de seções (introdução, objetivo, análise, conclusão). Fluxo mais simples e previsível.

### DF — Desenvolvimento de Fórmula
Projeto laboratorial. Combina fase de estudo teórico (similar ao EV) com visitas ao laboratório onde se testam formulações. Cada visita gera um registro com: formulação usada, alterações feitas, processamento, conclusões, tarefas pós-visita e fotos. Requer acompanhamento em dois níveis: o relatório (seções) e o laboratório (visitas e formulações). Tem risco operacional maior: amostras sem rótulo ou sem data são inválidas para o cliente.

### MC — Mapeamento de Componentes
Projeto de relatório com visita eventual. Estrutura similar ao EV com algum componente laboratorial. Não detalhado na fonte.

### NC — Neutralização de Carbono
Projeto ambiental, recorrente com cliente fidelizado (contrato anual). Simples de executar; não tem dores de acompanhamento relevantes. "Só um Kanban e estamos."

## Aplicações

A distinção EV/DF é diretamente relevante para o design do [[impulcce]]: os dois tipos precisariam de Kanbans separados e com estruturas diferentes. Um Kanban único não serviria bem para ambos.

O DF, por causa da planilha de registro de formulações (altamente específica), foi identificado como candidato a **integração por link** com a planilha existente — não a recriação dentro do sistema.

## Conceitos relacionados

- [[gestao-de-conhecimento-organizacional]] — o histórico de lições aprendidas por componente/ingrediente é especialmente relevante para projetos DF e MC

## Fontes referentes

- [[call-qab-requisitos-impulcce]] — fonte primária que descreve os quatro tipos e detalha as diferenças de acompanhamento entre EV e DF
