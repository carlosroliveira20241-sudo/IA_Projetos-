---
title: "Luau"
type: entity
track: personal
entity_type: product
aliases: ["Luau", "app Luau"]
tags: [luau, produto, startup, rio-de-janeiro, praia, irl]
created: 2026-06-09
updated: 2026-06-09
source_count: 2
status: draft
---

## Resumo

Luau é um app de [[micro-encontros-irl]] ao ar livre no Rio de Janeiro, focado em praias. Resolve o problema de converter a intenção social ("vamos marcar") em encontros reais, com segurança garantida por verificação de identidade governamental. Estágio atual: **ideia documentada** (estudo pessoal do autor — não há desenvolvimento ativo).

## Contexto

O conceito surgiu da observação de que grupos de WhatsApp raramente convertem combinados em encontros reais. O Luau foca em nicho específico (praia/estilo de vida ao ar livre, Rio de Janeiro) e usa o limite de 2–12 participantes por encontro como decisão simultânea de produto, legal (isenção de alvará) e qualidade de conexão.

**Mercado:** exclusivamente Rio de Janeiro na concepção inicial. O compliance carioca (Decreto Rio nº 56160, guia de alvarás) foi estudado especificamente para este contexto e não generaliza diretamente para outras cidades.

## Módulos principais

| Módulo | Descrição |
|--------|-----------|
| Onboarding progressivo | Cadastro em 2 fases; [[verificacao-progressiva-identidade]] ativada só no RSVP |
| Motor de geolocalização | Mapa com fogueiras; localização exata bloqueada até aprovação do anfitrião |
| Feed social | Posts "Luau" (card com RSVP) + posts comuns (FOMO) |
| Chat efêmero | Grupo de 12, destruído 24h após evento; DMs por opt-in duplo pós-avaliação |
| Reputação | Score de Confiança bidirecional + penalidades por no-show + banimento biométrico |

**Feature de segurança contextual:** "Anjo da Guarda" — ativa no dia do evento enquanto o usuário está a caminho; rastreamento + botão de pânico + safety check automático.

**Check-in:** QR Code TOTP offline (funciona sem internet na praia).

## Relações

- Estudo pessoal de: autor da wiki
- Conceito central: [[micro-encontros-irl]]
- Segurança: [[verificacao-progressiva-identidade]]
- Mercado de referência: Rio de Janeiro (Zona Sul, praias)

## Fontes referentes

- [[luau-relatorio-estrategico]] — blueprint estratégico completo: análise competitiva, arquitetura, personas, jornada, modelo de negócio
- [[luau-backlog-pqa]] — setup de refinamento de backlog com dupla PO/QA
