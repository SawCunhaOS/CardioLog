<img src="docs/brand/logo.svg" alt="Cuidado Todo Dia" height="64">

# Cuidado Todo Dia

*Meu cuidado, minha vida.* Acompanhamento pessoal de medicamentos, pressão e glicose.

https://cuidadotododia.sawcunhaos.com.br

Acompanhe sua pressão arterial, frequência cardíaca e como você se sentiu no dia. Gráficos por período, relatórios médicos em PDF e backups no Google Drive, sem cadastro. Em português, inglês e espanhol.

- Medição guiada pela técnica da SBC 2025, com 1 ou 3 medidas (média das duas últimas).
- Percentual dentro da referência e comparação com o período anterior.
- Aviso de batimento irregular do aparelho.
- Registro no formato MRPA (4 a 6 dias) com relatório para o médico.
- Medicamentos copiados da receita (dose, horários, dias, período, instruções), com "Doses de hoje" e adesão.
- Avisos de medição e de remédio na agenda do celular (`.ics`).
- Glicemia capilar por momento da medida (SBD), com alerta de hipoglicemia.
- Peso, IMC e relação cintura/altura, com a referência do SISVAN por idade.
- Dados no IndexedDB do navegador, sem limite prático de tamanho.
- Verificação de integridade SHA-256 em cadeia; registros são anulados com motivo, não apagados.
- Relatório com pressão, glicemia, peso e medicamentos: PDF, impressão e link somente leitura com código do pacote.
- Exporta até 10 anos de dados.

```bash
npm install
npm run dev     # desenvolvimento
npm test        # testes
npm run build   # build em dist/
```

Publicação: GitHub Pages via GitHub Actions a cada push em `main`. Detalhes em `docs/`.

Ferramenta de registro pessoal; não substitui avaliação médica.
