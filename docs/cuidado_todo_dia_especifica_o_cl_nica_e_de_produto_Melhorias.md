# Cuidado Todo Dia — Especificação de Produto e Regras Clínicas

> **Subtítulo oficial:** *Acompanhamento pessoal de medicamentos, pressão e glicose*  
> **Arquitetura:** Aplicação web local-first (sem cadastro obrigatório, armazenamento local no navegador com exportação/importação JSON e geração de relatórios em PDF para consulta médica).

---

## 1. Visão Geral do Sistema

O **Cuidado Todo Dia** evolui de um registrador de pressão arterial para um diário pessoal integrado de saúde, mantendo a simplicidade de uso e o rigor técnico nas classificações exibidas ao usuário e impressas nos relatórios médicos.

### Módulos do Sistema
1. **Perfil Básico (Configuração Única / Editável):** Data de nascimento (para diferenciar automaticamente regras de **adulto** e **idoso $\ge 60$ anos**), altura em centímetros e contexto clínico opcional (ex.: *sem diagnóstico de diabetes*, *em acompanhamento/tratamento para diabetes*).
2. **Pressão Arterial e Frequência Cardíaca** *(módulo existente, alinhado à DBHA 2025)*.
3. **Peso, Altura e Antropometria (Novo):** Registro de peso, altura (pré-preenchida com a última registrada) e circunferência abdominal opcional, com cálculo automático de **IMC** e **Relação Cintura-Estatura (RCEst)**.
4. **Glicemia Capilar (Novo):** Registro de glicose em $\text{mg/dL}$ vinculado ao **momento da medição** (jejum, pré-prandial, 2h pós-prandial, ao deitar ou ao acaso) e ao perfil de acompanhamento.
5. **Medicamentos e Relatório Unificado:** Histórico de doses e geração de PDF consolidado para levar à consulta.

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
|---|---|---|
| $< 18,5$ | Baixo peso | Amarelo / Atenção |
| $18,5 \text{ a } 24,9$ | Peso adequado (Eutrofia) | Verde / Dentro da faixa |
| $25,0 \text{ a } 29,9$ | Sobrepeso | Amarelo / Atenção |
| $30,0 \text{ a } 34,9$ | Obesidade Grau I | Laranja / Alerta |
| $35,0 \text{ a } 39,9$ | Obesidade Grau II | Vermelho / Alerta elevado |
| $\ge 40,0$ | Obesidade Grau III | Vermelho escuro / Alerta elevado |

### 2.3. Classificação para Pessoa Idosa ($\ge 60$ anos) — Lipschitz / SISVAN (Ministério da Saúde)
Para usuários com $60\text{ anos}$ ou mais, o sistema **deve trocar automaticamente** a tabela pela referência de **Lipschitz (1994)** adotada oficialmente pelo **Ministério da Saúde (SISVAN)**, pois faixas de adultos superestimam o risco em idosos e subestimam o risco de desnutrição/sarcopenia:

| Faixa de IMC ($\text{kg/m}^2$) | Classificação (60+ anos) | Cor / Indicador Visual |
|---|---|---|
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
|---|---|---|
| $< 54$ | **Hipoglicemia Nível 2 (Clinicamente significativa)** | Alerta vermelho imediato: risco elevado; seguir orientação médica de correção rápida e reavaliar em $15\text{ min}$. |
| $54 \text{ a } 69$ | **Hipoglicemia Nível 1 (Alerta)** | Alerta laranja: valor abaixo do limite seguro ($70\text{ mg/dL}$). |

### 3.3. Modo A: Rastreamento / Sem Diagnóstico de Diabetes (Critérios Diagnósticos SBD)
Usado quando o usuário acompanha a glicose preventivamente (sem diagnóstico prévio):

| Momento | Normal | Faixa de Atenção (Pré-diabetes) | Faixa Elevada (Critério de investigação de DM) |
|---|---|---|---|
| **Jejum ($8\text{–}12\text{h}$)** | $< 100\text{ mg/dL}$ | $100 \text{ a } 125\text{ mg/dL}$ | $\ge 126\text{ mg/dL}$ |
| **2h Pós-prandial** | $< 140\text{ mg/dL}$ | $140 \text{ a } 199\text{ mg/dL}$ | $\ge 200\text{ mg/dL}$ |
| **Ao acaso** | — | — | $\ge 200\text{ mg/dL}$ *(especialmente se houver sintomas)* |

> **Nota obrigatória no app:** Uma medição capilar isolada **não confirma diagnóstico** de diabetes; alterações devem ser levadas ao médico para confirmação laboratorial (glicemia plasmática ou $\text{HbA1c}$).

### 3.4. Modo B: Pessoa em Acompanhamento / Tratamento de Diabetes (Metas Terapêuticas SBD)
Quando o usuário marca no perfil que já possui diagnóstico de diabetes, os valores deixam de ser avaliados como "diagnóstico" e passam a refletir as **metas de controle glicêmico da SBD**:

| Momento | Meta Terapêutica (Adulto / Idoso Saudável) | Meta (Idoso Comprometido) | Acima da Meta |
|---|---|---|---|
| **Jejum** | $80 \text{ a } 130\text{ mg/dL}$ | $90 \text{ a } 150\text{ mg/dL}$ | $> 130\text{ mg/dL}$ *(ou $> 150$)* |
| **Pré-prandial** | $80 \text{ a } 130\text{ mg/dL}$ | $90 \text{ a } 150\text{ mg/dL}$ | $> 130\text{ mg/dL}$ *(ou $> 150$)* |
| **2h Pós-prandial** | $< 180\text{ mg/dL}$ | $< 180\text{ mg/dL}$ | $\ge 180\text{ mg/dL}$ |
| **Ao deitar** | $90 \text{ a } 150\text{ mg/dL}$ | $100 \text{ a } 180\text{ mg/dL}$ | $> 150\text{ mg/dL}$ *(ou $> 180$)* |

* **Indicador de Tempo no Alvo (TIR estimado):** Nos relatórios e gráficos, calcular o percentual de registros dentro da faixa segura ($70 \text{ a } 180\text{ mg/dL}$), tomando como referência a meta clínica de $> 70\%$ na faixa e $< 4\%$ abaixo de $70\text{ mg/dL}$.

---

## 4. Integração com Pressão Arterial (DBHA 2025)

Para manter consistência visual e clínica entre os módulos, a classificação da pressão arterial em adultos ($\ge 18\text{ anos}$) segue a **Diretriz Brasileira de Hipertensão Arterial (SBC/SBH/SBN — 2025)**, aplicando sempre a regra da faixa mais elevada entre Sistólica (PAS) e Diastólica (PAD):

| Classificação (DBHA 2025) | PAS ($\text{mmHg}$) | PAD ($\text{mmHg}$) |
|---|---|---|
| **Pressão Arterial Normal** | $< 120$ | $< 80$ |
| **Pré-hipertensão** | $120 \text{ a } 139$ | $80 \text{ a } 89$ |
| **Hipertensão Estágio 1** | $140 \text{ a } 159$ | $90 \text{ a } 99$ |
| **Hipertensão Estágio 2** | $160 \text{ a } 179$ | $100 \text{ a } 109$ |
| **Hipertensão Estágio 3** | $\ge 180$ | $\ge 110$ |

---

## 5. Estrutura de Dados e Relatório PDF

### 5.1. Modelo de Registro Unificado (JSON / LocalStorage)
```json
{
  "app": "cuidado-todo-dia",
  "version": 2,
  "profile": {
    "birthDate": "1964-05-12",
    "heightCm": 170,
    "diabetesMode": "monitoring",
    "elderlyCareLevel": "healthy"
  },
  "records": [
    {
      "id": "uuid",
      "type": "anthropometry",
      "timestamp": "2026-12-12T08:00:00-03:00",
      "weightKg": 74.5,
      "heightCm": 170,
      "waistCm": 86,
      "bmi": 25.8,
      "classification": "Eutrofia (Idoso - Lipschitz)"
    },
    {
      "id": "uuid",
      "type": "glucose",
      "timestamp": "2026-12-12T08:05:00-03:00",
      "valueMgDl": 108,
      "context": "fasting",
      "tags": ["normal"],
      "classification": "Dentro da meta (80-130 mg/dL)"
    }
  ]
}
```

### 5.2. Estrutura do Relatório Médico (PDF)
* **Cabeçalho:** Nome do aplicativo (**Cuidado Todo Dia**), período do relatório, idade calculada, altura atual e modo de acompanhamento glicêmico ativo.
* **Resumo Executivo:** Médias e extremos (mínimo/máximo) de **Pressão Arterial**, **Glicemia** (separada por Jejum e Pós-prandial) e **Evolução de Peso/IMC**.
* **Gráficos de Tendência:** Linhas temporais com faixas de referência sombreadas em verde.
* **Tabela Cronológica:** Listagem limpa com data, hora, valor, classificação oficial e observações/medicamentos associados.
* **Rodapé Legal/Clínico:** *"Registros realizados pelo próprio usuário para apoio ao acompanhamento clínico. Este relatório não substitui avaliação ou diagnóstico médico."*

---

## 6. Referências Oficiais e Links dos Órgãos de Saúde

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

### Pressão Arterial (Integração)
8. **Sociedade Brasileira de Cardiologia (SBC) — Diretriz Brasileira de Hipertensão Arterial 2025:**  
   [Diretriz Brasileira de Hipertensão Arterial 2025 — Arquivos Brasileiros de Cardiologia (SciELO)](https://www.scielo.br/j/abc/a/BXT7Vk4B9VKQnJFsJhgJ4Hn/?lang=pt)
9. **Ministério da Saúde / CONITEC — Protocolo Clínico e Diretrizes Terapêuticas (PCDT) de Hipertensão Arterial Sistêmica:**  
   [PCDT Hipertensão Arterial Sistêmica — Gov.br / CONITEC](https://www.gov.br/conitec/pt-br/midias/protocolos/pcdt-hipertensao-arterial-sistemica.pdf)