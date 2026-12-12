# Plano: Cuidado Todo Dia integrado (glicemia, peso, adesão e relatório)

Fonte: `docs/cuidado_todo_dia_especifica_o_cl_nica_e_de_produto_Melhorias.md` (a "especificação").
Este plano cobre **só o que ainda não foi feito**. As regras transversais de `docs/plano-melhorias-clinicas.md`
continuam valendo: o app não diagnostica, não prescreve e não sugere dose (ANVISA RDC 657/2022); dados de saúde
são sensíveis e ficam no aparelho (LGPD); toda saída de dados exige ação explícita.

## O que já está feito (não entra neste plano)

| Item da especificação | Onde está |
|---|---|
| Slogan *Meu cuidado, minha vida*, nome Cuidado Todo Dia | Fase 0.1 |
| Pressão pela DBHA 2025, faixa mais alta entre PAS e PAD, nota domiciliar ≥ 130/80 | `clinical.ts`, Fase 0.6 |
| Fluxo guiado: checklist SBC, 1 ou 3 medidas com média das 2 últimas e cronômetro de 60 s | Fase 0.3 |
| Indicador de batimento irregular | Fase 3 |
| Cards de turno Manhã, Tarde e Noite | Fase 0.2 |
| Cadastro básico de medicamento (nome, dose, horários) com aviso da receita | Fase 5 |
| Exportação `.ics` (RRULE diária, VALARM, título genérico por padrão) | Fase 6 |
| Link somente leitura com LZ-String, backup JSON, PDF médico | versão React + Fase 0.5 |
| Medicamentos fora do link | Fase 5 (a especificação pede **opcional, desmarcado**: ver F8) |

## Pontos da especificação que conflitam com as normas ou com o que já existe

Ficam aqui para decisão antes de programar. Cada um tem uma recomendação.

1. **Glicemia pós-prandial "pré-diabetes" (§3.3).** Os cortes 140 e 200 mg/dL de 2 h são do **TOTG**
   (75 g de glicose em laboratório), não de uma refeição comum medida no dedo. Rotular uma medida pós-refeição como
   "pré-diabetes" ou "critério de investigação" seria um diagnóstico sem base.
   **Recomendação:** no modo rastreamento, classificar só o jejum (< 100 / 100–125 / ≥ 126, como **referência**,
   com a nota obrigatória de que a medida capilar não confirma diagnóstico). Nos outros momentos, mostrar o valor e a
   referência sem rótulo de doença, além dos alertas de hipoglicemia.
2. **Hipoglicemia "seguir correção rápida e reavaliar em 15 min" (§3.2).** É conduta.
   **Recomendação:** "Valor muito baixo. Siga a orientação que seu médico deu para hipoglicemia. Se não melhorar,
   procure atendimento." Esta é a mesma linha do aviso de crise de pressão que já existe.
3. **"Tempo no Alvo (TIR)" (§3.4).** TIR é métrica de sensor contínuo, não de medidas no dedo.
   **Recomendação:** chamar de "% das medições entre 70 e 180 mg/dL", sem citar as metas de TIR (> 70%, < 4%).
4. **Assinatura SHA-256 e "Inválida / Adulterada" (§6.2–6.4).** Sem uma chave secreta, quem altera o JSON
   recalcula os hashes. O selo detecta corrupção ou edição descuidada, **não** adulteração deliberada. O selo
   "Adulterada" e o "banner de verificação" no relatório dariam ao médico uma garantia que não existe.
   **Recomendação:** implementar como "verificação de integridade", com a nota de limitação visível, e trocar
   "Adulterada" por "Não confere". Alternativa: deixar para depois (ver Decisões).
5. **Sem edição nem exclusão (append-only, §6.3).** Conflita com o direito de eliminação da LGPD (art. 18, VI).
   Também muda o que existe hoje: excluir medição com "Desfazer".
   **Recomendação:** "Anular com motivo" vira o padrão para medições. Excluir o **perfil inteiro**, ou todos os dados,
   continua possível, com aviso de que a cadeia some junto.
6. **PDF "1:1" com `html2pdf.js` (§7.2).** Gera PDF de imagem: arquivo grande, texto não selecionável nem lido
   por leitor de tela. Também desfaz o ganho da Fase 0.5 (10 anos em 348 KB, em lotes, sem travar).
   **Recomendação:** manter o jsPDF e fazer a página e o PDF saírem **do mesmo modelo de seções** (mesmos títulos,
   KPIs, notas e tabelas, na mesma ordem). "Imprimir" usa `@media print` da própria página. Não entra dependência nova.
7. **Sugestão de nomes de medicamentos (§4.1).** Uma lista fixa de nomes não sugere dose. Ela reduz erro de
   digitação, mas exige manter a lista. **Recomendação:** `<datalist>` com os nomes que a própria pessoa já cadastrou,
   sem lista embutida.
8. **IndexedDB (§6.1).** Leitura assíncrona: a store hoje carrega de forma síncrona. As chaves `cardiolog:*` não podem
   ser perdidas. **Recomendação:** migrar uma vez do `localStorage` para o IndexedDB, mantendo o `localStorage`
   como fallback e sem apagá-lo até a primeira gravação bem-sucedida. Com 10 anos de pressão já em 1,84 MB, mais
   glicemia (até 4 por dia) passa do limite de ~5 MB: a migração é necessária, não opcional.

## Fases

Ordem pensada para cada fase ser utilizável sozinha. 🔴 = alta prioridade, 🟠 = média.

### F0. Fontes conferidas (12/12/2026) ✅

| Regra | Valor conferido no documento original | Fonte |
|---|---|---|
| IMC adulto (20–59 anos) | < 18,5 baixo peso; 18,5 a < 25 adequado; 25 a < 30 sobrepeso; ≥ 30 obesidade | SISVAN/MS, *Orientações para a coleta e análise de dados antropométricos* (2011), Quadro 16 (WHO 1995) |
| Graus de obesidade | 30–34,9 grau I; 35–39,9 grau II; ≥ 40 grau III | OMS |
| IMC idoso (≥ 60) | **≤ 22** baixo peso; **> 22 e < 27** adequado; **≥ 27** sobrepeso | SISVAN/MS, Quadro 18 (Nutrition Screening Initiative / Lipschitz 1994). **Corrige a especificação**, que punha 22,0 e 27,0 como adequado |
| Abaixo de 20 anos | IMC por idade e sexo (escore-z), fora do escopo | SISVAN/MS |
| Cintura (SISVAN) | ≥ 80 cm mulheres, ≥ 94 cm homens. Exige sexo, que o perfil não tem: **não usar** | SISVAN/MS, Quadro 17 |
| RCEst | < 0,5 sem aumento; 0,5–0,59 risco aumentado; ≥ 0,6 alto. Não há fonte oficial brasileira; usar o NICE | NICE (guideline de obesidade, atualização 2022) |
| Diagnóstico de DM | Jejum < 100 / 100–125 / ≥ 126; acaso + sintomas ≥ 200. **Os cortes 140/200 de 2 h são do TTGO com 75 g de glicose**, o que confirma o conflito 1 | Diretriz SBD, Ed. 2026, *Diagnóstico de DM*, Tabela 1 |
| Metas (Tabela 1, Ed. 2026) | Adultos e idoso saudável: jejum e pré 80–130, 2 h < 180, ao deitar 90–150. Idoso comprometido: 90–150, < 180, 100–180. Idoso muito comprometido: 100–180, **sem meta de 2 h**, 110–200 | Diretriz SBD, Ed. 2026, *Metas de controle glicêmico*, Tabela 1 e Tabela 2 (estado clínico do idoso) |
| Hipoglicemia | Nível 1: 70 a 54 mg/dL; nível 2: < 54; nível 3: evento grave com ajuda de terceiros, qualquer valor | SBD, *Orientações sobre hipoglicemia* (2023), Tabela 1 |
| "Regra dos 15" | Existe na orientação da SBD, mas é conduta: o app não reproduz (conflito 2) | idem |

A Tabela 2 da SBD (saudável / comprometido / muito comprometido) vai como texto de ajuda no perfil, para a pessoa
escolher com o médico. O app não deduz a categoria.

### F1. Armazenamento em IndexedDB ✅

- Banco `CuidadoTodoDiaDB`, store `kv`, um único registro `state` com o estado inteiro. A especificação listava sete
  stores, mas o app sempre lê e grava o perfil inteiro: separar só somaria código. Dá para dividir depois, se um dia
  só uma parte precisar ser lida.
- O estado é lido antes da primeira renderização (`boot()` em `main.tsx`). Na primeira vez, `cardiolog:v1` é copiado
  para o IndexedDB e apagado **só depois** do commit da transação. Se algo falhar, o `localStorage` continua em uso.
- As preferências pequenas (idioma, modo, boas-vindas, instalação, medição) seguem no `localStorage`, porque são
  lidas de forma síncrona na abertura.
- O rodapé mostra o motor ativo. O aviso "quase cheio" vale só no fallback.
- Teste manual com 10 anos (10.953 medições, 1,84 MB): migração feita e chave antiga removida, dados mantidos após
  recarregar, nova gravação persistida.
- O backup no formato novo fica para a F4, quando houver glicemia e peso para levar.

### F2. Perfil ampliado ✅

- `Profile`: `heightCm?` (50–250), `diabetesMode?: 'monitoring' | 'treatment'` e `elderlyCare?: 'healthy' | 'compromised' | 'veryCompromised'`,
  validados em `cleanProfile` e levados no backup.
- No diálogo de perfis, em "Mais dados de saúde". O estado clínico aparece só com 60 anos ou mais **e** em tratamento,
  com a descrição da Tabela 2 da SBD e "escolha com seu médico".
- A tela de boas-vindas não pede esses dados: ficam para quando a pessoa usar glicemia ou peso.
- O subtítulo *Acompanhamento pessoal de medicamentos, pressão e glicose* entra com a glicemia (F4), para não anunciar
  o que ainda não existe.

### F3. Peso, altura e IMC ✅

- `src/shared/lib/anthro.ts` (puro, testado): IMC com 1 casa, faixas do SISVAN por idade (adulto 20–59; ≥ 60 com
  ≤ 22 / > 22 e < 27 / ≥ 27), sem classificação abaixo de 20 anos, cintura/altura (NICE) e faixa de peso adequado.
- `Profile.anthro`. "Registrar peso" na tela Hoje, com a altura preenchida pela última medida e a cintura opcional.
  Aceita vírgula no peso.
- Histórico: diferença desde a pesagem anterior, faixa de peso adequado, tabela com IMC e referência, e a nota fixa.

### F4. Glicemia capilar ✅

- `src/shared/lib/glucose.ts` (puro, testado): valor inteiro de 20 a 600, momento obrigatório, tags de contexto.
- Hipoglicemia em qualquer perfil (nível 2 < 54; nível 1 de 54 a 69), com o aviso em vermelho e o texto sem conduta.
- Sem diagnóstico: só o jejum tem referência (< 100 / 100–125 / ≥ 126) e vem com a nota de que a medida no dedo não
  confirma diagnóstico. Em tratamento: metas da Tabela 1 da SBD por momento e por grupo (adulto, criança, idoso
  comprometido ou muito comprometido, conforme o perfil).
- "% das medições entre 70 e 180 mg/dL" no Histórico.
- O botão principal virou "Registrar pressão"; "Registrar glicemia" e "Registrar peso" ficam ao lado.
- Subtítulo *Acompanhamento pessoal de medicamentos, pressão e glicose* no manifest, no `index.html` e no README.
- Backup leva `glucose` e `anthro`. PDF, CSV e link ficam para a F8 (relatório unificado).
- Exclusão simples, com confirmação, até a F7 trocar por anulação.

### F5. Medicamentos completos ✅

- `src/shared/lib/meds.ts` (puro, testado): `Med` com concentração, forma, quanto tomar, frequência
  (`daily` | `weekdays` | `sos`), dias da semana, início e fim opcionais, instruções, finalidade e `active`.
  "Tempo determinado" é a data final opcional, que vale para qualquer frequência: não precisou de um quarto tipo.
  Os cadastros da primeira versão são lidos como uso diário ativo.
- `dosesOn(med, dia)` decide as doses do dia e é usada pelas notificações, pelo `.ics` e pela F6.
- Edição no próprio painel; nomes sugeridos só a partir dos já cadastrados (`<datalist>`), sem lista embutida.
- `.ics`: `FREQ=WEEKLY;BYDAY=...` para dias da semana, `UNTIL` para a data final; pausados e "se necessário" ficam fora.
- Links do Google Agenda (modelo de evento, sem login nem API), um por horário, com o mesmo título genérico por padrão.
- PDFs: medicamento, horários e como tomar.

### F6. Adesão: "Doses de hoje" ✅

- `Profile.medLogs` (`MedLog`: tomada, pulada com motivo opcional, dose extra), id `<med>_<data>_<hora>`.
- Painel "Doses de hoje" na tela Hoje: doses do dia em ordem, **Tomei** (hora real), **Pulei** (motivo), **Desfazer**,
  e **Registrar dose** para os de uso "se necessário". Aviso fixo de não dobrar a dose.
- `adherence()` (puro, testado): tomadas / previstas no período, contando a partir do primeiro registro e, no dia de
  hoje, só as doses cujo horário já passou. As doses previstas vêm dos horários atuais (limitação anotada no código).
- Histórico: "Adesão aos medicamentos" no período, só como dado, com a nota de como a conta é feita.

### F7. Integridade SHA-256 e anulação ✅

- `shared/lib/integrity.ts`: SHA-256 (`crypto.subtle`) sobre um payload canônico (categoria, id, perfil, campos
  do registro, `signedAt`, `prevHash`), cadeia por categoria (pressão, glicemia, peso, doses) iniciando em `GENESIS`.
  `shared/lib/signing.ts` assina o perfil e verifica as cadeias; a store assina em segundo plano, uma passada por vez.
- Registros antigos, sem hash, entram na cadeia na primeira abertura, em ordem de data. O `signedAt` mostra que a
  assinatura é posterior ao registro; o selo "assinado na migração" ficou de fora (o `signedAt` já diz isso).
- Anular com motivo (`prompt`) substitui Excluir e Editar: o registro vai para `Profile.annulled` e sai de listas,
  médias, gráficos e exportações, mas continua na cadeia e aparece riscado em "Registros anulados". O "Desfazer"
  das doses de hoje anula com o motivo "Desfeito no app logo após registrar". Excluir o perfil inteiro continua.
- Medição de pressão deixou de ser editável (editar quebraria a assinatura): para corrigir, anula e registra de novo.
  O aviso com "Desfazer" da exclusão saiu junto.
- Selos "Confere #xxxxxx" e "Não confere" no Histórico, resumo da verificação e a nota de limitação (não é
  assinatura digital ICP-Brasil, não impede falsificação deliberada), nos três idiomas.
- O backup leva o `id` do perfil, as assinaturas e os anulados; a restauração substitui o perfil inteiro, para a
  cadeia continuar conferindo.
- Testado no navegador: nota alterada direto no IndexedDB aparece como "Não confere".

### F8. Relatório unificado ✅ (com desvios)

- O Histórico já reunia as quatro seções (pressão, adesão, glicemia, peso e IMC); em vez de uma página duplicada,
  ele é o relatório. Quem abre o link vê essa página em `#/relatorio`, somente leitura e sem gráficos (§7.2).
  `#/compartilhado?d=` continua abrindo.
- Link: leva pressão (com os filtros), glicemia e peso do período, altura e regras do perfil. Medicamentos e doses
  só com a caixa "Incluir medicamentos e doses no link" marcada (desmarcada por padrão, LGPD). Sem ids e sem
  assinaturas (64 caracteres por registro não cabem numa URL).
- `bundleHash`: SHA-256 do conteúdo do link, mostrado como "Pacote #xxxxxxxx" na mensagem de quem copia e no aviso
  de quem abre, para os dois conferirem que olham o mesmo pacote.
- PDF (jsPDF, decisão 4): título "relatório de acompanhamento", altura, seções Pressão arterial, Glicemia,
  Peso e IMC, Medicamentos e adesão; funciona sem medições de pressão. Rodapé legal da §7.2 nos três idiomas.
- Períodos "Hoje" e "Últimos 90 dias" no Histórico e na Exportação; "Último ano" corrigido (era "Últimos 1 ano").
- Imprimir: botão no Histórico e `@media print` sem cabeçalho, filtros, botões e exportação, com o rodapé legal.
- Ficaram de fora: datas personalizadas (os períodos fixos cobrem o uso; entra se pedirem) e glicemia/peso no CSV
  (colunas diferentes numa planilha só ficam confusas; estão no PDF e no backup).

### F9. Documentação e validação ✅

- README, CLAUDE.md e este plano atualizados com integridade, anulação e relatório.
- Revisão de textos: "Evite PAS abaixo de 120–130…" (instrução de conduta, de versões anteriores) virou referência
  atribuída à SBC 2025 com a meta definida pelo médico, nos três idiomas. O alerta de hipoglicemia encaminha ao
  médico ou ao atendimento, sem "regra dos 15".
- Teste de desempenho com 10 anos de pressão, glicemia 4x/dia e doses: adesão em ~5 ms; assinar e verificar
  31.825 registros em ~0,5 s cada. O teste revelou um bug: a verificação ordenava por `signedAt`/`id` e falhava
  quando a migração assina tudo de uma vez; agora segue os elos da cadeia a partir de `GENESIS`.
- lint, 100 testes, build e sloplint (0 FAIL) passando; `/impeccable audit` 17/20.

## Decisões tomadas (12/12/2026)

1. Glicemia pós-prandial sem rótulo de pré-diabetes no modo rastreamento; só o jejum é classificado.
2. Assinatura SHA-256 entra (F7), chamada de "verificação de integridade", com a limitação visível e o selo "Não confere".
3. Medições são anuladas com motivo, não excluídas; apagar o perfil inteiro continua possível (LGPD).
4. PDF continua no jsPDF, com as mesmas seções da página; sem `html2pdf.js`.
5. Tudo na mesma branch `feat/melhorias-clinicas`; o PR para `develop` sai no fim, com as duas etapas.

## Riscos

- A migração para IndexedDB é o passo com mais chance de perder dados: fazer com teste dos formatos antigos e sem
  apagar a chave original.
- Mais tipos de registro deixam a tela Hoje mais cheia: o tipo é escolhido dentro de "Registrar medição", sem
  botões novos no topo.
- Regras de glicemia mudam a cada edição da diretriz SBD: constantes só em `clinical.ts`, com a edição citada.
