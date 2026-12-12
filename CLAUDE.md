# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Comandos

- `npm run dev`: servidor local (Vite). O OAuth do Google exige origem HTTP(S), não `file://`.
- `npm run build`: `tsc --noEmit` e build em `dist/`.
- `npm test`: Vitest (regras clínicas, turnos, filtros, migração de dados, backup, link e formatos de data).
- `npm run lint`: ESLint com type-check e `@typescript-eslint/no-deprecated: error`. Não use APIs depreciadas.
- Validação visual: `node ~/.claude/skills/hallmark/scripts/sloplint.mjs src/shared/styles/*.css --scope app` e `/impeccable audit`.

Respostas em português (pt-BR).

## Arquitetura

- **React 19 + TypeScript + Vite**, estático, publicado no GitHub Pages por GitHub Actions (`.github/workflows/deploy.yml`, push em `main`; em Settings > Pages, Source = GitHub Actions). Sem backend, sem cadastro. `base: './'`.
- **Pastas:** `src/app` (store, rotas, layout), `src/pages` (uma por rota), `src/features/<funcionalidade>` (componentes e `lib/` próprios), `src/shared` (`lib` com as regras puras, `ui`, `styles`, `i18n`). Alias `@/` aponta para `src/`.
- **Rotas por hash:** `/`, `/historico`, `/exportar`, `/relatorio?d=<LZ-String>` (somente leitura, sem gráficos; `/compartilhado?d=` antigo continua abrindo). Os filtros vivem na query string e passam entre Histórico e Exportar.
- **Idiomas:** `src/shared/i18n`, dicionários tipados em `messages/` (pt-BR é a fonte do tipo `Messages`; en e es precisam ter as mesmas chaves). Datas e horas sempre via `fmt` (`Intl`), nunca montadas à mão. Código fora do React recebe `{ t, f }` por parâmetro.
- **Dados em IndexedDB** (`CuidadoTodoDiaDB`, migrados de `cardiolog:v1`, com fallback em `localStorage`), por perfil, com chaves neutras de idioma (`left`, `sitting`, `calm`...). Valores em português da primeira versão são convertidos na leitura (`LEGACY` em `readings.ts`). Entrada não confiável (backup, link) é `unknown` e passa por `cleanProfile`.
- **Regras clínicas** em `src/shared/lib/clinical.ts`, só com chaves e números; os textos ficam nos dicionários. A idade (data de nascimento) escolhe o esquema; sem data, Adulto 18–64 (SBC 2025) com banner. O esquema alimenta badges, linhas do gráfico, filtro "Faixa de Pressão" e o PDF.
- **Série de medições:** "Registrar medição" guia a técnica (SBC 2025, Fig. 3.1) e oferece 1 ou 3 medições. Em `Reading.series`, `sys`/`dia`/`bpm` são a **média das duas últimas** (Quadro 3.1), recalculada em `cleanRecord`; diferença > 10 mmHg pede uma medida a mais.
- **Classificação:** usa as faixas de consultório como referência; a nota `ref.homeNote` lembra o limiar domiciliar da SBC (≥ 130/80). Nunca escreva texto de diagnóstico ou de conduta (ver `docs/plano-melhorias-clinicas.md`, regras transversais).
- **Nome:** Cuidado Todo Dia (slogan "Meu cuidado, minha vida"), antes CardioLog. As chaves do `localStorage` continuam `cardiolog:*` de propósito: trocá-las apaga os dados de quem já usa.
- **Períodos longos (até 10 anos):** gráficos com médias semanais/mensais (`chartUnit`, `bucketAverages`), PDF em lotes com progresso e cancelamento, tabela do Histórico paginada. Teste de desempenho em `exports.perf.test.ts`.
- **MRPA** (`src/shared/lib/mrpa.ts`, Diretriz de Medidas da PA 2023, Parte 4): `Profile.mrpa = { start, days }`, dia 0 fora; manhã 05h–11h59 e noite 17h–04h59; mínimo 14/15/18 válidas; exclui discrepantes. O relatório cita a referência ≥ 130/80 e a ressalva do médico assistente, sem conclusão. Escondido abaixo de 13 anos.
- **Medicamentos** (`Profile.meds`, `shared/lib/meds.ts`): texto copiado da receita; sem banco de remédios nem sugestão de dose. `dosesOn` decide as doses do dia (notificação, agenda, adesão). Vão no backup e nos PDFs, **não** no link compartilhado.
- **Agenda** (`features/reminders/lib/ics.ts`): `.ics` com horário flutuante e UID estável; o nome do remédio só vai se a pessoa marcar.
- **Glicemia** (`shared/lib/glucose.ts`, SBD Ed. 2026): hipoglicemia em qualquer perfil; sem diagnóstico, só o jejum tem referência (os cortes 140/200 de 2 h são do TTGO, nunca de refeição); em tratamento, metas da Tabela 1 por grupo. Nunca escreva conduta ("regra dos 15").
- **Peso e IMC** (`shared/lib/anthro.ts`, SISVAN/MS): adulto 20–59, idoso ≥ 60 (≤ 22 / > 22 e < 27 / ≥ 27), sem classificação abaixo de 20 anos.
- **FC máxima** = 220 − idade; zona alvo (50–85%) só acima de 13 anos.
- **Integridade** (`shared/lib/integrity.ts`, `signing.ts`): SHA-256 encadeado por categoria, assinado em segundo plano pela store. Não é assinatura digital; a UI diz isso. Registros não se editam nem se excluem: são anulados com motivo (`Profile.annulled`), saem das médias e continuam na cadeia.
- **Turnos:** Manhã 05h–11h59, Tarde 12h–17h59, Noite 18h–04h59. A Noite atravessa a meia-noite (`turnDay`).
- **Exportações** partem do mesmo conjunto filtrado: PDF, CSV (UTF-8 com BOM), WhatsApp, link somente leitura; backup JSON é o perfil inteiro.
- **Google Drive:** botão "Conectar ao Google" (OAuth, escopo `drive.file`) com o Client ID do site, lido de `VITE_GOOGLE_CLIENT_ID` no build (variável `GOOGLE_CLIENT_ID` do GitHub Actions; localmente em `.env.local`). Nunca escreva o Client ID no código-fonte. Sem a variável, o envio direto some e fica só o compartilhamento do aparelho (Web Share API).

## Convenções

- Ferramenta de registro pessoal, não substitui avaliação médica. Mantenha o aviso nos relatórios e na UI, nos três idiomas.
- Fontes clínicas: SBC 2025, CONITEC/MS, AHA, NIH/NCBI. Ao mudar um limite, atualize `clinical.ts`, os textos dos três dicionários e a documentação em `docs/`.
