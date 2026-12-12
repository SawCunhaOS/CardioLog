# Histórico de Pressão Arterial (GitHub Pages)

Aplicação web **100% estática**, gratuita, responsiva e focada em privacidade para acompanhamento diário de pressão arterial, frequência cardíaca e bem-estar emocional — agora com **mapeamento automático por idade** a partir da data de nascimento. Projetada em arquivo único (`index.html`) para rodar diretamente no **GitHub Pages**, sem necessidade de servidor backend ou cadastro.

---

## 🎯 Objetivos do Projeto

* **Acompanhamento diário estruturado:** Facilitar o registro das medições nos três turnos do dia (**Manhã, Tarde e Noite**) com alertas visuais e notificações.
* **Classificação personalizada por idade:** Calcular automaticamente a idade exata do perfil a partir da data de nascimento para aplicar padrões clínicos adequados de pressão arterial e frequência cardíaca em repouso.
* **Contexto clínico e emocional:** Associar cada medição ao braço utilizado, posição, uso de medicação e estado emocional/sintomas (ex.: *estresse no trabalho*, *ansiedade*, *dor de cabeça*) para identificar gatilhos reais.
* **Apoio a consultas médicas:** Consolidar o histórico em estatísticas clínicas, gráficos com linhas de referência dinâmicas e relatórios prontos em **PDF**, **CSV** ou **WhatsApp**.
* **Privacidade e portabilidade:** Manter todos os dados armazenados localmente no navegador (`localStorage`), com opções práticas de backup e restauração em **JSON**, link somente leitura e envio para o **Google Drive**.

---

## 🩺 Padrões Clínicos por Idade (Referências)

O sistema utiliza a data de nascimento do perfil ativo para classificar automaticamente cada medição de **Pressão Arterial (PA)** e **Batimentos Cardíacos em Repouso (BPM)**, além de calcular a **Frequência Cardíaca Máxima** ($FC_{máx} = 220 - \text{idade}$) e a **Zona Alvo de Exercício (50% a 85%)** para maiores de 13 anos.

> **Fontes de referência:** Diretriz Brasileira de Hipertensão Arterial (**SBC 2025**), Protocolos **CONITEC/Ministério da Saúde**, **American Heart Association (AHA)** e **NIH/NCBI**.

### 1. Pediatria (< 13 anos) — Triagem Aproximada
| Faixa Etária | Pressão Esperada (mmHg) | Batimentos em Repouso (BPM) | Observação |
| :--- | :--- | :--- | :--- |
| **Recém-nascido (0 a 1 mês)** | 60–90 / 30–60 | 100–160 BPM | Triagem aproximada |
| **Lactente (1 a 11 meses)** | 80–100 / 50–65 | 80–140 BPM | Triagem aproximada |
| **Criança (1 a 3 anos)** | 80–100 / 50–65 | 80–130 BPM | Triagem aproximada |
| **Pré-escolar (4 a 5 anos)** | 90–105 / 55–70 | 80–110 BPM | Triagem aproximada |
| **Escolar (6 a 12 anos)** | 95–115 / 60–75 | 70–100 BPM | Triagem aproximada |

*⚠️ **Aviso pediátrico:** Em crianças menores de 13 anos, o diagnóstico definitivo de hipertensão depende de tabelas de percentis considerando idade, sexo e estatura (AHA / SBP).*

### 2. Adolescentes, Adultos e Idosos (≥ 13 anos)
| Faixa Etária | PA Normal / Meta (mmHg) | Classificação de Referência | Batimentos em Repouso |
| :--- | :--- | :--- | :--- |
| **Adolescente (13 a 17 anos)** | Normal: `< 120 / 80` | Elevada: `120–129 / <80` · HAS Estágio 1: `130–139 / 80–89` · HAS Estágio 2: `≥ 140 / 90` | 60–100 BPM |
| **Adulto (18 a 64 anos)** | Normal: `< 120 / 80`<br>Meta SBC 2025: `< 130 / 80` | Pré-hipertensão: `120–139 / 80–89` (`130–139/80–89` = alto risco) · HAS 1: `140–159 / 90–99` · HAS 2: `160–179 / 100–109` · HAS 3 / Crise: `≥ 180 / 110` | 60–100 BPM |
| **Idoso (65 a 79 anos)** | Meta: `< 130 / 80` *(ou `< 140 / 80`)* | Diagnóstico de HAS `≥ 140 / 90`. Meta `< 130/80` se hígido e bem tolerado. | 60–100 BPM |
| **Idoso (≥ 80 anos)** | Meta: `< 140 / 90` | Diagnóstico de HAS `≥ 140 / 90`. Meta individualizada, com alerta para evitar PAS `< 120–130` caso haja tontura ou risco de queda. | 60–100 BPM |

*(Caso a data de nascimento não seja informada, o aplicativo utiliza o padrão **Adulto 18–64 anos — SBC 2025** como referência e exibe um banner discreto para preenchimento rápido.)*

---

## ✅ Funcionalidades Implementadas

### 1. Perfis, Idade e Experiência de Uso Diário
* **Múltiplos Perfis com Data de Nascimento:** Crie, alterne e gerencie históricos independentes (ex.: *Meu Perfil*, *Mãe*, *Pai*), cada um com sua própria data de nascimento e cálculo automático de idade exibido no cabeçalho.
* **Card "Padrão de Referência para sua Idade":** Exibe de forma clara a faixa etária detectada, pressão esperada/meta, batimentos em repouso, FC máxima, zona alvo de exercício e notas clínicas específicas.
* **Painel de Lembretes (Manhã / Tarde / Noite):** Cards interativos exibindo o status das 3 medições diárias (*Concluído*, *Pendente* ou *Agendado*), com horários configuráveis e suporte a notificações do navegador.
* **Modo Claro e Escuro (Dark Mode):** Alternância de tema com persistência automática.
* **Edição e Exclusão de Registros:** Correção rápida de qualquer medição salva diretamente pelo formulário.

### 2. Recursos Clínicos e Emocionais
* **Registro Detalhado:** Sistólica, Diastólica, Batimentos (BPM), Data/Hora, Braço (*Esquerdo/Direito*), Posição (*Sentado/Deitado/Em pé*) e Medicação (*Antes/Após/Não se aplica*).
* **Sentimentos e Observações:** Chips rápidos clicáveis (*Calmo*, *Irritado / Estressado*, *Ansioso*, *Cansado*, *Dor de cabeça*, *Tontura*, *Feliz / Bem*, *Agitado*) e campo livre para detalhar o momento.
* **Classificação Automática (PA e BPM):** Badges coloridas na tabela indicando a faixa de pressão e se os batimentos estão *Abaixo*, *Normal* ou *Acima* para a idade do perfil.
* **Dashboard Estatístico:** Média Sistólica, Média Diastólica, Média de BPM, **PAM** (Pressão Arterial Média), valores Mínimos/Máximos e total de registros.
* **Comparativo por Turno:** Médias separadas para **Manhã (05h–11h59)**, **Tarde (12h–17h59)** e **Noite (18h–04h59)**.
* **Correlação Emocional:** Painel automático que calcula a pressão média para cada sentimento registrado, ordenado da maior para a menor sistólica.

### 3. Gráfico Dinâmico e Filtros Combináveis
* **Gráfico Interativo (Chart.js):** Evolução de Sistólica, Diastólica e BPM com **linhas de referência tracejadas que se adaptam dinamicamente à faixa etária** do perfil.
* **Filtros Combináveis:** Filtre simultaneamente por **Período** (7, 15, 30 dias ou tudo), **Turno** (Manhã/Tarde/Noite), **Sentimento**, **Faixa de Pressão** (adaptada à idade) e **Busca textual** nas observações.

### 4. Exportação, Backup e Compartilhamento
* **Relatório Médico em PDF (jsPDF + AutoTable):** Inclui perfil, idade, data de nascimento, padrão de referência para a idade, médias gerais, resumo por turno, resumo emocional, imagem do gráfico e tabela completa com classificação de PA e BPM.
* **Link Somente Leitura (`#share=...`):** Compacta os dados filtrados (incluindo a data de nascimento do perfil) na própria URL usando **LZ-String**, permitindo visualização segura sem edição.
* **Resumo para WhatsApp:** Texto formatado com médias, turnos e última medição pronto para envio.
* **Exportação para Planilha (CSV):** Compatível com Excel e Google Sheets (UTF-8 com BOM).
* **Backup e Restauração (JSON):** Preserva todas as medições e a data de nascimento do perfil.
* **Backup no Google Drive:**
  * *Opção 1 (Sem configuração):* Compartilhamento nativo do celular (Web Share API) para enviar JSON ou PDF direto ao app do Google Drive.
  * *Opção 2 (API OAuth 2.0):* Upload direto via `drive.file` usando Google Identity Services e um `Client ID` próprio.

---

## 🛠️ Tecnologias Utilizadas (via CDN)

* **HTML5 + JavaScript (ES6+)** em arquivo único (`index.html`)
* **CSS próprio com tokens** em `:root` (tema Dose; modo escuro via `[data-mode="dark"]`), sem Tailwind
* **Chart.js** (gráficos interativos com linhas de referência dinâmicas)
* **jsPDF & jsPDF-AutoTable** (geração de relatórios PDF)
* **LZ-String** (compactação de dados para links compartilháveis)
* **Google Identity Services** (carregado sob demanda para upload direto no Google Drive)

---

## 🌐 Como Publicar no GitHub Pages

1. Crie um repositório no GitHub (ex.: `historico-pressao`).
2. Adicione o arquivo `index.html` na raiz do repositório (e salve este arquivo como `README.md`).
3. Acesse **Settings > Pages** no repositório.
4. Em **Build and deployment > Source**, selecione **Deploy from a branch**, escolha `main` e a pasta `/ (root)`, depois clique em **Save**.
5. Em cerca de 1 minuto o site estará disponível em `https://seu-usuario.github.io/historico-pressao/`.

---

## ☁️ Como Configurar o Upload Direto no Google Drive (Opcional)

Se quiser usar a **Opção 2 (Upload Direto via API)** dentro do modal do Google Drive:

1. Acesse o [Google Cloud Console](https://console.cloud.google.com/) e crie um projeto gratuito.
2. Ative a **Google Drive API** em *APIs e Serviços > Biblioteca*.
3. Configure a **Tela de permissão OAuth** (tipo *Externo*, adicione seu e-mail como usuário de teste e o escopo `.../auth/drive.file`).
4. Em **Credenciais**, crie um **ID do cliente OAuth** do tipo *Aplicativo da Web*.
5. Em **Origens JavaScript autorizadas**, adicione o domínio do seu site (ex.: `https://seu-usuario.github.io`).
6. Copie o **Client ID** gerado e cole no campo correspondente no modal **Backup Google Drive** do site.

---

> **Aviso:** Esta é uma ferramenta de registro pessoal baseada em diretrizes clínicas públicas (SBC 2025, CONITEC/MS, AHA e NIH/NCBI). Os dados ficam salvos localmente no navegador do usuário e não substituem acompanhamento ou avaliação médica.