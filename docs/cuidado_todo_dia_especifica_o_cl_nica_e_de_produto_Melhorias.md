# Cuidado Todo Dia — Especificação de Produto e Regras Clínicas

> **Slogan oficial:** *Meu cuidado, minha vida*  
> **Subtítulo oficial:** *Acompanhamento pessoal de medicamentos, pressão e glicose*  
> **Arquitetura:** Aplicação web local-first (sem cadastro obrigatório, armazenamento primário em **IndexedDB** com fallback em `localStorage`, marcações assinadas com **SHA-256**, exportação/importação JSON, link compartilhável validado e geração de relatórios em PDF idênticos à tela para consulta médica).

---

## 1. Visão Geral do Sistema

O **Cuidado Todo Dia** evolui de um registrador de pressão arterial para um diário pessoal integrado de saúde, mantendo a simplicidade de uso e o rigor técnico nas classificações exibidas ao usuário e impressas nos relatórios médicos.

### Princípios Regulatórios e de Privacidade
* **Finalidade de Registro Pessoal (ANVISA RDC 657/2022 e RDC 751/2022):** O aplicativo não realiza diagnóstico, não prescreve e não sugere alteração de doses. Todas as classificações são exibidas como **referência** para apoio à conversa com o médico.
* **Privacidade por Padrão (LGPD — Lei 13.709/2018):** Dados de saúde são dados pessoais sensíveis. Tudo permanece no dispositivo do usuário, sem telemetria e sem servidor central. Qualquer saída de dados (PDF, JSON, Link de Relatório, Google Agenda/`.ics`) ocorre exclusivamente por ação explícita do usuário.

### Módulos do Sistema
1. **Perfil Básico (Configuração Única / Editável):** Data de nascimento (para diferenciar automaticamente regras de **adulto** e **idoso $\ge 60$ anos**), altura em centímetros e contexto clínico opcional (ex.: *sem diagnóstico de diabetes*, *em acompanhamento/tratamento para diabetes* e *nível de cuidado do idoso*).
2. **Pressão Arterial e Frequência Cardíaca** *(módulo existente, alinhado à DBHA 2025, com fluxo guiado em 3 etapas, cards de turno Manhã/Tarde/Noite e indicador de batimento irregular)*.
3. **Peso, Altura e Antropometria (Novo):** Registro de peso, altura (pré-preenchida com a última registrada) e circunferência abdominal opcional, com cálculo automático de **IMC** e **Relação Cintura-Estatura (RCEst)**.
4. **Glicemia Capilar (Novo):** Registro de glicose em $\text{mg/dL}$ vinculado ao **momento da medição** (jejum, pré-prandial, 2h pós-prandial, ao deitar ou ao acaso) e ao perfil de acompanhamento.
5. **Medicação e Lembretes via Google Agenda (Novo):** Cadastro de tratamentos ativos, registro de doses tomadas/puladas (adesão) e exportação/sincronização de alarmes recorrentes diretamente no **Google Agenda** e via `.ics`.
6. **Página Dedicada de Relatório Médico Unificado (Sem Gráficos • PDF 1:1):** Histórico consolidado e separado por tipo de dado, com selos de validade criptográfica (SHA-256), exportação em PDF idêntica à visualização da tela (WYSIWYG) e link compartilhável somente leitura.

---

## 2. Regras Clínicas: Peso, Altura e IMC

### 2.1. Fórmulas de Cálculo
* **Índice de Massa Corporal (IMC):**
  $$\text{IMC} = \frac{\text{Peso (kg)}}{(\text{Altura (m)})^2}$$
  *(Exibir com 1 casa decimal, ex.: $24,6\text{ kg/m}^2$).*
* **Relação Cintura-Estatura (RCEst — campo opcional):**
  $$\text{RCEst} = \frac{\text{Circunferência Abdominal (cm)}}{\text{Altura (cm)}}$$
  * **Ponto de corte:** $\text{RCEst} \ge 0,50$ indica risco cardiometabólico aumentado.

### 2.2. Classificação para Adultos ($20$ a $59$ anos) — OMS / Ministério da Saúde
Adota os pontos de corte da **Organização Mundial da Saúde (OMS)** e do **SISVAN (Ministério da Saúde)**:

| Faixa de IMC ($\text{kg/m}^2$) | Classificação | Cor / Indicador Visual |
| :--- | :--- | :--- |
| $< 18,5$ | Baixo peso | Amarelo / Atenção |
| $18,5 \text{ a } 24,9$ | Peso adequado (Eutrofia) | Verde / Dentro da faixa |
| $25,0 \text{ a } 29,9$ | Sobrepeso | Amarelo / Atenção |
| $30,0 \text{ a } 34,9$ | Obesidade Grau I | Laranja / Alerta |
| $35,0 \text{ a } 39,9$ | Obesidade Grau II | Vermelho / Alerta elevado |
| $\ge 40,0$ | Obesidade Grau III | Vermelho escuro / Alerta elevado |

### 2.3. Classificação para Pessoa Idosa ($\ge 60$ anos) — Lipschitz / SISVAN (Ministério da Saúde)
Para usuários com $60\text{ anos}$ ou mais, o sistema **deve trocar automaticamente** a tabela pela referência de **Lipschitz (1994)** adotada oficialmente pelo **Ministério da Saúde (SISVAN)**, pois faixas de adultos superestimam o risco em idosos e subestimam o risco de desnutrição/sarcopenia:

| Faixa de IMC ($\text{kg/m}^2$) | Classificação (60+ anos) | Cor / Indicador Visual |
| :--- | :--- | :--- |
| $< 22,0$ | Baixo peso | Amarelo / Atenção |
| $22,0 \text{ a } 27,0$ | Peso adequado (Eutrofia) | Verde / Dentro da faixa |
| $> 27,0$ | Sobrepeso / Excesso de peso | Laranja / Atenção |

### 2.4. Boas Práticas de UX e Notas Clínicas no App
* **Altura persistente:** O usuário informa a altura uma vez; nos novos registros de peso, ela já vem preenchida, mas permanece editável (importante em idosos devido à redução fisiológica de estatura).
* **Aviso de limitação:** Exibir nota discreta informando que o IMC não diferencia massa muscular de gordura e não se aplica a gestantes ou menores de $20\text{ anos}$ (que utilizam curvas de Z-escore por idade/sexo).
* **Variação entre registros:** Exibir a diferença em $\text{kg}$ em relação à última pesagem (ex.: `−0,8 kg desde 10/11`) e o intervalo de peso saudável estimado para a altura cadastrada.

---

## 3. Regras Clínicas: Glicemia Capilar

Baseadas nas diretrizes da **Sociedade Brasileira de Diabetes (SBD)** e nos protocolos do **Ministério da Saúde (Cadernos de Atenção Básica — Diabetes Mellitus)**.

### 3.1. Campos do Registro de Glicemia
* **Valor:** Número inteiro em $\text{mg/dL}$ (validação recomendada: entre $20$ e $600\text{ mg/dL}$).
* **Momento da Medição (obrigatório para classificar corretamente):**
  1. **Jejum** (mínimo de $8\text{ horas}$ sem ingestão calórica)
  2. **Pré-prandial** (antes da refeição, sem jejum prolongado)
  3. **Pós-prandial (2h após início da refeição)**
  4. **Ao deitar**
  5. **Ao acaso / Outro horário**
* **Contexto / Sintomas (tags rápidas):** *Normal*, *Tremores/Suor*, *Tontura*, *Sede excessiva*, *Após exercício*, *Dose de insulina/medicamento*.

### 3.2. Alertas Universais de Hipoglicemia (Qualquer Perfil ou Horário)
Independentemente do horário ou do diagnóstico do usuário, valores baixos disparam alerta imediato conforme a **SBD**:

| Valor ($\text{mg/dL}$) | Classificação SBD | Orientação na Interface |
| :--- | :--- | :--- |
| $< 54$ | **Hipoglicemia Nível 2 (Clinicamente significativa)** | Alerta vermelho imediato: risco elevado; seguir orientação médica de correção rápida e reavaliar em $15\text{ min}$. |
| $54 \text{ a } 69$ | **Hipoglicemia Nível 1 (Alerta)** | Alerta laranja: valor abaixo do limite seguro ($70\text{ mg/dL}$). |

### 3.3. Modo A: Rastreamento / Sem Diagnóstico de Diabetes (Critérios Diagnósticos SBD)
Usado quando o usuário acompanha a glicose preventivamente (sem diagnóstico prévio):

| Momento | Normal | Faixa de Atenção (Pré-diabetes) | Faixa Elevada (Critério de investigação de DM) |
| :--- | :--- | :--- | :--- |
| **Jejum ($8\text{–}12\text{h}$)** | $< 100\text{ mg/dL}$ | $100 \text{ a } 125\text{ mg/dL}$ | $\ge 126\text{ mg/dL}$ |
| **2h Pós-prandial** | $< 140\text{ mg/dL}$ | $140 \text{ a } 199\text{ mg/dL}$ | $\ge 200\text{ mg/dL}$ |
| **Ao acaso** | — | — | $\ge 200\text{ mg/dL}$ *(especialmente se houver sintomas)* |

> **Nota obrigatória no app:** Uma medição capilar isolada **não confirma diagnóstico** de diabetes; alterações devem ser levadas ao médico para confirmação laboratorial (glicemia plasmática ou $\text{HbA1c}$).

### 3.4. Modo B: Pessoa em Acompanhamento / Tratamento de Diabetes (Metas Terapêuticas SBD)
Quando o usuário marca no perfil que já possui diagnóstico de diabetes, os valores deixam de ser avaliados como "diagnóstico" e passam a refletir as **metas de controle glicêmico da SBD**:

| Momento | Meta Terapêutica (Adulto / Idoso Saudável) | Meta (Idoso Comprometido) | Acima da Meta |
| :--- | :--- | :--- | :--- |
| **Jejum** | $80 \text{ a } 130\text{ mg/dL}$ | $90 \text{ a } 150\text{ mg/dL}$ | $> 130\text{ mg/dL}$ *(ou $> 150$)* |
| **Pré-prandial** | $80 \text{ a } 130\text{ mg/dL}$ | $90 \text{ a } 150\text{ mg/dL}$ | $> 130\text{ mg/dL}$ *(ou $> 150$)* |
| **2h Pós-prandial** | $< 180\text{ mg/dL}$ | $< 180\text{ mg/dL}$ | $\ge 180\text{ mg/dL}$ |
| **Ao deitar** | $90 \text{ a } 150\text{ mg/dL}$ | $100 \text{ a } 180\text{ mg/dL}$ | $> 150\text{ mg/dL}$ *(ou $> 180$)* |

* **Indicador de Tempo no Alvo (TIR estimado):** Nos relatórios e quadros numéricos, calcular o percentual de registros dentro da faixa segura ($70 \text{ a } 180\text{ mg/dL}$), tomando como referência a meta clínica de $> 70\%$ na faixa e $< 4\%$ abaixo de $70\text{ mg/dL}$.

---

## 4. Regras Clínicas e Funcionais: Medicação e Notificações (Google Agenda)

Baseadas nas diretrizes de **Segurança do Paciente e Uso Racional de Medicamentos do Ministério da Saúde / ANVISA** (Protocolo de Segurança na Prescrição, Uso e Administração de Medicamentos).

### 4.1. Cadastro Estruturado do Medicamento (Segurança Terapêutica)
Para reduzir erros de administração e gerar listas fidedignas para o médico, o formulário segue os princípios dos **Certos da Medicação**:

* **Nome do Medicamento:** Campo texto com sugestão rápida (ex.: *Losartana*, *Metformina*, *Anlodipino*, *Insulina NPH*), permitindo informar princípio ativo e nome comercial.
* **Concentração e Forma Farmacêutica:** Ex.: `50 mg — Comprimido`, `850 mg — Comprimido`, `100 UI/mL — Caneta/Frasco`, `Gotas`.
* **Posologia (Dose por tomada):** Ex.: `1 comprimido`, `1/2 comprimido`, `12 unidades`, `20 gotas`.
* **Frequência e Horários:**
  * *Uso contínuo diário* (1x, 2x, 3x ao dia ou a cada $X$ horas, ex.: `08:00` e `20:00`).
  * *Dias específicos da semana* (ex.: Seg/Qua/Sex ou semanal).
  * *Uso por tempo determinado* (com data de início e data de término, ex.: antibióticos ou corticoides por $7\text{ dias}$).
  * *Uso se necessário (SOS)* (sem horário fixo, apenas registro pontual de tomada).
* **Instrução de Administração (Tags rápidas):** *Em jejum*, *Com alimento / após refeição*, *Antes de dormir*, *Aguardar 30 min antes do café*.
* **Finalidade / Indicação (opcional):** Ex.: *Pressão arterial*, *Glicemia*, *Colesterol*, *Outro*.

### 4.2. Registro Diário de Adesão
* **Painel "Doses de Hoje":** Lista cronológica das doses previstas para o dia atual com botões de ação rápida:
  * **Tomei:** Registra e assina (SHA-256) o horário real em que a dose foi tomada.
  * **Pulei / Não tomei:** Registra e assina a omissão com motivo rápido (*Esqueci*, *Acabou o remédio*, *Efeito colateral*, *Orientação médica*).
  * **Dose extra / SOS:** Permite registrar uma tomada fora da grade fixa.
* **Cálculo de Taxa de Adesão:** Percentual de doses tomadas sobre as doses previstas no período ($\text{Adesão} = \frac{\text{Doses Tomadas}}{\text{Doses Previstas}} \times 100$), exibido no relatório médico para ajudar o profissional a diferenciar falha terapêutica de falha de adesão.
* **Aviso de segurança:** Exibir nota orientando a **não dobrar a dose seguinte** em caso de esquecimento sem orientação médica ou farmacêutica.

### 4.3. Integração e Notificações via Google Agenda
Como navegadores web não garantem notificações locais em segundo plano de forma confiável quando a aba está fechada (especialmente no iOS e em sistemas desktop), o **Google Agenda** atua como motor oficial de alarmes e notificações push:

* **Link Direto por Horário (`Google Calendar Event Template`):** Gera URL pré-preenchida (`https://calendar.google.com/calendar/render?action=TEMPLATE`) com `RRULE:FREQ=DAILY`, instruções e opção de **título genérico** (*"Lembrete de medicamento"*) por privacidade (LGPD).
* **Exportação em Lote via Arquivo `.ics` (iCalendar RFC 5545):** Gera o arquivo `cuidado-todo-dia-medicamentos.ics` com eventos recorrentes (`VEVENT`, `RRULE`) e alarmes nativos (`VALARM`, `TRIGGER:-PT0M`), importável no Google Agenda, Apple Calendar e Outlook.

---

## 5. Integração com Pressão Arterial (DBHA 2025)

Para manter consistência visual e clínica entre os módulos, a classificação da pressão arterial em adultos ($\ge 18\text{ anos}$) segue a **Diretriz Brasileira de Hipertensão Arterial (SBC/SBH/SBN — 2025)**, aplicando sempre a regra da faixa mais elevada entre Sistólica (PAS) e Diastólica (PAD):

| Classificação (DBHA 2025 — Faixas de Consultório) | PAS ($\text{mmHg}$) | PAD ($\text{mmHg}$) |
| :--- | :--- | :--- |
| **Pressão Arterial Normal** | $< 120$ | $< 80$ |
| **Pré-hipertensão** | $120 \text{ a } 139$ | $80 \text{ a } 89$ |
| **Hipertensão Estágio 1** | $140 \text{ a } 159$ | $90 \text{ a } 99$ |
| **Hipertensão Estágio 2** | $160 \text{ a } 179$ | $100 \text{ a } 109$ |
| **Hipertensão Estágio 3** | $\ge 180$ | $\ge 110$ |

* **Nota Domiciliar (AMPA / MRPA):** As faixas acima correspondem à referência de consultório (Quadro 3.2). Em medidas domiciliares, a SBC 2025 (Quadro 3.4) considera elevado **$\ge 130/80\text{ mmHg}$**.
* **Fluxo Guiado (3 Etapas):** Checklist de preparo SBC (30 min sem café/cigarro, 5 min sentado em repouso), escolha entre **3 medições com média automática das 2 últimas** (com cronômetro de 60s) ou **1 medição rápida**, e campo opcional de aviso de **batimento irregular**.

---

## 6. Armazenamento (IndexedDB), Validação e Assinatura Criptográfica (SHA-256)

### 6.1. Armazenamento Local em IndexedDB (`CuidadoTodoDiaDB`)
* O armazenamento primário utiliza **IndexedDB nativo** (com fallback automático em `localStorage` caso o navegador restrinja o IndexedDB), eliminando o limite restrito de $\sim 5\text{ MB}$ do `localStorage`.
* **Object Stores:** `profiles`, `bpRecords`, `glucoseRecords`, `anthroRecords`, `medications`, `medLogs` e `settings`.
* **Indicador no Rodapé:** Exibe em tempo real o motor ativo (`IndexedDB` ou `localStorage`) e o total de marcações assinadas.

### 6.2. Assinatura SHA-256 e Cadeia de Hashes (*Hash Chain*)
* Ao salvar qualquer marcação clínica (**Pressão Arterial**, **Glicemia**, **Peso/IMC** ou **Log de Medicação**), o sistema gera uma assinatura criptográfica **SHA-256** sobre um *payload* canônico contendo: `id`, `profileId`, valores clínicos, data/hora da medição (`recordedAt`), carimbo de assinatura (`signedAt`) e o hash do registro anterior da mesma categoria (`prevHash`, iniciando em `GENESIS`).
* A assinatura (`hash`) fica salva no registro e é exibida de forma abreviada (ex.: `#8f3a1c`).

### 6.3. Imutabilidade (*Append-Only*) e Anulação
* **Sem edição ou exclusão:** Após assinada, uma marcação **não pode ser alterada nem apagada**.
* **Anulação com motivo:** Em caso de erro de digitação, o usuário utiliza a ação **Anular** informando o motivo. O registro permanece preservado com o selo **🚫 Anulada** e linha riscada para auditoria (sem quebrar a cadeia de hashes), sendo desconsiderado nos cálculos de médias.

### 6.4. Selos de Validade nas Telas, no Relatório e no PDF
* **✅ Válida (`#xxxxxx`):** Assinatura SHA-256 recalculada e íntegra.
* **🚫 Anulada (`#xxxxxx`):** Assinatura íntegra, marcada pelo usuário como anulada (com motivo visível).
* **⚠️ Inválida / Adulterada:** O hash recalculado não confere com a assinatura original.
* *Nota de transparência:* A assinatura local garante **integridade e detecção de adulteração** (*tamper-evidence*), não substituindo certificação digital ICP-Brasil.

### 6.5. Link Compartilhável Direto ao Relatório (`#relatorio=...`)
* O botão **🔗 Copiar Link do Relatório** compacta os dados filtrados via **LZ-String** acompanhados de um **`bundleHash` (SHA-256 do pacote)**.
* Quem abre o link acessa **diretamente a página de Relatório Médico em Modo Somente Leitura** (sem abas de edição), com validação automática do pacote e de cada marcação exibida no banner de integridade.
* Por privacidade (LGPD), a inclusão de medicamentos no link é **opcional** (desmarcada por padrão).

---

## 7. Estrutura de Dados e Relatório Médico (Sem Gráficos • PDF 1:1)

### 7.1. Modelo de Registro Unificado (JSON / IndexedDB)
```json
{
  "app": "Cuidado Todo Dia",
  "version": 6,
  "profile": {
    "id": "prof-carlos",
    "name": "Carlos (62a)",
    "birthDate": "1964-05-12",
    "heightCm": 170,
    "diabetesMode": "monitoring",
    "elderlyCareLevel": "healthy"
  },
  "medications": [
    {
      "id": "med-c1",
      "name": "Losartana Potássica",
      "strength": "50 mg",
      "form": "Comprimido",
      "dose": "1 comprimido",
      "freq": "daily",
      "times": ["08:00", "20:00"],
      "instructions": "Com água, com ou sem alimentos",
      "purpose": "Pressão arterial",
      "active": true
    }
  ],
  "medLogs": [
    {
      "id": "med-c1_2026-12-12_08:00",
      "medName": "Losartana Potássica",
      "date": "2026-12-12",
      "time": "08:00",
      "status": "taken",
      "signedAt": "2026-12-12T08:04:00-03:00",
      "prevHash": "GENESIS",
      "hash": "a1b2c3d4..."
    }
  ],
  "records": [
    {
      "id": "rec-uuid-1",
      "type": "anthropometry",
      "recordedAt": "2026-12-12T08:00",
      "weightKg": 74.5,
      "heightCm": 170,
      "waistCm": 86,
      "bmi": 25.8,
      "classification": "Peso adequado (Lipschitz)",
      "signedAt": "2026-12-12T08:01:00-03:00",
      "prevHash": "GENESIS",
      "hash": "e5f6a7b8...",
      "annulled": false
    },
    {
      "id": "rec-uuid-2",
      "type": "glucose",
      "recordedAt": "2026-12-12T08:05",
      "value": 108,
      "context": "fasting",
      "tags": ["Normal"],
      "classification": "Na meta (80-130 mg/dL)",
      "signedAt": "2026-12-12T08:06:00-03:00",
      "prevHash": "GENESIS",
      "hash": "9c8d7e6f...",
      "annulled": false
    }
  ]
}
```

### 7.2. Estrutura da Página de Relatório Médico e Exportação PDF 1:1 (WYSIWYG)
* **Página Dedicada e Estritamente Sem Gráficos:** Acessível na aba **🩺 Relatório Médico** ou diretamente via link `#relatorio=...`. Não utiliza gráficos; apresenta os dados separados por tipo (**1. Pressão Arterial**, **2. Glicemia Capilar**, **3. Peso & IMC** e **4. Medicamentos & Adesão**), cada qual com seus KPIs numéricos, nota clínica informativa e tabela cronológica auditada.
* **Filtros de Período:** Hoje (Dia), Últimos 7 dias, Últimos 30 dias, Últimos 90 dias, Último ano, Todo o período ou Datas personalizadas.
* **Cabeçalho e Integridade:** Nome do aplicativo (**Cuidado Todo Dia**), período do relatório, idade calculada, altura atual, regras clínicas ativas e banner de verificação criptográfica SHA-256 (`Pacote #xxxxxxxx`).
* **Exportação PDF Idêntica à Visualização (`html2pdf.js`):** O PDF captura diretamente a folha A4 exibida na tela (`#report-sheet`) com largura fixa de exportação ($794\text{ px}$), preservando exatamente os mesmos cards, badges de classificação/validade, linhas riscadas de anulação e quebras de página limpas (`break-inside: avoid`), com opções de **Baixar PDF**, **Compartilhar PDF (Web Share API)** e **Imprimir (`@media print`)**.
* **Rodapé Legal/Clínico:** *"Registros realizados pelo próprio usuário e assinados localmente com SHA-256 para apoio ao acompanhamento clínico. Este relatório não substitui avaliação, diagnóstico médico ou certificação digital ICP-Brasil (ANVISA RDC 657/2022)."*

---

## 8. Referências Oficiais e Links dos Órgãos de Saúde

### Peso, Altura e IMC
1. **Ministério da Saúde — Protocolos do SISVAN (Sistema de Vigilância Alimentar e Nutricional):**  
   [Protocolos do SISVAN — Gov.br](https://www.gov.br/saude/pt-br/composicao/saps/vigilancia-alimentar-e-nutricional/arquivos/protocolos-do-sistema-de-vigilancia-alimentar-e-nutricional-sisvan)
2. **Ministério da Saúde — Portal SISVAN (Vigilância Alimentar e Nutricional):**  
   [SISVAN — Ministério da Saúde](https://www.gov.br/saude/pt-br/composicao/saps/vigilancia-alimentar-e-nutricional/sisvan)
3. **Referência Científica para Idosos ($\ge 60$ anos) adotada pelo MS:**  
   Lipschitz, D. A. *Screening for nutritional status in the elderly*. Primary Care, v. 21, n. 1, p. 55–67, 1994.
4. **Organização Mundial da Saúde (OMS / WHO) — Classificação de IMC Adulto:**  
   [WHO — Obesity and Overweight Fact Sheet](https://www.who.int/news-room/fact-sheets/detail/obesity-and-overweight)

### Glicemia e Diabetes
5. **Sociedade Brasileira de Diabetes (SBD) — Metas de Controle Glicêmico:**  
   [Diretriz SBD — Metas de Controle Glicêmico](https://diretriz.diabetes.org.br/metas-de-controle-glicemico/)
6. **Sociedade Brasileira de Diabetes (SBD) — Diagnóstico de Diabetes Mellitus:**  
   [Diretriz SBD — Diagnóstico de Diabetes Mellitus](https://diretriz.diabetes.org.br/diagnostico-de-diabetes-mellitus/)
7. **Ministério da Saúde — Estratégias para o Cuidado da Pessoa com Doença Crônica: Diabetes Mellitus (Caderno de Atenção Básica nº 36):**  
   [Caderno de Atenção Básica nº 36 — BVS Ministério da Saúde](https://bvsms.saude.gov.br/bvs/publicacoes/estrategias_cuidado_pessoa_diabetes_mellitus_cab36.pdf)

### Segurança e Uso Racional de Medicamentos
8. **Ministério da Saúde / ANVISA — Protocolo de Segurança na Prescrição, Uso e Administração de Medicamentos:**  
   [Protocolo de Segurança na Prescrição, Uso e Administração de Medicamentos — Gov.br](https://www.gov.br/saude/pt-br/composicao/saes/dahu/seguranca-do-paciente/protocolo-de-seguranca-na-prescricao-uso-e-administracao-de-medicamentos)
9. **Ministério da Saúde — Uso Racional de Medicamentos:**  
   [Uso Racional de Medicamentos — Gov.br](https://www.gov.br/saude/pt-br/composicao/sectics/daf/uso-racional-de-medicamentos)
10. **Organização Mundial da Saúde (OMS / WHO) — Medication Without Harm (Global Patient Safety Challenge):**  
    [WHO — Medication Without Harm](https://www.who.int/initiatives/medication-without-harm)

### Pressão Arterial e Regulação
11. **Sociedade Brasileira de Cardiologia (SBC) — Diretriz Brasileira de Hipertensão Arterial 2025:**  
    [Diretriz Brasileira de Hipertensão Arterial 2025 — Arquivos Brasileiros de Cardiologia (SciELO)](https://www.scielo.br/j/abc/a/BXT7Vk4B9VKQnJFsJhgJ4Hn/?lang=pt)
12. **Ministério da Saúde / CONITEC — Protocolo Clínico e Diretrizes Terapêuticas (PCDT) de Hipertensão Arterial Sistêmica:**  
    [PCDT Hipertensão Arterial Sistêmica — Gov.br / CONITEC](https://www.gov.br/conitec/pt-br/midias/protocolos/pcdt-hipertensao-arterial-sistemica.pdf)
13. **ANVISA — Software como Dispositivo Médico (RDC 657/2022):**  
    [RDC 657/2022 — ANVISA](https://antigo.anvisa.gov.br/documents/10181/5141677/RDC_657_2022_COMP.pdf/d2da154d-bd76-40ba-87ee-3d9baadb5dd3)