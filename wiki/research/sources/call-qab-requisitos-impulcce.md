---
title: "Call: Levantamento de Requisitos QAB para o Impulcce"
type: source
track: research
source_type: transcript
source_path: "transcricao/transcricao.txt"
author: "Participantes de QAB (Fraga, Eric) e CCE"
date_published: 2026-06-09
tags: [impulcce, qab, cce, requisitos, gestao-de-projetos, levantamento-de-requisitos]
created: 2026-06-09
updated: 2026-06-09
source_count: 1
status: draft
---

## Metadados

| Campo | Valor |
|-------|-------|
| Autor | Participantes de QAB (Fraga, Eric) e CCE |
| Publicado em | Reunião interna |
| Data | 2026-06-09 |
| Tipo | Transcrição de call |
| Caminho local | `transcricao/transcricao.txt` |

## Resumo executivo

Call de levantamento de requisitos conduzida pela equipe do [[impulcce]] (coordenação [[cce]]) com membros da coordenação [[qab]]. O objetivo foi entender o fluxo de trabalho de gestão de projetos da QAB — desde a precificação até o acompanhamento de execução — para mapear onde o sistema pode ajudar.

A call revelou uma coordenação que funciona apesar de suas ferramentas, não graças a elas. Cada gerente criou soluções paralelas pessoais (planilhas próprias, cronogramas detalhados) para compensar a rigidez da planilha oficial de precificação e a ausência de subetapas padronizadas. O conhecimento operacional acumula na cabeça dos gerentes e se perde quando eles saem.

A visão consensual ao final da call é que o Impulcce não deve substituir as planilhas existentes, mas servir como **centralizador**: tracking de tarefas, atribuição de responsáveis, busca em histórico, e integração por link/API com as planilhas que já funcionam.

## Pontos-chave

- A planilha de precificação é criada pelo Comercial; as etapas de faturamento são **imutáveis** e o valor é dividido igualmente entre elas, independente da dificuldade de cada uma.
- Gerentes dão feedback na precificação mas **não alteram a planilha diretamente** — há uma defasagem entre o que foi discutido e o que está registrado.
- Dois tipos principais de projeto têm necessidades de acompanhamento distintas: **EV** (só relatório) e **DF** (relatório + visitas laboratoriais com registro de formulações). Ver [[tipos-de-projeto-qab]].
- Gerentes Vitor e Renato criaram cronogramas detalhados próprios para suprir a falta de subetapas — soluções funcionais mas **não replicáveis entre gestões**.
- Um **checklist de requisitos mínimos** para visitas DF é demanda prioritária: amostras já foram invalidadas por falta de rótulo (data, formulação).
- A [[gestao-de-conhecimento-organizacional]] é dor reconhecida como prioritária: o "pod" (sistema atual de históricos) é difícil de buscar, e conhecimento sobre componentes/ingredientes se perde entre projetos.
- Integração com Google Sheets via link ou leitura de campos é viável e preferível a recriar as planilhas dentro do sistema.
- A planilha de registro do DF (formulações por visita) **não deve ser migrada** para o sistema — é funcional e muito específica; o ideal é só anexar o link.

## Citações notáveis

> "É o pior sistema do universo. [...] você vai faturar o mesmo que esse entregável de 24 dias úteis que foram horas de pesquisa. Não faz sentido nenhum." (Fraga, sobre divisão igualitária de valor entre etapas)

> "Você conseguir ter essas informações dentro do sistema é mais fácil para eles conseguirem trazer isso de forma visual [...] por questão de dados eu acho que é mais importante." (sobre gestão de conhecimento por componente)

> "Se o Renato sair? [...] Ele vai ter facilidade pra manipular essas planilhas igual o Renato tinha? [...] É a cara de coisa que não dura muito tempo." (sobre risco de soluções não institucionalizadas)

> "O principal objetivo da plataforma de gestão é simplificar as coisas para vocês e vocês terem um tracking de tempo e de quem está fazendo qual tarefa. Passando disso, eu acho que já perde o propósito." (Eric, sobre escopo do sistema)

## Conexões

- [[impulcce]] — sistema cujos requisitos estão sendo levantados nesta call
- [[qab]] — coordenação entrevistada; fonte primária dos requisitos
- [[cce]] — equipe condutora da entrevista e desenvolvedora do Impulcce
- [[tipos-de-projeto-qab]] — distinção EV/DF/MC/NC é central para entender as necessidades de acompanhamento
- [[gestao-de-conhecimento-organizacional]] — dor identificada como prioritária; históricos difíceis de buscar

## Perguntas em aberto

- Outras coordenações (além de QAB e CCE) terão requisitos similares ou divergentes para o Impulcce?
- Como seria a integração técnica entre o Impulcce e planilhas Google Sheets? Qual o nível de leitura de campos viável?
- O requisito de subetapas padronizadas é configurável por projeto ou fixo por tipo de projeto?
- Qual é a prioridade relativa entre os 7 requisitos identificados — o que entra no MVP?
- A planilha central do Renato (que unifica EV + DF) chegou a ser compartilhada? É replicável como template de partida?
