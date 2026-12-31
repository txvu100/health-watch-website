export interface FAQ {
  q: string
  a: string
  source?: {
    label: string
    href: string
  }
}

export const HOMEPAGE_FAQS: FAQ[] = [
  {
    q: 'Does Health Watch Medical Clinic accept walk-in patients?',
    a: 'Walk-ins are welcome during regular business hours. Availability and wait times vary based on patient volume and medical needs. Saturday visits require an appointment.',
  },
  {
    q: 'Do you accept SoonerCare, Medicaid, and Medicare?',
    a: 'We participate with SoonerCare and Medicare and accept many commercial insurance plans. Participation may vary by product or network, so please call the clinic or contact your insurer to confirm coverage.',
  },
  {
    q: 'Do you offer telemedicine appointments?',
    a: 'Yes. New and established patients can request a video visit. You must be in Oklahoma at the time of the visit. The clinic reviews and confirms each request.',
  },
  {
    q: 'Do you have Spanish-speaking staff?',
    a: 'Spanish-speaking staff are usually available to help patients communicate during their visit.',
  },
  {
    q: 'Do you perform immigration medical exams (Form I-693)?',
    a: 'Yes. Immigration medical examinations are performed by a USCIS-designated civil surgeon for adjustment-of-status applicants, including required evaluation and completion of Form I-693.',
  },
  {
    q: 'Are same-day appointments available?',
    a: 'Same-day appointments may be available for minor illnesses, follow-up care, physicals, immunizations, and other appropriate services. Please call to confirm availability.',
  },
]

export const HOMEPAGE_FAQS_ES: FAQ[] = [
  {
    q: '¿Health Watch Medical Clinic atiende sin cita previa?',
    a: 'Atendemos sin cita durante el horario habitual. La disponibilidad y los tiempos de espera varían según el número de pacientes y sus necesidades médicas. Los sábados se requiere cita previa.',
  },
  {
    q: '¿Aceptan SoonerCare, Medicaid y Medicare?',
    a: 'Participamos en SoonerCare y Medicare y aceptamos muchos planes de seguro comerciales. La participación puede variar según el plan o la red. Llame a la clínica o a su aseguradora para confirmar su cobertura.',
  },
  {
    q: '¿Ofrecen consultas de telemedicina?',
    a: 'Sí. Los pacientes nuevos y actuales pueden solicitar una consulta por video. Debe estar en Oklahoma durante la consulta. La clínica revisa y confirma cada solicitud.',
  },
  {
    q: '¿Tienen personal que habla español?',
    a: 'Por lo general, contamos con personal que habla español para ayudarle a comunicarse durante su visita.',
  },
  {
    q: '¿Realizan exámenes médicos de inmigración (Formulario I-693)?',
    a: 'Sí. Un cirujano civil designado por USCIS realiza los exámenes médicos de inmigración para solicitantes de ajuste de estatus, incluida la evaluación requerida y la preparación del Formulario I-693.',
  },
  {
    q: '¿Hay citas para el mismo día?',
    a: 'Puede haber citas para el mismo día para enfermedades leves, consultas de seguimiento, exámenes físicos, vacunas y otros servicios apropiados. Llame para confirmar la disponibilidad.',
  },
]
