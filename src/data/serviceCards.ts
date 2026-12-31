import pressure from '../assets/images/services/pressure.webp'
import diabetes from '../assets/images/services/diabetes.webp'
import women from '../assets/images/services/women.webp'
import immigration from '../assets/images/services/immigration.webp'
import mental from '../assets/images/services/mental.webp'
import children from '../assets/images/services/children.webp'
import weight from '../assets/images/services/weight.webp'
import physicals from '../assets/images/services/physicals.webp'
import vaccines from '../assets/images/services/vaccines.webp'
import telemedicine from '../assets/images/services/telemedicine.webp'

interface Card {
  photo: ImageMetadata
  position?: string
  en: string
  es: string
}

export const serviceCards: Record<string, Card> = {
  'blood-pressure-management': {
    photo: pressure, position: '50% 13%',
    en: 'Blood pressure checks, medication reviews and ongoing support.',
    es: 'Controles de presión arterial, revisión de medicamentos y seguimiento.',
  },
  'diabetes-management': {
    photo: diabetes, position: '50% 21%',
    en: 'Blood sugar monitoring, A1C testing and help managing diabetes.',
    es: 'Control de glucosa, pruebas de A1C y apoyo para manejar la diabetes.',
  },
  'womens-primary-health': {
    photo: women, position: '50% 22%',
    en: 'Preventive visits, cervical cancer screening and family planning.',
    es: 'Consultas preventivas, detección de cáncer de cuello uterino y planificación familiar.',
  },
  'immigration-medical-exam': {
    photo: immigration,
    en: 'Immigration exams with a USCIS-designated civil surgeon.',
    es: 'Exámenes de inmigración con un médico civil designado por USCIS.',
  },
  'mental-health-screening': {
    photo: mental, position: '50% 4%',
    en: 'Help with anxiety and depression, including referrals when needed.',
    es: 'Apoyo para la ansiedad y la depresión, con remisiones a especialistas si las necesita.',
  },
  'child-health-exams-immunizations': {
    photo: children, position: '50% 20%',
    en: 'Checkups, developmental screenings and vaccines from infancy through adolescence.',
    es: 'Chequeos, evaluaciones del desarrollo y vacunas desde la infancia hasta la adolescencia.',
  },
  'weight-loss-metabolic-services': {
    photo: weight,
    en: 'Personalized guidance on nutrition, activity and weight management.',
    es: 'Orientación personalizada sobre alimentación, actividad física y control del peso.',
  },
  'annual-sports-physicals': {
    photo: physicals,
    en: 'Annual checkups and physical exams for participation in sports.',
    es: 'Chequeos anuales y exámenes físicos para participar en deportes.',
  },
  'vaccines-immunizations': {
    photo: vaccines,
    en: 'Routine and seasonal vaccines based on your age and health needs.',
    es: 'Vacunas de rutina y de temporada según su edad y sus necesidades de salud.',
  },
  telemedicine: {
    photo: telemedicine, position: '50% 28%',
    en: 'Video visits for new and established patients, subject to clinic confirmation.',
    es: 'Consultas por video para pacientes nuevos y actuales, con confirmación de la clínica.',
  },
}
