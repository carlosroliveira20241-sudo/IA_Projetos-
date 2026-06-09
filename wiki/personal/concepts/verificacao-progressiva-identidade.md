---
title: "Verificação Progressiva de Identidade"
type: concept
track: personal
origin_field: "design de produto / segurança digital"
related_concepts: ["[[micro-encontros-irl]]"]
tags: [kyc, identidade, serpro, datavalid, lgpd, onboarding, seguranca]
created: 2026-06-09
updated: 2026-06-09
source_count: 1
status: draft
---

## Definição

Verificação progressiva de identidade (Progressive KYC) é o padrão de design em que a coleta de dados sensíveis de identidade ocorre de forma escalonada, ativada apenas no momento em que o usuário precisa de acesso a uma funcionalidade de alto risco — não no cadastro inicial.

No contexto do [[luau]]: o usuário acessa o app com apenas telefone (OTP SMS) + primeiro nome. A verificação de CPF (via API SERPRO) e biometria facial (via Datavalid Liveness Passivo) só é exigida quando o usuário tenta confirmar presença em um encontro. O microcopy é transparente: "Para manter o Luau 100% seguro, validamos sua identidade em 2 minutos."

## Origem

Popularizado por fintechs e apps de mobilidade (Uber, Tinder) que precisam equilibrar conversão inicial alta com compliance de identidade. No contexto brasileiro, a disponibilidade de APIs governamentais (SERPRO) viabilizou verificação contra bases oficiais — não apenas auto-declaração.

## Variações e debates

> [!warning] Risco Crítico
> A dependência exclusiva das APIs do SERPRO (Consulta CPF + Datavalid) cria um ponto único de falha. Instabilidade ou indisponibilidade da SERPRO bloqueia 100% dos novos RSVPs. Um plano de fallback (verificação manual, fila de espera, retry com expiração) é necessário antes de qualquer lançamento.

> [!warning] Risco Legal — LGPD
> Biometria facial é dado pessoal sensível de categoria especial sob a LGPD (Art. 11). Exige: DPO (encarregado de dados), Relatório de Impacto à Proteção de Dados (RIPD), consentimento específico e destacado, e base legal clara. "Avisar que criptografa" não é suficiente — há obrigações formais.

> [!warning] Risco Legal — Blacklist Biométrica Permanente
> Banimento irrevogável com retenção permanente do FaceVector pode conflitar com o direito de exclusão de dados da LGPD (Art. 18, VI). Precisaria de parecer jurídico para ser implementado como descrito.

## Aplicações

No Luau, o liveness passivo (sem gestos faciais) foi escolhido especificamente para contexto de uso em praia com sol forte — testes indicaram que gestos faciais (piscar, sorrir) criam atrito intolerável nesse ambiente.

## Conceitos relacionados

- [[micro-encontros-irl]] — contexto de uso que justifica o nível elevado de verificação de identidade

## Fontes referentes

- [[luau-relatorio-estrategico]] — descreve a arquitetura completa de verificação e as APIs envolvidas
