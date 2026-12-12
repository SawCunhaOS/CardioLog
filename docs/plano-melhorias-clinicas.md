# Plano: Cuidado Todo Dia, nova marca e melhorias clínicas (branch `feat/melhorias-clinicas`)

> *Meu cuidado, minha vida.* O app antes se chamava CardioLog.

**Ordem:** 0.1 nome → 0.2 cores → 0.3 botão de medição com série → 0.4 boas-vindas → 0.5 exportação longa → 0.6 normas → fases 2 a 7.

Origem: comparação com Omron Connect, Withings, SmartBP, Hello Heart e apps da App Store.
Escopo: os itens de prioridade alta e média. Ficam fora: peso/IMC, PIN, OCR, Bluetooth,
Apple Health/Health Connect (sem API web) e "medição pela câmera" (a SBC 2025, seção 3.9,
pede cautela com tecnologias sem manguito).

## Normas de referência

Todas as fases seguem estas fontes. Os trechos citados foram conferidos no texto da diretriz, exceto onde há a marca *(a conferir)*.

| Norma | O que define para o CardioLog |
|---|---|
| **Diretriz Brasileira de Hipertensão Arterial 2025** (SBC/SBN/SBH, Arq Bras Cardiol 122(9):e20250624) | Técnica de medida (Fig. 3.1); classificação **de consultório** (Quadro 3.2); limiar **MRPA ≥ 130 e/ou ≥ 80** (Quadro 3.4); meta MRPA < 130/80 (Tab. 5.2); AMPA "apenas como meio de triagem" (3.7.1); aparelhos validados e calibrados, de braço (3.1) |
| **Diretrizes Brasileiras de Medidas da PA Dentro e Fora do Consultório 2023** (SBC, DOI 10.36660/abc.20240113) | Protocolo MRPA: dia 0 excluído; 4, 5 ou 6 dias; 3 medidas de manhã e 3 à noite; mínimos de 14/15/18 medidas válidas; ideal de 24 a 36; laudo com médias total, diárias, de manhã e de noite; exclusão de medidas discrepantes; ressalva de que a avaliação é do médico assistente (conferido no texto, Parte 4) |
| **ANVISA RDC 657/2022 e RDC 751/2022** (software como dispositivo médico) | Para ficar fora do enquadramento como SaMD, o app mantém a finalidade de **registro pessoal**: não diagnostica, não recomenda tratamento e não sugere dose |
| **LGPD, Lei 13.709/2018, art. 5º, II, e art. 11** | Dado de saúde é dado pessoal sensível: mínimo necessário, ficar no aparelho, avisar antes de enviar para fora (calendário, link, Drive) |
| AHA/ACC 2025, NIH/NCBI | Fontes complementares, já usadas em `clinical.ts` |

### Regras transversais (valem para todas as fases)

1. **Sem diagnóstico.** Nenhum texto diz "você tem hipertensão". O texto usa a forma "acima da referência X; leve ao seu médico". O aviso de "não substitui avaliação médica" aparece em toda tela e relatório novos, nos três idiomas.
2. **Nada de conduta.** O app nunca sugere começar, parar ou mudar remédio ou dose. O Quadro 3.3 da SBC cita "mudança da medicação pelo paciente" como risco da medida domiciliar, então a tela de medicamentos mostra: *"Não altere seu tratamento sem orientação médica."*
3. **Contexto da medida.** As medições do dia a dia são AMPA: servem de triagem e não têm valor diagnóstico. Os rótulos deixam claro que a classificação é uma **referência** (faixas de consultório), não um laudo.
4. **Técnica correta antes de medir** (SBC 2025, Fig. 3.1): 30 min sem fumar, comer ou tomar cafeína; 90 min sem exercício; sentado há pelo menos 5 min, com costas apoiadas e pernas descruzadas; braço nu, apoiado na altura do coração; ambiente silencioso; **3 medidas com 1 min de intervalo**. Na primeira vez, medir os dois braços e usar o de maior valor. Manguito do tamanho do braço. Aparelho automático de braço, validado e calibrado ao menos uma vez por ano.
5. **Privacidade (LGPD).** Os dados continuam só no `localStorage`. Toda saída de dados para fora (calendário, link, Drive, WhatsApp) mostra antes o que vai ser enviado. Não há telemetria.
6. **Pediatria.** MRPA e "% na meta" não se aplicam abaixo de 13 anos: o diagnóstico depende de percentis (aviso pediátrico atual). Nessa faixa, essas funções ficam escondidas.

## Princípios técnicos

- **Compatibilidade de dados:** todo campo novo é opcional. `cleanRecord` e `cleanProfile` aceitam
  dados antigos (localStorage, backup JSON, link LZ) sem migração destrutiva. A chave `cardiolog:v1` continua.
- **`sys`, `dia` e `bpm` continuam sendo o valor da medição.** Em uma série, eles guardam a média, então
  gráficos, filtros, estatísticas, PDF, CSV e WhatsApp seguem funcionando sem alteração.
- As regras puras ficam em `src/shared/lib`, com teste no Vitest. Os textos vão nos três dicionários.
- Os limites novos ficam em `clinical.ts`, com a fonte em comentário, e são repetidos no documento clínico de `docs/`.
- Um commit por fase, e `npm run lint && npm test && npm run build` passa em cada uma.

---

## Fase 0: nova marca, primeira experiência e ajustes do que já existe 🔴

Esta fase reúne os pedidos de marca e de uso e as correções que a revisão de normas apontou.
Ela se divide em commits independentes, na ordem abaixo.

### 0.1 Nome do app: **Cuidado Todo Dia**, com o slogan *"Meu cuidado, minha vida"*

| Onde | O que muda |
|---|---|
| Interface (`messages/pt-BR.ts`, `en.ts`, `es.ts`) | Todas as menções a "CardioLog" (título, carregando, navegação, instalação, backup, Drive, lembretes, relatório). O nome não é traduzido; o slogan é: en *"My care, my life"*, es *"Mi cuidado, mi vida"* |
| `TopBar.tsx` | Wordmark "Cuidado Todo Dia" (o slogan só aparece no topo em telas largas) |
| `index.html` | `<title>`, `apple-mobile-web-app-title`, `og:site_name`, `og:title`, JSON-LD `name`, texto do `<noscript>` |
| `public/manifest.webmanifest` | `name` "Cuidado Todo Dia: Meu cuidado, minha vida", `short_name` "Cuidado Todo Dia", `description` |
| `public/llms.txt`, `robots.txt`, `sw.js` (comentário e `CACHE` → `ctd-v3`, para os aparelhos baixarem a versão nova) | Nome e descrição |
| PDF, CSV, WhatsApp, notificações | Título do relatório, cabeçalho do resumo, `new Notification('Cuidado Todo Dia', …)` |
| Arquivos exportados (`files.ts`) | `cuidado-todo-dia-<perfil>-<data>.pdf/.csv` e `cuidado-todo-dia-backup-…json` |
| Backup (`backup.ts`) | `app: 'Cuidado Todo Dia'`. Backups antigos (`app: 'CardioLog'`) continuam sendo aceitos, porque `parseBackup` não confere esse campo; um teste garante isso |
| Marca (`docs/brand/logo.svg`, `logo-dark.svg`, `public/og-image.png`) | Wordmark refeito com a mesma fonte (Schibsted Grotesk 700) convertida em traçado; OG 1200×630 com nome e slogan. O ícone (três compartimentos com o traço do pulso) **não muda**, porque não tem texto |
| `README.md`, `CLAUDE.md`, documento clínico, este plano | Nome, slogan e descrição |
| `package.json` / `package-lock.json` | `name: "cuidado-todo-dia"` |
| Endereço do site | `cardiolog.sawcunhaos.com.br` → `cuidadotododia.sawcunhaos.com.br` em `index.html` (canonical, `og:url`, `og:image`, JSON-LD), `llms.txt`, `robots.txt`, `sitemap.xml`, README e docs (OAuth) |

**O que não muda, de propósito:**
- As chaves do `localStorage` (`cardiolog:v1`, `cardiolog:mode`, `cardiolog:lang`, `cardiolog:install-dismissed`). Trocar essas chaves apagaria os dados de quem já usa o app. Elas não aparecem para o usuário.
- Os registros antigos em `.impeccable/`, `.hallmark/` e `.vitest/`, que são histórico de ferramentas.

### 0.2 Cores dos cards Manhã, Tarde e Noite (de `docs/cores.txt`)

Muda só a cor do fundo do `.compartment` e dos textos de fora dele (`h3`, `.compartment__when` e `.compartment__stub`).
O `.label-card` (bloco interno com status, `–/–` e selos), o layout, os espaçamentos e as bordas ficam como estão.

| Card | Fundo | Textos de fora |
|---|---|---|
| Manhã | `linear-gradient(#FFF3B0, #FFE066)` | `#1A1D1A` |
| Tarde | `linear-gradient(#FFCC80, #FFA726)` | `#1A1D1A` |
| Noite | `linear-gradient(#1E293B, #0F172A)` | título `#F8FAFC`, lembrete e horário `#CBD5E1`; a linha tracejada do rodapé fica clara |

- As cores são as mesmas nos modos claro e escuro, porque representam o período do dia.
- Contraste conferido: `#1A1D1A` sobre `#FFA726` ≈ 9:1 e `#CBD5E1` sobre `#1E293B` ≈ 10:1, ambos acima do mínimo AA de 4,5:1.
- `tokens.css`: tokens `--turno-manha-*`, `--turno-tarde-*` e `--turno-noite-*`, mais uma nota no cabeçalho do Hallmark registrando a exceção ao tema (o tema Dose não usa âmbar), como já foi feito para as badges.

### 0.3 Botão "Registrar medição", com orientação e escolha entre 1 e 3 medidas

**Base:** SBC 2025, Fig. 3.1 e Quadro 3.1: "realizar três medidas, com intervalo de 1 minuto e utilizar a média das duas últimas medidas. Se houver diferença > 10 mmHg, realizar medidas adicionais." Incorpora a antiga fase 1, a série com média.

**Fluxo:**
1. Na tela Hoje, o formulário sempre aberto vira um **botão grande "Registrar medição"** (o botão "ir para o formulário" do organizador abre o mesmo fluxo).
2. **Passo 1, "Antes de medir":** o checklist da regra 4 com ícones curtos (30 min sem café, cigarro ou comida; 90 min sem exercício; 5 min sentado, costas apoiadas, pernas descruzadas; braço apoiado na altura do coração; não falar durante a medida). Na primeira medida do perfil, inclui a dica dos dois braços. Uma caixa "Já sei, pular esta etapa" guarda a preferência, e o checklist continua disponível no link "Como medir".
3. **Passo 2, "Tipo de medição":** duas opções grandes.
   - **"3 medições (recomendado)"**: a média das três é a medida da diretriz.
   - **"1 medição (rápida)"**: para checagens pontuais.

   A última escolha fica como padrão da próxima vez.
4. **Passo 3, formulário:**
   - Com 1 medição, o formulário é o de hoje.
   - Com 3 medições, os campos de pressão e batimentos aparecem para "1ª", "2ª" e "3ª". Um cronômetro de 1 min (opcional, com `aria-live`) entre elas, e a média aparece ao vivo. Data, hora, braço, posição e "mais detalhes" são preenchidos uma vez só.
5. Ao salvar, o formulário volta para o botão e mostra a mensagem atual ("Medição salva: …"). A edição de uma medição abre direto o passo 3, com a série carregada.

**Implementação:**
- O fluxo usa o `Dialog` nativo que já existe, com foco, Esc e fundo vindos da plataforma. No celular, o diálogo ocupa a tela inteira.
- `readings.ts`: `Reading.series?: { sys: number; dia: number; bpm: number | null }[]` (2 ou 3 itens). `cleanRecord` valida cada item com os limites do formulário e recalcula `sys`, `dia` e `bpm` como a **média das duas últimas** (com 2 leituras, a média das duas). A série é a fonte da verdade, o que impede que um backup adulterado mude a média. Se a diferença entre as duas usadas passar de 10 mmHg, aparece a orientação de fazer uma medida a mais.
- Preferências (pular orientação, tipo padrão) ficam em `cardiolog:measure`, separadas dos dados do perfil.
- `ReadingsTable.tsx`: o indicador "média de 3" mostra as leituras individuais nos detalhes. CSV e PDF ganham a coluna "Leituras".
- Testes: média e arredondamento, série inválida descartada, registro antigo sem `series`, validação de cada linha (`dia < sys`).

### 0.4 Tela de boas-vindas na primeira abertura

- Aparece quando não existe a chave `cardiolog:welcome` **e** o perfil ativo não tem medições, para não aparecer para quem já usa o app. Também não aparece no link somente leitura.
- São 4 telas curtas, com "Pular" sempre visível, "Voltar" e "Próximo" e indicador de passo:
  1. **Cuidado Todo Dia**, *Meu cuidado, minha vida*: "Registre sua pressão e seus batimentos de manhã, de tarde e de noite e acompanhe como você está."
  2. **Como medir certo:** o resumo da técnica SBC e o aviso de que o app ajuda a fazer 1 ou 3 medições.
  3. **Para levar ao médico:** gráficos, médias por turno e relatório em PDF; lembretes no aparelho e no calendário.
  4. **Seus dados são seus:** sem cadastro, tudo fica neste aparelho, faça backups. Aviso: *registro pessoal, não substitui avaliação médica.* Campo opcional de data de nascimento ("para usar a referência da sua idade"). Botão **"Começar"**.
- O rodapé ganha o link "Como funciona", que reabre a tela.
- Acessibilidade: `Dialog` nativo, título de cada passo com foco, sem animação quando há `prefers-reduced-motion`.

### 0.5 Exportar de 1 a 10 anos sem travar

**Volume estimado:** 10 anos com 3 turnos por dia dão cerca de 11 mil registros (até 33 mil leituras com séries).
O JSON fica perto de 2 a 3 MB, ainda dentro do limite de cerca de 5 MB do `localStorage`.

- **Período:** o filtro ganha as opções "1 ano", "2 anos", "5 anos" e "10 anos", além de 7, 15, 30 e "Tudo". O valor continua em dias (`'365'`, `'730'`, `'1825'`, `'3650'`) para não mudar `filterReadings`; só muda o rótulo (`history.period`).
- **PDF em lotes** (decisão na implementação): o primeiro plano era um Web Worker com `OffscreenCanvas`. A medição mostrou que basta montar a tabela em lotes de 500 linhas com uma pausa (`setTimeout`) entre eles. A tela mostra o progresso ("Gerando PDF… 40%") e tem o botão **Cancelar** (`AbortController`). Medido com 10 anos (10.953 medições): o bloqueio caiu de **1.829 ms** de uma vez para **no máximo 99 ms** por lote. Os gráficos entram comprimidos (`'FAST'`), e o PDF de 10 anos caiu de 9,2 MB para 348 KB.
- **Gráficos em períodos longos:** acima de 180 dias, os pontos viram **médias semanais**; acima de 2 anos, **médias mensais**. A função pura `bucketAverages(rs, 'week' | 'month')` serve à tela e ao PDF. Mil pontos por linha já ficam ilegíveis e deixam a renderização lenta.
- **Conteúdo do PDF acima de 1 ano:** médias por ano e por mês, gráficos agregados e a tabela completa de medições como **anexo opcional** (caixa "Incluir todas as medições (N páginas)", desmarcada por padrão quando passa de 2 mil linhas). O CSV sempre leva tudo.
- **CSV:** sem mudança. 10 anos saem em cerca de 50 ms (medido).
- **Link somente leitura:** a URL tem limite prático. Acima de cerca de 1.500 medições, o botão avisa: "Período grande demais para link; use o PDF ou o backup".
- **Histórico na tela:** a tabela de medições mostra as 200 mais recentes, com "Mostrar mais", para a página não montar 11 mil linhas.
- **Armazenamento:** passando de 4 MB, aparece um aviso para fazer backup. A migração para IndexedDB fica anotada para quando esse aviso aparecer para usuários reais.
- **Teste de desempenho** (`exports.perf.test.ts`): gera 10 anos sintéticos e confere que o CSV sai em menos de 1 s e que `bucketAverages` e `filterReadings` levam menos de 100 ms. O PDF é medido à mão no navegador: meta de tela sempre responsiva, sem bloquear a thread principal por mais de 100 ms.

### 0.6 Adequação às normas

- As badges usam a classificação **de consultório** (Quadro 3.2: 140/90 e estágios) em medidas **domiciliares**.
  O que muda é o rótulo, não os números: o título vira "Referência (faixas de consultório, SBC 2025)" e uma
  nota explica que, em casa, a SBC considera elevado ≥ 130/80 (Quadro 3.4). Essa nota fica no card de referência, no PDF e no Histórico.
- Testes: textos presentes nos três dicionários, já que a tipagem `Messages` garante as chaves.

## Fase 1: incorporada à 0.3

A série de 3 medições com média automática passou para o fluxo do botão "Registrar medição".

## Fase 2: % na referência e comparação com o período anterior 🟠

- `readings.ts`: `onTargetShare(rs, sc)` calcula a fração das leituras com `classifyPA(...).sev === 0`.
  Fica escondido em perfis pediátricos (regra 6).
- Nome na interface: **"Dentro da referência"**, não "na meta". Meta de tratamento é individual e quem define é o médico (SBC 2025, cap. 5).
- `previousWindow(records, f, sc, now)` aplica `filterReadings` com `now` recuado em `periodo` dias e não existe com `periodo === 'all'`.
- `StatsRow.tsx`: card "Dentro da referência: 72%" e a variação "−6 mmHg vs. 30 dias anteriores".
  Sem dados no período anterior, nada aparece. É só o dado; o app não comenta se melhorou ou piorou.
- PDF e WhatsApp: uma linha com essa porcentagem.
- Testes: limites de 0, 1 e N; janela anterior sem sobreposição; perfil pediátrico sem o card.

## Fase 3: batimento irregular 🟠

A diretriz 2025 não trata de detecção de arritmia por aparelho automático, então o recurso é **só registro**.

- `Reading.irregular?: boolean`: caixa "O aparelho mostrou o símbolo de batimento irregular".
- Tabela: ícone com rótulo acessível. Estatística: "N medições com aviso de batimento irregular".
- PDF/CSV: coluna. Texto fixo nos três idiomas: *"Indicação do aparelho, não é diagnóstico. Informe seu médico; a confirmação é feita por eletrocardiograma."*
- Nenhum alerta automático de "possível fibrilação atrial" (seria diagnóstico, regra 1).

## Fase 4: registro no formato MRPA 🔴

**Base:** Diretriz de Medidas 2023 (protocolo) e SBC 2025, Quadro 3.4 (≥ 130/80) e Tab. 5.2 (meta < 130/80).
**Enquadramento:** a MRPA é um exame que o médico solicita e interpreta. O app **organiza as medidas no
formato do protocolo e gera o relatório para o médico**, sem dar resultado diagnóstico.

**Conferido no texto (Parte 4):** dia 0 excluído; 4, 5 ou 6 dias; 3 medidas de manhã e 3 ao entardecer ou à noite, após 5 min de repouso, antes das refeições, de bexiga vazia e antes do anti-hipertensivo; mínimo de 14/15/18 válidas com medidas em todos os dias nos dois períodos; exclusão de discrepantes (PAD > 140 ou < 40, PAS < 70 ou > 250, pressão de pulso < 20 ou > 100, PAS menor que a PAD vizinha ou PAD maior que a PAS vizinha); anormal com média ≥ 130 e/ou ≥ 80.

- `clinical.ts`:
  ```ts
  // Diretriz de Medidas da PA 2023 (SBC): dia 0 excluído; 3 medidas manhã + 3 noite.
  export const MRPA = { protocols: { 4: 14, 5: 15, 6: 18 }, perSession: 3, ideal: [24, 36], ref: [130, 80] } as const;
  ```
- `src/shared/lib/mrpa.ts` (puro): `mrpaReport(records, start, days)` agrupa por `turnDay` + `turnoOf`,
  só manhã e noite, descartando o dia 0 e as medidas da tarde. Retorna medidas válidas, se atingiu o
  mínimo, médias total, diárias, da manhã e da noite. Cada item de uma série (0.3) conta como uma medida.
- `Profile.mrpa?: { start: string; days: 4 | 5 | 6 }`, validado em `cleanProfile`.
- Hoje: card "Registro MRPA (pedido pelo médico)" com iniciar e cancelar, a escolha de 4, 5 ou 6 dias e o progresso
  ("dia 2 de 5 · manhã 3/3 · noite 0/3"), além das orientações de horário.
- Relatório MRPA em PDF, no formato do laudo: dias válidos, número de medidas, médias total, diárias, de manhã e de noite,
  e a referência ≥ 130/80 da SBC **como referência**, sem conclusão. Com menos medidas que o mínimo, o relatório mostra
  "Medidas insuficientes para interpretação segundo o protocolo", sem médias destacadas.
- Testes: virada da meia-noite, dia 0 descartado, mínimos por protocolo, medidas da tarde ignoradas, protocolo incompleto.

## Fase 5: medicamentos e lembrete de dose 🟠

- `Profile.meds?: { id: string; name: string; dose: string; times: string[] }[]`
  (nome ≤ 60, dose ≤ 30, horários `HH:MM`, validados em `cleanProfile`). O texto é livre e o próprio usuário copia
  da receita. Não há banco de remédios nem sugestão de dose (ANVISA, regra 2).
- Diálogo "Medicamentos" com o aviso fixo *"Cadastre como está na sua receita. Não altere seu tratamento sem orientação médica."*
- `useReminderNotifications` também avisa no horário de cada dose (com o app aberto). Para avisar com o app fechado, ver a fase 6.
- PDF: seção "Medicamentos informados pelo paciente". O backup JSON já leva junto.
  O link somente leitura **não** inclui medicamentos (LGPD: mínimo necessário).
- O campo atual `med` (antes/após/não se aplica) continua.
- Fica para depois: registro de "dose tomada".

## Fase 6: lembretes no calendário (pressão e medicamentos) 🔴

**Por quê:** a notificação do navegador só dispara com o app aberto. O calendário do aparelho avisa sempre, sem servidor e sem conta nova.

- `src/features/reminders/lib/ics.ts` (puro): `icsBlob(events, i18n)` gera um `.ics` (RFC 5545) com um
  `VEVENT` por lembrete, `RRULE:FREQ=DAILY`, `VALARM` (`TRIGGER:-PT0M`, `ACTION:DISPLAY`), `UID`
  estável (`<perfil>-<turno|med>@cardiolog`) para reimportar sem duplicar, `TZID` do
  `Intl.DateTimeFormat().resolvedOptions().timeZone`, escape de `,;\` e quebra de linha em 75 octetos.
- Eventos:
  - **Medir pressão:** um por turno ativo em `state.reminders`. A descrição traz o checklist curto
    da regra 4 ("5 min sentado, sem café ou cigarro há 30 min, 3 medidas com 1 min de intervalo").
    Durante o registro MRPA, só manhã e noite, com `COUNT` = dias do protocolo + 1 (dia 0).
  - **Medicamentos:** um por horário de cada remédio. O título usa **"Medicamento: <nome>"** e a dose fica só na descrição,
    escolha que o usuário pode trocar por um título genérico ("Lembrete de medicamento"), porque o calendário pode ser
    sincronizado ou compartilhado (LGPD).
- UI: botão "Adicionar ao calendário" nos diálogos de Lembretes e Medicamentos, usando `navigator.share({ files })`
  no celular e download nos outros casos (reaproveitar `features/exports/lib/share.ts` e `files.ts`).
  Antes de exportar, o app mostra o aviso: *"Estes lembretes vão para o seu calendário e seguem as regras de privacidade dele."*
- Atalho "Abrir no Google Agenda" (link `calendar.google.com/calendar/render?action=TEMPLATE`), sem OAuth.
  **Não** usar a API do Google Calendar, cujo escopo `calendar.events` é sensível e exige verificação.
- Mudou um horário? O app avisa para reimportar o arquivo. O `UID` estável substitui o evento onde o calendário suporta.
- Testes: escape, quebra de linha, `RRULE` com e sem `COUNT`, UID estável, horário inválido descartado.

## Fase 7: documentação e validação

- Documento clínico de `docs/`: seção "Normas" com as fontes desta página, o limiar MRPA, o protocolo e a técnica de medida.
- `README.md` e `CLAUDE.md`: MRPA, campos novos, calendário e regras transversais.
- Revisão de textos nos três idiomas: nenhuma frase de diagnóstico ou conduta (procurar "você tem", "hipertenso", "aumente", "reduza").
- `sloplint` e `/impeccable audit` nas telas novas. Acessibilidade: rótulos, foco e contraste.
- Teste manual: backup antigo, link antigo e localStorage da primeira versão abrem sem erro.
- PR para `develop`.

## Situação (12/12/2026)

Fases 0 a 6 implementadas na branch `feat/melhorias-clinicas`, com testes (68), lint, build e sloplint passando.
Diferenças em relação ao que estava planejado:

- **Fase 5:** os medicamentos ficam dentro do diálogo "Lembretes e medicamentos", para não somar outro botão ao topo.
  O aviso de dose dispara até 30 min depois do horário, para não repetir as doses do dia quando o app é aberto à noite.
- **Fase 6:** os horários do `.ics` são "flutuantes" (sem `TZID`), porque um `TZID` exigiria um `VTIMEZONE`
  completo. O calendário mostra o evento naquela hora onde a pessoa estiver, que é o que um horário de remédio quer dizer.
  O nome do remédio fica **fora** da agenda por padrão e entra só se a pessoa marcar a caixa (LGPD).
  Não foram feitos o atalho "Abrir no Google Agenda" (um evento por link, ruim com vários horários) nem o
  `navigator.share` (o download já abre a agenda no celular). Ficam para quando houver pedido.
- **Fase 4:** dentro da MRPA, cada medida da série conta sozinha. A tarde (12h–16h59) fica fora, e o protocolo
  pede manhã e fim de tarde ou noite.

## Decisões tomadas

1. **Domínio:** `cuidadotododia.sawcunhaos.com.br`. Passos de quem administra o DNS (o domínio está na Cloudflare):
   - criar o registro `CNAME cuidadotododia → sawcunhaos.github.io` (sem proxy até o GitHub emitir o certificado);
   - em **Settings > Pages** do repositório, trocar o *Custom domain* e marcar *Enforce HTTPS*;
   - no Google Cloud, adicionar `https://cuidadotododia.sawcunhaos.com.br` às origens autorizadas do OAuth;
   - criar na Cloudflare um redirecionamento 301 de `cardiolog.sawcunhaos.com.br/*` para o domínio novo (o navegador mantém o `#/compartilhado?d=…`, então os links já compartilhados continuam abrindo).
2. **Repositório:** renomeado para `SawCunhaOS/CuidadoTodoDia` em 12/12/2026; o remote local foi atualizado. A pasta local continua `CardioLog`.
3. **Slogan:** *"Meu cuidado, minha vida"*; en *"My care, my life"*; es *"Mi cuidado, mi vida"*.

## Riscos

| Risco | Mitigação |
|---|---|
| Perder dados ao renomear | As chaves do `localStorage` não mudam; teste abre o estado salvo com a versão nova |
| Aparelhos com a versão antiga em cache (PWA) | O `CACHE` do service worker muda; nome e ícone instalados se atualizam com o manifest |
| PDF de 10 anos travar ou estourar memória | Web Worker com cancelamento, gráficos agregados, tabela completa opcional |
| `localStorage` chegar perto do limite | Aviso ao passar de 4 MB; IndexedDB anotado como próximo passo |
| O app parecer diagnosticar e virar SaMD | Regras 1 a 3, revisão de textos na fase 7, MRPA só como relatório |
| Protocolo MRPA com detalhe diferente do implementado | Conferência do PDF de 2023 antes da fase 4; números numa constante com fonte |
| Dado sensível vazando por calendário ou link | Aviso antes de exportar, título genérico opcional, medicamentos fora do link |
| O link LZ fica maior com `series` | Chaves curtas; medir com 90 dias e, se preciso, omitir `series` do link |
| A série de 3 medidas cansar quem mede todo dia | A série é o padrão sugerido, e a "Medida única" fica a um toque |

## Fontes

- [Diretriz Brasileira de Hipertensão Arterial 2025 (SciELO)](https://www.scielo.br/j/abc/a/BXT7Vk4B9VKQnJFsJhgJ4Hn/?lang=pt)
- [Diretrizes Brasileiras de Medidas da PA Dentro e Fora do Consultório 2023 (PMC)](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11186661/)
- [ANVISA: perguntas e respostas da RDC 657/2022](https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2022/software-como-dispositivo-medico-perguntas-e-respostas/perguntas-respostas-rdc-657-de-2022-v1-01-09-2022.pdf/@@download/file)
- [RDC 657/2022 (texto)](https://antigo.anvisa.gov.br/documents/10181/5141677/RDC_657_2022_COMP.pdf/d2da154d-bd76-40ba-87ee-3d9baadb5dd3)
