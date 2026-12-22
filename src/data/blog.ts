import { route } from './routes'
import type { Lang } from './translations'

interface Article {
  slug: string
  title: string
  summary: string
  sections: { heading: string; text: string }[]
}

export type BlogPost = Record<Lang, Article>

export const posts: BlogPost[] = [
  {
    en: {
      slug: 'preparing-for-your-first-visit',
      title: 'How to prepare for your first visit',
      summary: 'Planning a visit to our Oklahoma City clinic? Here’s what to bring, when you can walk in, and what to ask when you call.',
      sections: [
        {
          heading: 'Decide when to come in',
          text: 'We welcome walk-ins during regular weekday hours. Wait times vary, so call ahead if you have a limited window for your visit. You can also ask about same-day appointments. Saturday visits require an appointment.',
        },
        {
          heading: 'Check your payment options',
          text: 'If you plan to use insurance, have your card handy when you call. Ask whether we accept your specific plan. Your insurer can explain what your visit will cost. If you’re paying out of pocket, ask our front desk about pricing before you come in.',
        },
        {
          heading: 'Pack your ID and write down your questions',
          text: 'Bring a photo ID and your insurance card if you have one. Write down what you most want to discuss so you can start with it when you meet your provider. If you’d prefer to speak Spanish, call ahead to check whether a Spanish-speaking staff member will be available.',
        },
      ],
    },
    es: {
      slug: 'como-prepararse-para-su-primera-visita',
      title: 'Cómo prepararse para su primera visita',
      summary: '¿Planea visitar nuestra clínica en Oklahoma City? Sepa qué traer, cuándo puede venir sin cita y qué preguntar al llamar.',
      sections: [
        {
          heading: 'Elija cuándo venir',
          text: 'Atendemos sin cita durante nuestro horario habitual de lunes a viernes. El tiempo de espera varía. Si tiene poco tiempo, llame antes de venir. También puede preguntar si hay citas para el mismo día. Los sábados atendemos solo con cita previa.',
        },
        {
          heading: 'Consulte las opciones de pago',
          text: 'Si va a usar su seguro médico, tenga la tarjeta a mano cuando llame. Pregunte si aceptamos su plan específico. Su aseguradora puede explicarle cuánto le costará la consulta. Si va a pagar por su cuenta, consulte los precios con recepción antes de venir.',
        },
        {
          heading: 'Traiga su identificación y anote sus preguntas',
          text: 'Traiga una identificación con foto y su tarjeta de seguro médico si la tiene. Anote lo que más le interese consultar para poder hablar de ello al inicio de su visita. Si prefiere hablar en español, llame antes para confirmar si habrá personal que hable español.',
        },
      ],
    },
  },
]

export function postHref(post: BlogPost, lang: Lang) {
  return `${route('blog', lang)}${post[lang].slug}/`
}

export function blogPaths(lang: Lang) {
  return [
    { params: { slug: undefined }, props: {} },
    ...posts.map((post) => ({ params: { slug: post[lang].slug }, props: { post } })),
  ]
}
