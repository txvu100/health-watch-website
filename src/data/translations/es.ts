import type { Translations } from './en'

export const es: Translations = {
  appointmentNotice: 'Solicitar una cita no garantiza el horario que prefiere. Confirme la disponibilidad con nuestro personal antes de su visita.',
  nav: {
    home: 'Inicio',
    about: 'Nosotros',
    services: 'Servicios',
    blog: 'Blog',
    careers: 'Empleos',
    telemedicine: 'Telemedicina',
    contact: 'Contacto',
    patientPortal: 'Portal del Paciente',
    patientPortalSignIn: 'Portal del Paciente – Iniciar sesión',
    bookAppointment: 'Solicitar una cita',
    toggleMenu: 'Abrir menú de navegación',
    closeMenu: 'Cerrar menú',
    callUs: 'Llámenos',
  },
  utility: {
    otherLanguage: 'We speak English',
    patientPortal: 'Portal del Paciente',
  },
  footer: {
    description: 'Atención primaria y preventiva personalizada para las familias de Oklahoma City.',
    explore: 'Explorar',
    services: 'Servicios',
    visitUs: 'Visítenos',
    hours: 'Horario',
    privacy: 'Política de Privacidad',
    noticeOfPrivacyPractices: 'Aviso de Prácticas de Privacidad',
    terms: 'Términos del Sitio Web',
    accessibility: 'Accesibilidad',
    nondiscrimination: 'No Discriminación',
    rights: 'Todos los derechos reservados.',
  },
  breadcrumb: {
    home: 'Inicio',
    services: 'Servicios',
    label: 'Ruta de navegación',
  },
  services: {
    learnMore: 'Más información',
    learnMoreAbout: (title: string) => `Más información sobre ${title}`,
    related: 'Servicios Relacionados',
    allServices: 'Servicios Médicos',
  },
  faq: {
    heading: 'Preguntas Frecuentes',
  },
  why: {
    heading: '¿Por Qué Elegir Health Watch Medical Clinic?',
    points: [
      'Atendemos sin cita previa durante el horario regular',
      'Es posible que haya citas disponibles el mismo día',
      'Por lo general, contamos con personal que habla español',
      'SoonerCare, Medicare, muchos planes comerciales y pago propio',
    ],
  },
  hoursTable: {
    caption: 'Horario de atención de la clínica',
    closed: 'Cerrado',
    byAppointment: 'Solo con Cita Previa',
  },
}
