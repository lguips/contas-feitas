/**
 * Perguntas e respostas do guia de direitos. Cada resposta cita o texto oficial em que se
 * baseia; se a regra mudar, a resposta muda junto com o cálculo que a aplica.
 */
interface Source {
  label: string
  href: string
}

export interface Right {
  id: string
  title: string
  answer: string
  /** Name of the route that does this calculation. */
  tool?: { label: string; route: 'vacation' | 'thirteenth' | 'vacation-planner' }
  sources: readonly Source[]
}

export interface RightsSection {
  id: string
  title: string
  rights: readonly Right[]
}

const CLT_URL = 'https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452.htm'
const clt = (label: string): Source => ({ label: `CLT, ${label}`, href: CLT_URL })

const LAW_4090: Source = {
  label: 'Lei 4.090/1962, art. 1º',
  href: 'https://www.planalto.gov.br/ccivil_03/leis/l4090.htm',
}
const law4749 = (label: string): Source => ({
  label: `Lei 4.749/1965, ${label}`,
  href: 'https://www.planalto.gov.br/ccivil_03/leis/l4749.htm',
})

const VACATION = { label: 'Calcular férias', route: 'vacation' } as const
const THIRTEENTH = { label: 'Calcular o 13º', route: 'thirteenth' } as const
const PLANNER = { label: 'Ver melhores datas', route: 'vacation-planner' } as const

export const RIGHTS_SECTIONS: readonly RightsSection[] = [
  {
    id: 'ferias',
    title: 'Férias',
    rights: [
      {
        id: 'quando-tirar',
        title: 'Quando posso tirar férias?',
        answer:
          'A cada 12 meses de trabalho você ganha o direito (período aquisitivo). A empresa tem os 12 meses seguintes para conceder (período concessivo).',
        sources: [clt('arts. 129, 130 e 134')],
      },
      {
        id: 'quem-escolhe',
        title: 'Quem escolhe a data?',
        answer: 'O empregador. Você pode sugerir e negociar.',
        tool: PLANNER,
        sources: [clt('art. 136')],
      },
      {
        id: 'dividir',
        title: 'Posso dividir as férias?',
        answer:
          'Sim, se você concordar: em até 3 períodos, um com pelo menos 14 dias e os outros com pelo menos 5.',
        tool: PLANNER,
        sources: [clt('art. 134, § 1º')],
      },
      {
        id: 'inicio-na-sexta',
        title: 'Por que não posso começar na sexta?',
        answer:
          'As férias não podem começar nos 2 dias antes de um feriado ou do repouso semanal remunerado. Com repouso no domingo, sexta e sábado ficam de fora, e a quinta é permitida.',
        tool: VACATION,
        sources: [clt('art. 134, § 3º')],
      },
      {
        id: 'quando-pagam',
        title: 'Quando as férias são pagas?',
        answer: 'Até 2 dias antes do início, e não junto com o salário seguinte.',
        tool: VACATION,
        sources: [clt('art. 145')],
      },
      {
        id: 'um-terco',
        title: 'O que é o 1/3 de férias?',
        answer: 'Um adicional de pelo menos um terço sobre o salário, pago junto com as férias.',
        tool: VACATION,
        sources: [
          {
            label: 'Constituição, art. 7º, XVII',
            href: 'https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm',
          },
        ],
      },
      {
        id: 'vender',
        title: 'Posso vender 10 dias?',
        answer:
          'Você pode converter um terço das férias em dinheiro (abono pecuniário): 10 dias, para quem tem direito a 30. O pedido é feito até 15 dias antes do fim do período aquisitivo.',
        tool: VACATION,
        sources: [clt('art. 143')],
      },
      {
        id: 'faltas',
        title: 'Faltas reduzem as férias?',
        answer:
          'Faltas sem justificativa, sim: até 5, são 30 dias; de 6 a 14, 24; de 15 a 23, 18; de 24 a 32, 12; com mais de 32, não há férias.',
        sources: [clt('art. 130')],
      },
      {
        id: 'coletivas',
        title: 'Como funcionam as férias coletivas?',
        answer:
          'A empresa pode dar férias a todos, ou a setores inteiros, em até 2 períodos por ano de pelo menos 10 dias cada. Quem tem menos de 12 meses de casa tira férias proporcionais. Para vender dias, é preciso acordo coletivo.',
        sources: [clt('arts. 139, 140 e 143, § 2º')],
      },
      {
        id: 'prazo',
        title: 'E se a empresa passar do prazo?',
        answer: 'Férias concedidas depois do período concessivo são pagas em dobro.',
        sources: [clt('art. 137')],
      },
      {
        id: 'pagamento-atrasado',
        title: 'O pagamento atrasou. Recebo em dobro?',
        answer:
          'Não. Desde 2022, o STF afastou o pagamento em dobro por atraso. O atraso continua irregular.',
        sources: [
          {
            label: 'STF, ADPF 501',
            href: 'https://noticias.stf.jus.br/postsnoticias/supremo-invalida-sumula-do-tst-que-preve-pagamento-em-dobro-por-atraso-na-remuneracao-de-ferias/',
          },
        ],
      },
      {
        id: 'salario-menor',
        title: 'Por que o salário depois das férias vem menor?',
        answer:
          'Porque os dias de férias já foram pagos antes. O salário do mês traz só os dias trabalhados.',
        tool: VACATION,
        sources: [clt('art. 145')],
      },
    ],
  },
  {
    id: 'decimo-terceiro',
    title: '13º salário',
    rights: [
      {
        id: 'parcelas',
        title: 'Quando sai cada parcela do 13º?',
        answer: 'A 1ª entre fevereiro e 30 de novembro; a 2ª até 20 de dezembro.',
        tool: THIRTEENTH,
        sources: [law4749('arts. 1º e 2º')],
      },
      {
        id: 'segunda-menor',
        title: 'Por que a 2ª parcela vem menor?',
        answer: 'A 1ª parcela sai sem descontos. O INSS e o IR do 13º inteiro são cobrados na 2ª.',
        tool: THIRTEENTH,
        sources: [
          {
            label: 'Decreto 3.048/1999, art. 214, § 6º',
            href: 'https://www.planalto.gov.br/ccivil_03/decreto/d3048.htm',
          },
          {
            label: 'IN RFB 1.500/2014, art. 13',
            href: 'https://normas.receita.fazenda.gov.br/sijut2consulta/link.action?idAto=57670',
          },
        ],
      },
      {
        id: 'decimo-nas-ferias',
        title: 'Posso receber o 13º nas férias?',
        answer: 'Sim, a 1ª parcela, se você pedir em janeiro.',
        tool: VACATION,
        sources: [law4749('art. 2º, § 2º')],
      },
      {
        id: 'proporcional',
        title: 'Entrei no meio do ano. Quanto recebo?',
        answer: 'Um doze avos por mês de trabalho. O mês com 15 dias ou mais conta inteiro.',
        tool: THIRTEENTH,
        sources: [LAW_4090],
      },
    ],
  },
]
