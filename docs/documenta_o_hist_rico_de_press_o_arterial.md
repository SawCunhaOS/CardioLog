# Cuidado Todo Dia: histórico de pressão arterial (GitHub Pages)

> *Meu cuidado, minha vida.* (antes chamado CardioLog)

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

## 📏 Técnica de Medida e Referência Domiciliar (SBC 2025)

* **Antes de medir (Fig. 3.1):** 30 min sem fumar, comer ou tomar café; 90 min sem exercício; bexiga vazia, sem falar; sentado há 5 min, costas apoiadas, pernas descruzadas, pés no chão; braço sem roupa, apoiado na altura do coração, palma para cima; manguito do tamanho do braço; aparelho automático de braço validado. Na primeira vez, medir os dois braços e usar o de maior valor.
* **Série (Quadro 3.1):** três medidas com 1 minuto de intervalo, usando a **média das duas últimas**; diferença maior que 10 mmHg pede uma medida adicional. O app também aceita 1 medição para checagens rápidas.
* **Referência domiciliar (Quadro 3.4):** em casa, a SBC considera a pressão elevada a partir de **130 e/ou 80 mmHg**. As classificações do app usam as faixas de consultório (Quadro 3.2) apenas como referência; a interpretação é do médico. A automedida serve como triagem (seção 3.7.1).

---

## 🏠 Registro MRPA (Diretriz de Medidas da PA 2023, Parte 4)

- Dia 0 (instalação) fora das médias; depois 4, 5 ou 6 dias.
- 3 medidas de manhã e 3 no fim da tarde ou à noite, após 5 min de repouso, antes das refeições e do anti-hipertensivo.
- Aceito com pelo menos 14 (4 dias), 15 (5 dias) ou 18 (6 dias) medidas válidas, com medidas em todos os dias nos dois períodos; ideal 24 a 36.
- Excluídas as discrepantes: PAD > 140 ou < 40, PAS < 70 ou > 250, pressão de pulso < 20 ou > 100, PAS menor que a PAD vizinha ou PAD maior que a PAS vizinha.
- Relatório: médias total, diárias, de manhã e de noite; referência de anormalidade ≥ 130 e/ou ≥ 80 mmHg; ressalva de que a avaliação é do médico assistente. O app não tira conclusão.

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
* **Link Somente Leitura (`#/compartilhado?d=...`):** Compacta os dados filtrados (incluindo a data de nascimento do perfil) na própria URL usando **LZ-String**, permitindo visualização segura sem edição.
* **Resumo para WhatsApp:** Texto formatado com médias, turnos e última medição pronto para envio.
* **Exportação para Planilha (CSV):** Compatível com Excel e Google Sheets (UTF-8 com BOM).
* **Backup e Restauração (JSON):** Preserva todas as medições e a data de nascimento do perfil.
* **Backup no Google Drive:**
  * *Opção 1 (Sem configuração):* Compartilhamento nativo do celular (Web Share API) para enviar JSON ou PDF direto ao app do Google Drive.
  * *Opção 2 (Conectar ao Google):* Upload direto via `drive.file` usando Google Identity Services, com o `Client ID` do site configurado no deploy.

---

## 🛠️ Tecnologias Utilizadas

* **React 19 + TypeScript + Vite**, com rotas (`react-router`) por hash: Hoje, Histórico, Exportar e Compartilhado
* **Idiomas:** português (Brasil), inglês e espanhol; datas e horas no formato de cada idioma (`Intl`), por exemplo 11/12/2026 em pt-BR e es, 12/11/2026 em inglês
* **CSS próprio com tokens** em `:root` (tema Dose; modo escuro via `[data-mode="dark"]`), sem Tailwind
* **Chart.js** (gráficos interativos com linhas de referência dinâmicas)
* **jsPDF & jsPDF-AutoTable** (relatórios PDF, carregados só quando pedidos)
* **LZ-String** (compactação de dados para links compartilháveis)
* **Google Identity Services** (carregado sob demanda para upload direto no Google Drive)
* **PWA:** manifest e service worker, para instalar e abrir sem conexão

---

## 🌐 Como Publicar no GitHub Pages

1. Acesse **Settings > Pages** no repositório.
2. Em **Build and deployment > Source**, selecione **GitHub Actions**.
3. Cada push na branch `main` roda `.github/workflows/deploy.yml`: lint, testes, build e publicação da pasta `dist`.
4. O site fica disponível em `https://seu-usuario.github.io/<repositorio>/` (os caminhos são relativos, então funciona em qualquer subpasta).

---

## ☁️ Como Configurar o Envio Direto ao Google Drive (dono do site, uma vez)

Os usuários só clicam em **Conectar ao Google e enviar backup**. Quem publica o site configura o Client ID uma única vez:

1. No [Google Cloud Console](https://console.cloud.google.com/), crie um projeto e ative a **Google Drive API** (*APIs e Serviços > Biblioteca*).
2. Configure a **Tela de permissão OAuth** (tipo *Externo*, escopo `.../auth/drive.file`) e **publique** o app (*Em produção*). Em modo *Teste*, só os e-mails cadastrados como testadores conseguem entrar. O escopo `drive.file` não é sensível: o app só enxerga os arquivos que ele mesmo cria.
3. Em **Credenciais**, crie um **ID do cliente OAuth** do tipo *Aplicativo da Web*, com as **Origens JavaScript autorizadas** `https://cuidadotododia.sawcunhaos.com.br` e, para testar localmente, `http://localhost:5173`.
4. No repositório do GitHub, em **Settings > Secrets and variables > Actions > Variables**, crie a variável `GOOGLE_CLIENT_ID` com o Client ID. O próximo deploy já mostra o botão.
5. Para desenvolvimento local, crie `.env.local` (ignorado pelo git) com `VITE_GOOGLE_CLIENT_ID=<seu Client ID>`.

O Client ID é público por natureza (aparece no navegador de quem usa o site); não é uma senha. Ele fica fora do código-fonte para que cada publicação use o seu.
