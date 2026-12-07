# Contas Feitas

[![CI](https://github.com/lguips/contas-feitas/actions/workflows/ci.yml/badge.svg)](https://github.com/lguips/contas-feitas/actions/workflows/ci.yml)

Ferramentas financeiras e trabalhistas num app só, sem cadastro e sem servidor: as contas são feitas no navegador. A primeira é um **simulador de financiamento**, que compara as tabelas Price e SAC e mostra quanto se economiza com amortização extra.

**[Abrir a demo](https://lguips.github.io/contas-feitas/)** · [ver uma simulação pronta](https://lguips.github.io/contas-feitas/financiamento?valor=300000&taxa=10.5&unidade=aa&prazo=360&extra=500)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/financiamento-escuro.png">
  <img alt="Simulador de financiamento: formulário à esquerda e, à direita, a comparação entre Price e SAC, a economia com amortização extra e o gráfico do saldo devedor" src="docs/financiamento-claro.png">
</picture>

## O simulador

- Compara Price e SAC: parcelas, total de juros e total pago, recalculando enquanto você digita.
- Aceita amortização extra mensal e mostra os meses e os juros economizados.
- Traz os gráficos do saldo devedor e de juros × amortização (somado por ano em prazos acima de 60 meses) e a tabela mês a mês.
- Gera um link que reproduz a simulação.
- Funciona no celular e no desktop, em tema claro ou escuro.

## Como rodar

Precisa do Node.js 22.22.1 ou mais novo da linha 22, ou 24.12 em diante.

```bash
git clone https://github.com/lguips/contas-feitas.git
cd contas-feitas
npm install
npm run dev
```

| Comando                 | O que faz                                 |
| ----------------------- | ----------------------------------------- |
| `npm run dev`           | Sobe o servidor de desenvolvimento        |
| `npm run test`          | Roda os testes                            |
| `npm run test:coverage` | Roda os testes com relatório de cobertura |
| `npm run lint`          | Verifica o código e corrige o que der     |
| `npm run type-check`    | Confere os tipos                          |
| `npm run build`         | Gera a versão de produção                 |

## Decisões técnicas

- **Dinheiro em centavos inteiros.** Somas e subtrações ficam exatas, sem o erro de `0.1 + 0.2`.
- **Taxa efetiva.** A taxa anual vira mensal por `(1 + a)^(1/12) − 1`, e não dividindo por 12.
- **Regras separadas da interface.** As pastas `core/` são TypeScript puro, e o ESLint proíbe importar o Vue nelas.
- **Uma pasta por ferramenta.** Uma ferramenta não importa outra, só o que está em `shared/`. O menu e a página inicial saem da lista de rotas, e cada página é carregada sob demanda.
- **Bibliotecas atrás de componentes próprios.** As telas usam os componentes `Base*`, e não o shadcn-vue ou o Reka UI direto, então dá para trocar a biblioteca sem mexer nelas. O ESLint também cobra isso.
- **Estado na URL.** Um link é entrada do usuário: a leitura nunca falha, e um parâmetro inválido cai no valor padrão.
- **Temas por variáveis CSS.** Um script curto aplica o tema antes da primeira pintura, para a tela não piscar.
- **Acessibilidade.** Link para pular ao conteúdo, foco no título ao trocar de página, gaveta que fecha com Esc e resumo em texto dos gráficos para leitor de tela.
- **Deploy só depois do CI.** O GitHub Actions publica o mesmo commit que passou nas verificações. Como o GitHub Pages só conhece arquivos, o build copia o `index.html` para um HTML por ferramenta (`financiamento.html`), e o link direto responde com status 200. Qualquer outro caminho cai no `404.html`, que mostra a página não encontrada.

## Regras de arredondamento

- Os juros de cada mês são arredondados para o centavo, meio para cima.
- **Parcela Price igual à do Banco Central:** a [Calculadora do Cidadão](https://www3.bcb.gov.br/CALCIDADAO/publico/exibirFormFinanciamentoPrestacoesFixas.do?method=exibirFormFinanciamentoPrestacoesFixas) usa a taxa mensal com 6 casas (em %) e arredonda `1 / (1 + i)` na 7ª casa antes de elevar ao prazo. O app faz o mesmo, e por isso a parcela pode diferir em centavos da fórmula sem esse arredondamento. Abaixo de 0,1% ao mês, em que ele distorce o resultado, vale a fórmula sem arredondar. A regra foi deduzida dos resultados da calculadora em dezembro de 2026, e não de uma documentação.
- **Price:** a parcela fixa também é arredondada, e a última absorve a diferença acumulada para o saldo fechar em zero. Essa diferença cresce com os juros e o prazo: no caso de R$ 300.000,00 a 10,5% a.a. em 360 meses, a última parcela fica R$ 3,86 maior.
- **SAC:** a amortização é o valor dividido pelo prazo, arredondada para baixo, e o resto vai para a última parcela.
- **Amortização extra:** abate do saldo depois da parcela e encurta o prazo. A parcela (Price) e a amortização (SAC) não são recalculadas.

Por causa do arredondamento, o total de juros pode variar alguns centavos entre calculadoras.

## Testes

Os testes ficam ao lado do arquivo que testam, com Vitest e Vue Test Utils.

- Tabelas de referência calculadas à mão, conferidas centavo por centavo.
- Propriedades que valem para qualquer entrada (saldo final zero, soma das amortizações igual ao valor financiado) em vários cenários. Elas também registram um caso menos óbvio: o SAC paga menos juros que a Price sem amortização extra, mas com um extra grande a relação pode se inverter.
- Um caso realista: R$ 300.000,00 a 10,5% a.a. em 360 meses dá parcela Price de R$ 2.638,52, o mesmo valor da Calculadora do Cidadão, do Banco Central.
- Composables, componentes e rotas.
- Cobertura mínima de 95% nas pastas `core/`, exigida no CI.

Os hooks do Git formatam e verificam os arquivos no commit, validam a mensagem ([Conventional Commits](https://www.conventionalcommits.org/pt-br/)) e rodam a checagem de tipos e os testes antes do push.

## O que fica de fora

Seguros (MIP e DFI), taxa de administração, correção por TR ou IPCA, CET, FGTS e a opção de reduzir a parcela na amortização extra. O simulador é educativo, não uma proposta de banco.

## Organização

```
src/
  features/    uma pasta por ferramenta (financing/)
    core/        regras de cálculo, em TypeScript puro
    composables/ estado da tela
    components/  componentes da ferramenta
  shared/      o que é comum às ferramentas e ao layout
  router/      rotas e lista de ferramentas
  views/       início e página não encontrada
  styles/      cores e temas
```

## Próximas ferramentas

13º salário, férias e um calendário de feriados.

## Stack

Vue 3, TypeScript, Vite, Vue Router, Tailwind CSS v4, shadcn-vue, Chart.js, Vitest, ESLint, Prettier, Husky, commitlint e GitHub Actions.
