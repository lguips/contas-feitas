# Contas Feitas

[![CI](https://github.com/lguips/contas-feitas/actions/workflows/ci.yml/badge.svg)](https://github.com/lguips/contas-feitas/actions/workflows/ci.yml)

Ferramentas financeiras e trabalhistas num app só, sem cadastro e sem servidor: as contas são feitas no navegador. Hoje são um **simulador de financiamento** (Price × SAC), uma seção de **férias e 13º salário** e a calculadora de **salário líquido**.

**[Abrir a demo](https://lguips.github.io/contas-feitas/)** · [ver um financiamento pronto](https://lguips.github.io/contas-feitas/financiamento?valor=300000&taxa=10.5&unidade=aa&prazo=360&extra=500) · [ver 9 dias de férias](https://lguips.github.io/contas-feitas/ferias?salario=5000&inicio=2027-05-03&dias=9) · [ver um salário líquido](https://lguips.github.io/contas-feitas/salario-liquido?modo=bruto&salario=6000)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/financiamento-escuro.png">
  <img alt="Simulador de financiamento: formulário à esquerda e, à direita, a comparação entre Price e SAC, a economia com amortização extra e o gráfico do saldo devedor" src="docs/financiamento-claro.png">
</picture>

## Financiamento

- Compara Price e SAC: parcelas, total de juros e total pago, recalculando enquanto você digita.
- Aceita amortização extra mensal e mostra os meses e os juros economizados.
- Traz os gráficos do saldo devedor e de juros × amortização (somado por ano em prazos acima de 60 meses) e a tabela mês a mês.
- Gera um link que reproduz a simulação.

## Férias e 13º

- **Férias:** o calendário recusa os dias em que a lei não deixa começar e diz por quê. O resultado mostra quanto você recebe, até que dia, e como fica o salário dos meses das férias, com abono e adiantamento do 13º.
- **13º salário:** as duas parcelas, com descontos e datas-limite, e por que a segunda é menor.
- **Melhores datas:** as combinações de um, dois ou três períodos que mais emendam com folgas e feriados, desenhadas no ano inteiro. Aceita feriados locais e pontos facultativos.
- **Seus direitos:** perguntas e respostas curtas sobre férias, 13º e salário, cada uma com a lei.

Como no financiamento, cada página com formulário gera um link que a reproduz. O app não grava o salário no navegador: ele fica na memória, vale de uma página para a outra e vai no endereço, que é o que o link leva.

## Salário líquido

- Do bruto ao líquido: para onde vai cada real, o INSS faixa a faixa, a conta do IR com a redução de 2026 e o FGTS do mês, que não sai do salário.
- Do líquido ao bruto: quanto pedir de salário para receber um valor.
- Considera média de adicionais, dependentes, pensão alimentícia, vale-transporte e outros descontos.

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
- **Uma pasta por assunto.** Uma pasta de `features/` não importa outra, só o que está em `shared/`. O menu e a página inicial saem da lista de rotas, e cada página é carregada sob demanda.
- **Bibliotecas atrás de componentes próprios.** As telas usam os componentes `Base*`, e não o shadcn-vue ou o Reka UI direto, então dá para trocar a biblioteca sem mexer nelas. O ESLint também cobra isso.
- **Estado na URL.** Um link é entrada do usuário: a leitura nunca falha, e um parâmetro inválido cai no valor padrão.
- **Pinia só para o que é de várias páginas.** Salário, dependentes e folgas são digitados uma vez e valem nas outras calculadoras que os usam.
- **Conta ao contrário por busca.** Para achar o bruto de um líquido, o app não inverte a fórmula, que tem faixas, redução e teto: ele procura o valor usando o cálculo direto. Como o líquido pode cair um pouco quando o bruto sobe, a busca binária só chega até perto do alvo e o resto é percorrido centavo a centavo.
- **Datas sem hora.** Um tipo próprio (ano, mês e dia), com a conta em UTC, para fuso e horário de verão não mudarem o resultado.
- **Feriados calculados.** Os fixos saem de uma lista com a lei de cada um, e os móveis, da data da Páscoa. Não há calendário para atualizar todo ano.
- **Tabelas de INSS e IR por ano,** com a fonte ao lado dos números. Sem a tabela do ano do pagamento, o app usa a última e avisa na tela.
- **Temas por variáveis CSS.** Um script curto aplica o tema antes da primeira pintura, para a tela não piscar.
- **Acessibilidade.** Link para pular ao conteúdo, foco no título ao trocar de página, gaveta que fecha com Esc, resumo em texto dos gráficos e dos calendários para leitor de tela, e nenhuma marca do calendário só por cor.
- **Deploy só depois do CI.** O GitHub Actions publica o mesmo commit que passou nas verificações. Como o GitHub Pages só conhece arquivos, o build copia o `index.html` para um HTML por ferramenta (`financiamento.html`), e o link direto responde com status 200. Qualquer outro caminho cai no `404.html`, que mostra a página não encontrada.

## Financiamento: regras de arredondamento

- Os juros de cada mês são arredondados para o centavo, meio para cima.
- **Parcela Price igual à do Banco Central:** a [Calculadora do Cidadão](https://www3.bcb.gov.br/CALCIDADAO/publico/exibirFormFinanciamentoPrestacoesFixas.do?method=exibirFormFinanciamentoPrestacoesFixas) usa a taxa mensal com 6 casas (em %) e arredonda `1 / (1 + i)` na 7ª casa antes de elevar ao prazo. O app faz o mesmo, e por isso a parcela pode diferir em centavos da fórmula sem esse arredondamento. Abaixo de 0,1% ao mês, em que ele distorce o resultado, vale a fórmula sem arredondar. A regra foi deduzida dos resultados da calculadora em dezembro de 2026, e não de uma documentação.
- **Price:** a parcela fixa também é arredondada, e a última absorve a diferença acumulada para o saldo fechar em zero. Essa diferença cresce com os juros e o prazo: no caso de R$ 300.000,00 a 10,5% a.a. em 360 meses, a última parcela fica R$ 3,86 maior.
- **SAC:** a amortização é o valor dividido pelo prazo, arredondada para baixo, e o resto vai para a última parcela.
- **Amortização extra:** abate do saldo depois da parcela e encurta o prazo. A parcela (Price) e a amortização (SAC) não são recalculadas.

Por causa do arredondamento, o total de juros pode variar alguns centavos entre calculadoras.

## Férias e 13º: regras e fontes

Em INSS e IR vale o que a Receita Federal e a Previdência publicam; nas regras trabalhistas, o texto da lei. Conferido em dezembro de 2026.

| Assunto | Fonte |
| --- | --- |
| Férias: dias de direito, divisão, início, abono e pagamento | [CLT](https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452.htm), arts. 129 a 145 |
| 13º salário | [Lei 4.090/1962](https://www.planalto.gov.br/ccivil_03/leis/l4090.htm), [Lei 4.749/1965](https://www.planalto.gov.br/ccivil_03/leis/l4749.htm) e [Decreto 10.854/2021](https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2021/decreto/d10854.htm), arts. 76 a 82 |
| INSS: tabela de 2026 | [Portaria MPS/MF nº 13/2026](https://bibliotecadigital.gestao.gov.br/handle/123456789/534241) |
| INSS sobre férias, abono e 13º | [Decreto 3.048/1999](https://www.planalto.gov.br/ccivil_03/decreto/d3048.htm), art. 214, e [manual do eSocial](https://www.gov.br/esocial/pt-br/empregador-domestico/manual-do-empregador-domestico) |
| IR: tabela e redução de 2026 | [Tabelas da Receita](https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026), [Lei 15.270/2025](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15270.htm) e [IN RFB 1.500](https://normas.receita.fazenda.gov.br/sijut2consulta/link.action?idAto=57670) |
| IR sobre o 1/3 do abono | Solução de Consulta Cosit nº 209/2021 |
| Feriados nacionais | [Lei 662/1949](https://www.planalto.gov.br/ccivil_03/leis/l0662.htm), [Lei 6.802/1980](https://www.planalto.gov.br/ccivil_03/leis/l6802.htm), [Lei 14.759/2023](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14759.htm) e a [portaria federal de 2026](https://www.gov.br/gestao/pt-br/assuntos/noticias/2025/dezembro/confira-o-calendario-oficial-de-feriados-nacionais-e-pontos-facultativos-em-2026), que inclui a Sexta-feira Santa |

Onde o app precisou interpretar:

- **Redução do IR nas férias.** As férias são tributadas em separado, e o app aplica a redução da Lei 15.270 só sobre elas. É uma leitura das normas: nenhuma página oficial consultada escreve as duas coisas juntas.
- **Data-limite em fim de semana ou feriado.** A lei só diz "até"; o app mostra o dia útil anterior e avisa.
- **1ª parcela do 13º de quem entrou no ano.** Metade de 1/12 por mês de serviço até novembro. Para essa parcela o decreto pede mais de 15 dias no mês, e para o 13º, 15 ou mais; o app segue cada texto.
- **Salário do mês das férias.** O salário é dividido pelos dias do mês (28 a 31), como no eSocial, e não leva a média de adicionais.
- **Centavos.** O arredondamento é sempre meio para cima. Sistemas de folha podem divergir em 1 centavo.

## Salário líquido: regras e fontes

INSS e IR são os mesmos de férias e 13º, com as fontes da tabela acima.

| Assunto | Fonte |
| --- | --- |
| Deduções do IR: dependentes, pensão e desconto simplificado | [Lei 9.250/1995](https://www.planalto.gov.br/ccivil_03/leis/l9250.htm), art. 4º, e [IN RFB 1.500](https://normas.receita.fazenda.gov.br/sijut2consulta/link.action?idAto=57670), arts. 52, 90 e 101 |
| Vale-transporte | [Lei 7.418/1985](https://www.planalto.gov.br/ccivil_03/leis/l7418.htm), art. 4º, e [Decreto 10.854/2021](https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2021/decreto/d10854.htm), arts. 114 e 117 |
| FGTS | [Lei 8.036/1990](https://www.planalto.gov.br/ccivil_03/leis/l8036consol.htm), art. 15 |

- **IR pela tabela publicada.** O app calcula "alíquota × base − parcela a deduzir", como na [tabela da Receita](https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026). O [simulador da Receita](https://www27.receita.fazenda.gov.br/simulador-irpf/) soma faixa por faixa e pode diferir em 1 centavo.
- **Vale-transporte.** Os 6% incidem sobre o salário, sem a média de adicionais, e o desconto nunca passa do custo.
- **Alíquota efetiva.** É só a do IR sobre o salário com os adicionais; o peso de todos os descontos aparece à parte.
- **Ano da tabela.** A página não pergunta o ano e usa o de hoje, então um link antigo é recalculado com a tabela atual.

## Testes

Os testes ficam ao lado do arquivo que testam, com Vitest e Vue Test Utils.

- Tabelas de referência calculadas à mão, conferidas centavo por centavo.
- Propriedades que valem para qualquer entrada (saldo final zero, soma das amortizações igual ao valor financiado) em vários cenários. Elas também registram um caso menos óbvio: o SAC paga menos juros que a Price sem amortização extra, mas com um extra grande a relação pode se inverter.
- Um caso realista: R$ 300.000,00 a 10,5% a.a. em 360 meses dá parcela Price de R$ 2.638,52, o mesmo valor da Calculadora do Cidadão, do Banco Central.
- IR conferido com os exemplos publicados pela Receita Federal para a Lei 15.270/2025.
- Líquido → bruto conferido contra a busca exaustiva no trecho em que o líquido cai, e a volta ao líquido fechando no centavo.
- Datas da Páscoa em anos conhecidos, e sugestões de férias que nunca começam num dia vedado.
- Composables, componentes e rotas.
- Cobertura mínima de 95% nas pastas `core/`, exigida no CI.

Os hooks do Git formatam e verificam os arquivos no commit, validam a mensagem ([Conventional Commits](https://www.conventionalcommits.org/pt-br/)) e rodam a checagem de tipos e os testes antes do push.

## O que fica de fora

Os cálculos são educativos: não são uma proposta de banco e não substituem o holerite nem o RH.

- **Financiamento:** seguros (MIP e DFI), taxa de administração, correção por TR ou IPCA, CET, FGTS e a opção de reduzir a parcela na amortização extra.
- **Férias e 13º:** a página de férias considera o direito a 30 dias, sem perguntar as faltas. Ficam de fora também horas extras detalhadas (só a média de adicionais), escala 12x36, férias coletivas (só no guia), pensão alimentícia, descontos de benefícios, aprendiz, servidor estatutário e o 13º de aposentado do INSS.
- **Salário líquido:** cálculo de horas extras e adicional noturno, faltas e atrasos, previdência privada, salário-família, empréstimo consignado, a parcela isenta de aposentados com 65 anos ou mais, o FGTS de aprendiz (a calculadora usa 8%) e o vale-transporte de quem ganha só comissão.
- **Feriados estaduais e municipais** não entram sozinhos. Dá para digitá-los em melhores datas, mas o link "Calcular" não os leva para a página de férias, que também conta ponto facultativo como dia de trabalho. Por isso a data de volta mostrada lá pode ser anterior ao fim do descanso sugerido.

## Organização

```
src/
  features/    uma pasta por assunto (financing/, labor/)
    core/        regras de cálculo, em TypeScript puro
    composables/ estado da tela
    components/  componentes da feature
    stores/      estado dividido entre páginas (labor/)
    content/     textos do guia (labor/)
  shared/      o que é comum às ferramentas e ao layout
  router/      rotas e lista de ferramentas
  views/       início e página não encontrada
  styles/      cores e temas
```

## Próximas ferramentas

Parcelado ou à vista, rescisão e seguro-desemprego, e CLT × PJ.

## Stack

Vue 3, TypeScript, Vite, Vue Router, Pinia, Tailwind CSS v4, shadcn-vue, Chart.js, Vitest, ESLint, Prettier, Husky, commitlint e GitHub Actions.
