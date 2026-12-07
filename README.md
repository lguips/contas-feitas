# Contas Feitas

Ferramentas financeiras e trabalhistas num app só. A primeira é um **simulador de financiamento**, que compara as tabelas Price e SAC e mostra quanto se economiza com amortização extra.

> **Em desenvolvimento.** As regras de cálculo do financiamento estão prontas e testadas. A interface é a próxima etapa, então ainda não há demo no ar.

## Andamento

- [x] Fundação: projeto, rotas, lint, hooks do Git e CI
- [x] Cálculos do financiamento e testes
- [ ] Navegação, formulário e resumo Price × SAC
- [ ] Tabela de parcelas e gráficos
- [ ] Amortização extra na tela e link compartilhável
- [ ] Visual e publicação

Depois do financiamento vêm o 13º salário, as férias e um calendário de feriados.

## O que o cálculo já faz

- Tabelas Price e SAC, mês a mês.
- Amortização extra mensal, reduzindo o prazo.
- Comparação de juros entre os dois sistemas e economia gerada pelo extra.
- Totais por ano de contrato, para os gráficos.
- Conversão entre taxa anual e mensal por juros compostos.
- Validação das entradas, com mensagem por campo.

## Decisões técnicas

- **Dinheiro em centavos inteiros.** Somas e subtrações ficam exatas, sem o erro de `0.1 + 0.2`.
- **Um arredondamento só.** Os juros de cada mês são arredondados para o centavo, meio para cima. A última parcela absorve a diferença, e o saldo fecha em zero.
- **Taxa efetiva.** A taxa anual vira mensal por `(1 + a)^(1/12) − 1`, e não dividindo por 12.
- **Regras separadas da interface.** As pastas `core/` são TypeScript puro, e o ESLint proíbe importar o Vue nelas.
- **Uma pasta por ferramenta.** Uma ferramenta não importa outra, só o que está em `shared/`.

## Como os cálculos são testados

- Tabelas de referência calculadas à mão, conferidas centavo por centavo.
- Propriedades que valem para qualquer entrada (saldo final zero, soma das amortizações igual ao valor financiado) em vários cenários.
- Um caso realista: R$ 300.000,00 a 10,5% a.a. em 360 meses dá parcela Price de R$ 2.638,52, o mesmo valor da Calculadora do Cidadão, do Banco Central.
- Cobertura mínima de 95% nas pastas `core/`, exigida no CI.

## O que fica de fora

Seguros (MIP e DFI), taxa de administração, correção por TR ou IPCA, CET, FGTS e a opção de reduzir a parcela na amortização extra. O simulador é educativo, não uma proposta de banco.

## Como rodar

Precisa do Node.js 22.22.1 ou mais novo da linha 22, ou 24.12 em diante.

```bash
npm install
npm run dev
```

| Comando                 | O que faz                                 |
| ----------------------- | ----------------------------------------- |
| `npm run test`          | Roda os testes                            |
| `npm run test:coverage` | Roda os testes com relatório de cobertura |
| `npm run lint`          | Verifica o código e corrige o que der     |
| `npm run type-check`    | Confere os tipos                          |
| `npm run build`         | Gera a versão de produção                 |

## Organização

```
src/
  features/    uma pasta por ferramenta (financing/)
  shared/      o que é comum às ferramentas e ao layout
  router/      rotas e lista de ferramentas
  views/       início e página não encontrada
  styles/      cores e temas
```

## Stack

Vue 3, TypeScript, Vite, Vue Router, Tailwind CSS v4, shadcn-vue, Vitest, ESLint, Prettier, Husky, commitlint e GitHub Actions.

As decisões completas estão no [PLANO.md](PLANO.md), e o passo a passo no [TAREFAS.md](TAREFAS.md).
