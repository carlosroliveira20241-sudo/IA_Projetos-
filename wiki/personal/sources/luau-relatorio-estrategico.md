---
title: "Luau — Relatório Estratégico e Arquitetura de Produto"
type: source
track: personal
source_type: other
source_path: "Luau/ideias.txt"
author: "Gerado por LLM a partir de prompt do autor"
date_published: 2026-06-09
tags: [luau, produto, startup, rio-de-janeiro, seguranca, kyc, irl]
created: 2026-06-09
updated: 2026-06-09
source_count: 1
status: draft
---

## Metadados

| Campo | Valor |
|-------|-------|
| Autor | Gerado por LLM (GPT/outro) a pedido do autor |
| Data | 2026-06-09 |
| Tipo | Relatório estratégico de produto |
| Caminho local | `Luau/ideias.txt` |

## Resumo executivo

Documento estratégico completo para o [[luau]], app de micro-encontros ao ar livre no Rio de Janeiro. Cobre análise competitiva, arquitetura de segurança, compliance legal, personas, jornada do usuário, blueprint técnico e modelo de negócio.

A proposta central: converter a fricção crônica do "vamos marcar" do WhatsApp em encontros reais na praia, com segurança garantida por verificação de identidade governamental (CPF via SERPRO + biometria via Datavalid) e limite estrito de 2–12 participantes por evento — escolha que simultaneamente isenta o app de alvarás municipais e preserva a qualidade de conexão.

## Pontos-chave

- Limite 2–12 participantes: isenta de alvará transitório (Guia de Licenciamento da Prefeitura do Rio); enquadra o encontro como reunião informal espontânea.
- Decreto Rio nº 56160 (27/05/2025): proíbe som amplificado na areia → app proíbe caixas de som nativamente.
- [[verificacao-progressiva-identidade]]: CPF (SERPRO) + liveness passivo (Datavalid) exigidos apenas no momento do RSVP, não no cadastro.
- FaceVector em blacklist: impede reingresso de banidos mesmo com novo CPF.
- "Anjo da Guarda": feature contextual ativa apenas no dia do evento enquanto o usuário está a caminho — rastreamento + botão de pânico + safety check automático.
- TOTP offline check-in: QR Code baseado em relógio interno, funciona sem internet na praia.
- Chat efêmero (24h) + opt-in duplo para DMs privadas pós-evento.
- Score de Confiança: $S_t = w_1 \cdot R_p + w_2 \cdot A_s$ (peer rating + taxa de assiduidade).
- Modelo B2B: quiosques licenciados como "Fogueiras Patrocinadas" + ativações de marca (Red Bull, Corona, YoPRO).

## Citações notáveis

> "A única plataforma onde a identidade virtual é inequivocamente garantida no mundo real." (posicionamento de marketing proposto)

> "O Luau redefine o conceito de encontros sociais ao ar livre no Brasil, provando que a verdadeira inovação em software social não está na escala de multidões barulhentas e caóticas, mas sim no controle de micro-grupos seguros."

## Conexões

- [[luau]] — app cujo blueprint estratégico esta fonte descreve
- [[verificacao-progressiva-identidade]] — conceito central da arquitetura de segurança
- [[micro-encontros-irl]] — problema-raiz que o produto resolve

## Perguntas em aberto

- O artigo exato do Guia de Licenciamento que garante isenção para reuniões < 12 pessoas foi verificado por advogado?
- Os pesos w1 e w2 do Score de Confiança — como serão calibrados sem dados reais iniciais?
- A SERPRO tem SLA aceitável para um app de uso real-time? Qual o plano de fallback se a API cair?
- O modelo B2B com quiosques é viável para MVP ou é fase 2+?
