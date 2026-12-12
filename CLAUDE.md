# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Estado atual

O app está em `index.html` (estilos inline com tokens em `:root`, sem Tailwind). As regras clínicas (`SCHEMES`, `classifyPA`, `turnoOf`, `turnDay`) têm self-check: `node tests/clinical.test.mjs`. Validação visual: `node ~/.claude/skills/hallmark/scripts/sloplint.mjs index.html --scope app` e `/impeccable audit`. Respostas e textos de UI em português (pt-BR).

## Arquitetura prevista (da especificação em `docs/`)

- **App 100% estático em um único `index.html`**, publicado no GitHub Pages (branch `main`, pasta raiz). Sem backend, sem build, sem cadastro. Para rodar localmente, sirva o arquivo (por exemplo `python3 -m http.server`). O OAuth do Google exige origem HTTP(S), não `file://`.
- **Dependências só por CDN:** Chart.js, jsPDF + jsPDF-AutoTable, LZ-String. O Google Identity Services é carregado sob demanda.
- **Dados em `localStorage`**, por perfil. Cada perfil tem uma data de nascimento, e a idade calculada dela decide quais padrões clínicos se aplicam. Sem data de nascimento, o padrão é Adulto 18–64 (SBC 2025) e aparece um banner pedindo o preenchimento.
- **Classificação por idade** (pediatria <13 anos como triagem aproximada, adolescente, adulto, idoso 65–79, idoso ≥80) alimenta quatro pontos que precisam ficar consistentes entre si: badges de PA/BPM na tabela, linhas de referência tracejadas do gráfico, opções do filtro "Faixa de Pressão" e o texto do relatório em PDF. As tabelas de limites ficam em `docs/…md`. Ao mudar um limite, atualize a fonte única e a documentação.
- **FC máxima** = 220 − idade. A zona alvo (50–85%) só vale para maiores de 13 anos.
- **Turnos:** Manhã 05h–11h59, Tarde 12h–17h59, Noite 18h–04h59. A Noite atravessa a meia-noite, então não compare só a hora com `>=`/`<=`.
- **Exportação e compartilhamento** partem do mesmo conjunto filtrado: PDF, CSV (UTF-8 com BOM, para o Excel), resumo para WhatsApp, backup/restauração em JSON (inclui a data de nascimento) e o link somente leitura `#share=<LZ-String>`, que leva os dados filtrados e a data de nascimento na própria URL.
- **Google Drive** tem dois caminhos: Web Share API (sem configuração) e upload OAuth 2.0 com escopo `drive.file` e um Client ID informado pelo usuário no modal. Nunca embuta um Client ID no código.

## Convenções

- A ferramenta é de registro pessoal e não substitui avaliação médica. Mantenha o aviso nos relatórios e na UI.
- Fontes clínicas citadas: SBC 2025, CONITEC/MS, AHA, NIH/NCBI. Não invente limites clínicos fora delas.
