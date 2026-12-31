import { access, readdir, readFile } from 'node:fs/promises'
import path from 'node:path'

const outputDir = path.resolve('dist')

async function htmlFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  return (await Promise.all(entries.map(async (entry) => {
    const fullPath = path.join(directory, entry.name)
    if (entry.isDirectory()) return htmlFiles(fullPath)
    return entry.isFile() && entry.name.endsWith('.html') ? [fullPath] : []
  }))).flat()
}

function requireText(html, expected, file) {
  if (!html.includes(expected)) throw new Error(`Expected ${JSON.stringify(expected)} in ${path.relative(outputDir, file)}`)
}

function rejectText(html, unexpected, file) {
  if (typeof unexpected === 'string' ? html.includes(unexpected) : unexpected.test(html)) {
    throw new Error(`Found prohibited text ${unexpected} in ${path.relative(outputDir, file)}`)
  }
}

function textContent(markup) {
  return markup.replace(/<[^>]+>/g, ' ').replace(/&(?:amp|nbsp|#39);/g, ' ').replace(/\s+/g, ' ').trim()
}

function requireLinkDestination(html, label, expectedHref, file) {
  const links = [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)]
    .map((match) => ({ attrs: match[1], text: textContent(match[2]) }))
    .filter((link) => link.text === label)
  if (links.length === 0) throw new Error(`Missing ${JSON.stringify(label)} link in ${path.relative(outputDir, file)}`)
  if (links.some((link) => !link.attrs.includes(`href="${expectedHref}"`))) {
    throw new Error(`${JSON.stringify(label)} has the wrong destination in ${path.relative(outputDir, file)}`)
  }
}

async function requireInternalLinks(html, file) {
  const hrefs = [...html.matchAll(/\shref="([^"]+)"/g)].map((match) => match[1])
  for (const href of hrefs) {
    if (href.startsWith('tel:') && href !== 'tel:+14059491552') {
      throw new Error(`Unexpected telephone link ${JSON.stringify(href)} in ${path.relative(outputDir, file)}`)
    }
    if (!href.startsWith('/') || href.startsWith('//') || href.startsWith('/_astro/') || href.includes('#')) continue
    const clean = href.split('?')[0]
    const target = clean === '/404/'
      ? path.join(outputDir, '404.html')
      : clean.endsWith('/') ? path.join(outputDir, clean, 'index.html') : path.join(outputDir, clean)
    try {
      await access(target)
    } catch {
      throw new Error(`Broken internal link ${JSON.stringify(href)} in ${path.relative(outputDir, file)}`)
    }
  }
}

function requireAccessibleIconsAndRequestCtas(html, file) {
  const relative = path.relative(outputDir, file)
  rejectText(html, /Meet (?:our|your) (?:Oklahoma City family )?care team|Conozca a (?:nuestro|su) equipo/i, file)
  for (const svg of html.match(/<svg\b[\s\S]*?<\/svg>/g) || []) {
    const openingTag = svg.match(/^<svg\b[^>]*>/)?.[0] || ''
    if (/aria-hidden="true"/.test(openingTag) && !/focusable="false"/.test(openingTag)) {
      throw new Error(`Decorative SVG lacks focusable=\"false\" in ${relative}`)
    }
  }

  for (const link of html.match(/<a\b[^>]*>[\s\S]*?<\/a>/g) || []) {
    if (!/<svg\b/.test(link)) continue
    const openingTag = link.match(/^<a\b[^>]*>/)?.[0] || ''
    if (!/aria-label="[^"]+"/.test(openingTag) && !textContent(link)) {
      throw new Error(`Icon-only link lacks an accessible name in ${relative}`)
    }
  }

  const requestLinks = [...html.match(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)]
    .map((match) => ({ attrs: match[1], text: textContent(match[2]) }))
    .filter((link) => /^(Request an Appointment|Solicitar una cita)$/i.test(link.text))
  const expectedHref = relative.startsWith('es/') ? '/es/contacto/' : '/contact/'
  const preferredTimeNotice = relative.startsWith('es/')
    ? 'Solicitar una cita no garantiza el horario que prefiere.'
    : 'Requesting an appointment does not guarantee your preferred time.'
  if (relative === expectedHref.slice(1) + 'index.html') requireText(html, preferredTimeNotice, file)
  else if (html.includes(preferredTimeNotice)) throw new Error('Repeated appointment notice in ' + relative)
  for (const link of requestLinks) {
    if (!link.attrs.includes(`href="${expectedHref}"`)) {
      throw new Error(`Request CTA has the wrong destination in ${relative}`)
    }
  }
}

const requiredPages = [
  'careers/index.html', 'es/empleos/index.html',
  'blog/index.html', 'es/blog/index.html',
  ...(process.env.CMS_FEED ? [] : [
    'blog/preparing-for-your-first-visit/index.html', 'es/blog/como-prepararse-para-su-primera-visita/index.html',
  ]),
  'terms/index.html', 'accessibility/index.html', 'nondiscrimination/index.html',
  'notice-of-privacy-practices/index.html', 'es/terminos/index.html',
  'es/accesibilidad/index.html', 'es/no-discriminacion/index.html',
  'es/aviso-de-practicas-de-privacidad/index.html',
]
const staleClaims = [
  /Book an appointment/i, /Book online in minutes/i, /USCIS-certified/i,
  /Form I-693 completed quickly/i, /Walk-ins Always Welcome/i,
  /minimal wait times/i,
]

const allFiles = await htmlFiles(outputDir)
const posts = allFiles.filter((file) => /^(es\/)?blog\/[^/]+\/index\.html$/.test(path.relative(outputDir, file)))
const expectedPages = 46 + posts.length
if (allFiles.length !== expectedPages) throw new Error(`Expected ${expectedPages} rendered pages, found ${allFiles.length}`)
const relativeFiles = new Set(allFiles.map((file) => path.relative(outputDir, file)))
for (const page of requiredPages) if (!relativeFiles.has(page)) throw new Error(`Missing expected page: ${page}`)

const translations = new Map()
for (const file of allFiles) {
  const html = await readFile(file, 'utf8')
  const visibleMarkup = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
  if (/>\s*svg\s*</i.test(visibleMarkup)) throw new Error(`Found visible literal "svg" text in ${path.relative(outputDir, file)}`)
  if (/<text\b/i.test(visibleMarkup)) throw new Error(`Found SVG text in rendered HTML for ${path.relative(outputDir, file)}`)
  for (const claim of staleClaims) if (claim.test(visibleMarkup)) throw new Error(`Found stale claim ${claim} in ${path.relative(outputDir, file)}`)
  const relative = path.relative(outputDir, file)
  if (process.env.PUBLIC_SITE_PREVIEW === 'true') {
    requireText(html, '<meta name="robots" content="noindex, nofollow"', file)
    rejectText(html, /<meta name="robots" content="index, follow"/, file)
  }
  const mapPages = ['index.html', 'es/index.html', 'contact/index.html', 'es/contacto/index.html']
  const maps = visibleMarkup.match(/<iframe\b[^>]*src="https:\/\/www\.google\.com\/maps[^"]*"/g) ?? []
  if (maps.length !== (mapPages.includes(relative) ? 1 : 0)) throw new Error(`Unexpected number of maps on ${relative}`)
  if (maps.length) requireText(maps[0], 'src="https://www.google.com/maps?q=1924+N+Portland+Ave,+Oklahoma+City,+OK+73107&amp;output=embed"', file)
  requireText(visibleMarkup, 'href="https://www.google.com/maps/dir/?api=1&amp;destination=1924+N+Portland+Ave,+Oklahoma+City,+OK+73107"', file)
  if ((visibleMarkup.match(/<h1\b/g) ?? []).length !== 1) throw new Error(`Expected one main heading on ${relative}`)
  rejectText(visibleMarkup, /\[[^\]]+\]\(\/(es\/)?telemedicin[ae]\/\)/, file)
  if (['404.html', 'patient-portal/index.html'].includes(relative)) {
    for (const id of ['english', 'espanol']) {
      requireText(visibleMarkup, `href="#${id}"`, file)
      requireText(visibleMarkup, `id="${id}"`, file)
    }
  } else {
    const url = '/' + relative.replace(/index\.html$/, '')
    const language = url.startsWith('/es/') ? 'en' : 'es'
    const header = visibleMarkup.match(/<header\b[\s\S]*?<\/header>/)?.[0] ?? ''
    const alternate = [...header.matchAll(/<a\b[^>]*>/g)].find(([tag]) => tag.includes(`hreflang="${language}"`))
    const href = alternate?.[0].match(/href="([^"]+)"/)?.[1]
    if (!href || href.startsWith('/es/') !== (language === 'es')) throw new Error(`Missing language switch on ${url}`)
    translations.set(url, { href, questions: (visibleMarkup.match(/<details\b/g) ?? []).length })
  }
  if (!html.includes("svg[aria-hidden=\"true\"]")) throw new Error(`Missing decorative SVG focus normalization in ${path.relative(outputDir, file)}`)
  for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let schema
    try {
      schema = JSON.parse(match[1])
    } catch {
      throw new Error(`Invalid JSON-LD in ${path.relative(outputDir, file)}`)
    }
    if (!schema['@context'] || !schema['@type']) {
      throw new Error(`Incomplete JSON-LD in ${path.relative(outputDir, file)}`)
    }
  }
  requireText(visibleMarkup, '>English</a>', file)
  requireText(visibleMarkup, '>Español</a>', file)
  await requireInternalLinks(html, file)
  requireAccessibleIconsAndRequestCtas(html, file)
}

for (const [url, { href, questions }] of translations) {
  const alternate = translations.get(href)
  if (alternate?.href !== url) throw new Error(`Language links do not match between ${url} and ${href}`)
  if (alternate.questions !== questions) throw new Error(`FAQ counts differ between ${url} and ${href}`)
}

const sitemap = await readFile(path.join(outputDir, 'sitemap-0.xml'), 'utf8')
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])
const expectedUrls = 42 + posts.length
if (sitemapUrls.length !== expectedUrls) throw new Error(`Expected ${expectedUrls} sitemap URLs, found ${sitemapUrls.length}`)
for (const url of sitemapUrls) {
  const pathname = new URL(url).pathname
  const target = pathname === '/'
    ? path.join(outputDir, 'index.html')
    : path.join(outputDir, pathname, 'index.html')
  try {
    await access(target)
  } catch {
    throw new Error(`Sitemap URL has no rendered page: ${url}`)
  }
}

const jobs = JSON.parse(await readFile('src/data/openings.json', 'utf8'))
for (const spanish of [false, true]) {
  const jobsPage = path.join(outputDir, spanish ? 'es/empleos/index.html' : 'careers/index.html')
  const careers = await readFile(jobsPage, 'utf8')
  if (jobs.length) requireText(careers, 'name="resume"', jobsPage)
  else {
    requireText(careers, spanish ? 'En este momento no hay vacantes' : 'There are no current openings', jobsPage)
    rejectText(careers, /<form\b/, jobsPage)
  }
  const videoPage = path.join(outputDir, spanish ? 'es/telemedicina/index.html' : 'telemedicine/index.html')
  const video = await readFile(videoPage, 'utf8')
  for (const text of spanish
    ? ['Cómo solicitar una consulta virtual', 'Pacientes nuevos', 'Pacientes actuales', 'Debe estar físicamente en Oklahoma', 'confirmación de la clínica']
    : ['How to Request a Virtual Visit', 'New Patients', 'Established Patients', 'physically in Oklahoma', 'clinic review and confirmation']
  ) requireText(video, text, videoPage)
  rejectText(video, /new-patient visits.*still require|visitas de pacientes nuevos.*requieren atención/i, videoPage)
  requireLinkDestination(video, 'Apple App Store', 'https://apps.apple.com/us/app/healow/id595012291', videoPage)
  requireLinkDestination(video, 'Google Play', 'https://play.google.com/store/apps/details?id=com.ecw.healow', videoPage)
  requireLinkDestination(video, spanish ? 'Acceder al portal' : 'Access Patient Portal', 'https://mycw28.eclinicalweb.com/portal2846/jsp/100mp/login_otp.jsp', videoPage)
  const contactPage = path.join(outputDir, spanish ? 'es/contacto/index.html' : 'contact/index.html')
  const contact = await readFile(contactPage, 'utf8')
  requireLinkDestination(contact, spanish ? 'Llame para solicitar una cita' : 'Call to request an appointment', 'tel:+14059491552', contactPage)
  requireText(contact, spanish ? 'No envíe información médica' : 'Do not send medical information', contactPage)
  rejectText(contact, /EXAMPLE NOTICE|\[holiday\/date\]/i, contactPage)
  requireText(video, 'id="telemedicine-guide"', videoPage)
}

const home = await readFile(path.join(outputDir, 'index.html'), 'utf8')
const spanishHome = await readFile(path.join(outputDir, 'es/index.html'), 'utf8')
for (const page of ['services/telemedicine/index.html', 'es/servicios/telemedicina/index.html']) {
  const file = path.join(outputDir, page)
  const html = await readFile(file, 'utf8')
  const spanish = page.startsWith('es/')
  requireLinkDestination(html, spanish ? 'página de Telemedicina' : 'Telemedicine page', spanish ? '/es/telemedicina/' : '/telemedicine/', file)
  rejectText(html, /(?:Telemedicine in Oklahoma City in Oklahoma City|Telemedicina en Oklahoma City en Oklahoma City)/i, file)
}
requireLinkDestination(home, 'Patient Portal – Sign In', 'https://mycw28.eclinicalweb.com/portal2846/jsp/100mp/login_otp.jsp', path.join(outputDir, 'index.html'))
requireLinkDestination(spanishHome, 'Portal del Paciente – Iniciar sesión', 'https://mycw28.eclinicalweb.com/portal2846/jsp/100mp/login_otp.jsp', path.join(outputDir, 'es/index.html'))
for (const [html, expected] of [
  [home, ['Request an Appointment', 'href="/contact/"', 'Compassionate primary care for every stage of life.', 'Medicaid (SoonerCare)', 'SoonerCare (Medicaid)']],
  [spanishHome, ['Solicitar una cita', 'href="/es/contacto/"', 'Atención primaria con calidez en cada etapa de la vida.', 'Medicaid (SoonerCare)', 'SoonerCare (Medicaid)']],
]) for (const text of expected) requireText(html, text, html === home ? path.join(outputDir, 'index.html') : path.join(outputDir, 'es/index.html'))

for (const [html, prefix, anchor] of [[home, '', 'insurance'], [spanishHome, 'es/', 'seguros']]) {
  const file = path.join(outputDir, prefix, 'index.html')
  if (relativeFiles.has(`${prefix}${anchor}/index.html`)) throw new Error('Unexpected standalone insurance page')
  const services = path.join(outputDir, prefix ? 'es/servicios/index.html' : 'services/index.html')
  const serviceHtml = await readFile(services, 'utf8')
  if ((serviceHtml.match(/<article\b[^>]*>\s*<img\b/g) ?? []).length !== 10) throw new Error('Missing service cards in ' + services)
  requireLinkDestination(html, prefix ? 'Empleos' : 'Careers', prefix ? '/es/empleos/' : '/careers/', file)
  requireText(serviceHtml, prefix ? '>Nuestros Servicios</h1>' : '>Our Services</h1>', services)
  rejectText(serviceHtml, /Comprehensive family medicine for every stage of life|Medicina familiar integral para cada etapa de la vida/i, services)
  requireText(html, 'id="location"', file)
  if ((html.match(/<details\b/g) ?? []).length !== 6) throw new Error(`Expected six homepage questions in ${file}`)
  requireLinkDestination(html, 'Blog', `/${prefix}blog/`, file)
  requireText(html, `id="${anchor}"`, file)
  requireText(html, 'tel:+14059491552', file)
  requireText(html, prefix ? 'La cobertura y la responsabilidad del paciente varían según el plan.' : 'Coverage and patient responsibility vary by plan.', file)
  const about = path.join(outputDir, prefix ? 'es/nosotros/index.html' : 'about/index.html')
  const photo = html.match(/<img [^>]*src="([^"]*clinic-exterior[^"]*)"/)?.[1]
  if (!photo) throw new Error(`Missing clinic photo in ${file}`)
  const aboutHtml = await readFile(about, 'utf8')
  rejectText(aboutHtml, /<img [^>]*clinic-exterior/, about)
  if (!/<img [^>]*physicals[.]/.test(aboutHtml)) throw new Error('Expected the clinician and patient photo in ' + about)
  const aboutMain = aboutHtml.split('<main')[1].split('</main>')[0]
  rejectText(aboutMain, /Oklahoma City/, about)
  for (const heading of prefix ? ['Quiénes somos', 'Nuestro enfoque', 'Atención inclusiva', 'Seguros y formas de pago']
    : ['Who We Are', 'Our Approach', 'Inclusive Care', 'Insurance &amp; Payment']) requireText(aboutMain, heading, about)
  requireText(html, prefix ? 'Leer reseñas en Google' : 'Read our Google reviews', file)
  requireText(html, 'https://www.linkedin.com/company/health-watch-clinic', file)
  rejectText(aboutHtml, /"@type"\s*:\s*"(?:Physician|Person)"/, about)
}

for (const file of posts) {
  const url = '/' + path.relative(outputDir, file).replace(/index\.html$/, '')
  const index = path.join(path.dirname(file), '..', 'index.html')
  requireText(await readFile(index, 'utf8'), `href="${url}"`, index)
  requireText(await readFile(file, 'utf8'), '"@type":"BlogPosting"', file)
  if (!sitemapUrls.some((entry) => new URL(entry).pathname === url)) throw new Error(`Missing blog post in sitemap: ${url}`)
}

const diabetesPages = [
  {
    page: 'services/diabetes-management/index.html',
    required: [
      'Diabetes Mellitus management',
      'Kidney-function and urine protein testing',
      'Diabetic foot examinations',
      'Referrals for diabetic eye examinations',
      'Diabetes follow-up visits are typically scheduled and may include laboratory work.',
      'A1C goal of approximately 7% or lower may be recommended.',
      'healthcare provider',
      'href="https://diabetes.org/about-diabetes/a1c"',
    ],
    prohibited: [
      /Type 1/i,
      /gold standard/i,
      /An A1C below 7% is generally the target/i,
      /How often should I see a doctor if I have diabetes\?/i,
      /Walk-ins are welcome during regular business hours/i,
      /nearly 12%/i,
    ],
  },
  {
    page: 'es/servicios/manejo-diabetes/index.html',
    required: [
      'Manejo de la diabetes mellitus',
      'Pruebas de función renal y proteína en la orina',
      'Exámenes de los pies relacionados con la diabetes',
      'Referencias para exámenes de la vista relacionados con la diabetes',
      'Las citas de seguimiento para la diabetes generalmente se programan y pueden incluir análisis de laboratorio.',
      'meta de A1C de aproximadamente 7% o menos',
      'proveedor de atención médica',
      'href="https://diabetes.org/about-diabetes/a1c"',
    ],
    prohibited: [
      /tipo 1/i,
      /referencia principal/i,
      /la meta es mantenerla por debajo del 7%/i,
      /¿Cada cuánto debo ver al médico si tengo diabetes\?/i,
      /no necesita cita/i,
      /casi el 12%/i,
    ],
  },
]

for (const { page, required, prohibited } of diabetesPages) {
  const file = path.join(outputDir, page)
  const html = await readFile(file, 'utf8')
  for (const expected of required) requireText(html, expected, file)
  for (const unexpected of prohibited) rejectText(html, unexpected, file)

  const faqSchema = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((match) => JSON.parse(match[1]))
    .find((schema) => schema['@type'] === 'FAQPage')
  if (!faqSchema) throw new Error(`Missing FAQPage JSON-LD in ${page}`)
  const faqJson = JSON.stringify(faqSchema)
  for (const unexpected of prohibited) rejectText(faqJson, unexpected, file)

  if (page.startsWith('es/')) {
    requireLinkDestination(html, 'Programe este servicio', '/es/contacto/', file)
  } else {
    requireLinkDestination(html, 'Book this service', '/contact/', file)
  }
}

const childHealthPages = [
  {
    page: 'services/child-health-exams-immunizations/index.html',
    required: [
      'Preventive checkups, developmental screenings, school and sports physicals, and age-appropriate immunizations',
      'Depending on your child’s age and individual needs',
      'Please call before your visit to confirm vaccine availability and any records you should bring.',
      'Why Choose Health Watch?',
      'Walk-in availability for selected services',
      'Bilingual staff — se habla español',
      'Do you provide school and sports physicals?',
      'Oklahoma’s immunization requirements depend on the child’s age and grade.',
      'DTaP or Tdap, polio, MMR, hepatitis A, hepatitis B, and varicella.',
    ],
    prohibited: [
      /meningococ/i,
      /head-to-toe physical exam/i,
      /blood pressure screening, vision and hearing checks/i,
      /Walk-ins welcome during regular business hours/i,
      /all recommended childhood immunizations/i,
    ],
    sources: [
      ['AAP Preventive Care Schedule', 'https://www.aap.org/periodicityschedule'],
      ['Oklahoma State Department of Health', 'https://oklahoma.gov/health/immunizations.html'],
    ],
  },
  {
    page: 'es/servicios/examenes-infantiles-inmunizaciones/index.html',
    required: [
      'Revisiones preventivas, evaluaciones del desarrollo, exámenes físicos escolares y deportivos e inmunizaciones apropiadas para la edad',
      'Según la edad y las necesidades individuales de su hijo',
      'Llame antes de su visita para confirmar la disponibilidad de vacunas y los registros que debe traer.',
      '¿Por Qué Elegir Health Watch?',
      'Disponibilidad sin cita para servicios seleccionados',
      'Personal bilingüe — se habla español',
      '¿Hacen exámenes físicos para deportes escolares?',
      'Los requisitos de inmunización de Oklahoma dependen de la edad y el grado del niño.',
      'DTaP o Tdap, polio, MMR, hepatitis A, hepatitis B y varicela.',
    ],
    prohibited: [
      /meningococ/i,
      /examen físico de cabeza a pies/i,
      /revisión de presión arterial, pruebas de visión y audición/i,
      /se aceptan visitas sin cita para muchos servicios/i,
      /todas las inmunizaciones infantiles recomendadas/i,
    ],
    sources: [
      ['Calendario de atención preventiva de la AAP', 'https://www.aap.org/periodicityschedule'],
      ['Departamento de Salud del Estado de Oklahoma', 'https://oklahoma.gov/health/immunizations.html'],
    ],
  },
]

for (const { page, required, prohibited, sources } of childHealthPages) {
  const file = path.join(outputDir, page)
  const html = await readFile(file, 'utf8')
  for (const expected of required) requireText(html, expected, file)
  for (const unexpected of prohibited) rejectText(html, unexpected, file)
  for (const [label, href] of sources) requireLinkDestination(html, label, href, file)
}

const adultVaccinePages = [
  {
    page: 'services/vaccines-immunizations/index.html',
    required: [
      'Adult Vaccines & Immunizations',
      'Stay protected with routine, seasonal, and age-appropriate adult immunizations personalized to your health needs.',
      'Routine and seasonal vaccinations',
      'Catch-up immunizations',
      'Personalized vaccine-record review',
      'Vaccine availability and insurance coverage vary. Please call before visiting to confirm availability and coverage.',
      'Can you review my vaccine record?',
    ],
    prohibited: [
      /Adult and childhood immunization services/i,
      /seasonal, travel, or school-related needs/i,
      /What vaccines are required for Oklahoma schools\?/i,
    ],
  },
  {
    page: 'es/servicios/vacunas-inmunizaciones/index.html',
    required: [
      'Vacunas e Inmunizaciones para Adultos',
      'Manténgase protegido con inmunizaciones para adultos rutinarias, estacionales y apropiadas para la edad, personalizadas según sus necesidades de salud.',
      'Vacunas rutinarias y estacionales',
      'Inmunizaciones de recuperación',
      'Revisión personalizada del registro de vacunación',
      'La disponibilidad de vacunas y la cobertura de seguro varían. Llame antes de su visita para confirmar la disponibilidad y la cobertura.',
      '¿Pueden revisar mi registro de vacunación?',
    ],
    prohibited: [
      /Servicios de inmunización para adultos y niños/i,
      /necesidades estacionales, de viaje o escolares/i,
      /¿Qué vacunas exigen las escuelas de Oklahoma\?/i,
    ],
  },
]

for (const { page, required, prohibited } of adultVaccinePages) {
  const file = path.join(outputDir, page)
  const html = await readFile(file, 'utf8')
  for (const expected of required) requireText(html, expected, file)
  for (const unexpected of prohibited) rejectText(html, unexpected, file)
}

const annualPhysicalPages = [
  {
    page: 'services/annual-sports-physicals/index.html',
    required: [
      'Preventive health exams and pre-participation sports physicals for adults, children, and student-athletes.',
      'Comprehensive preventive health exams',
      'Pre-participation sports physicals',
      'Same-day and walk-in availability',
      'Same-day and walk-in visits are frequently available.',
      'What does an annual preventive exam include?',
      'Is an annual physical the same as a Medicare Annual Wellness Visit?',
      'What should I bring to a sports physical?',
    ],
    prohibited: [
      /An annual physical is the foundation of preventive healthcare/i,
      /cardiovascular fitness, musculoskeletal health/i,
      /Do you perform DOT\/CDL physicals\?/i,
    ],
    source: ['OSSAA Pre-Participation Physical Evaluation Form', 'https://ossaaillustrated.com/2026/04/13/pre-participation-physical-evaluation-form-and-parental-consent/'],
  },
  {
    page: 'es/servicios/examenes-fisicos-deportivos/index.html',
    required: [
      'Exámenes preventivos de salud y exámenes físicos deportivos previos a la participación para adultos, niños y estudiantes-atletas.',
      'Exámenes preventivos de salud integrales',
      'Exámenes físicos deportivos previos a la participación',
      'Disponibilidad el mismo día y sin cita',
      'Las citas el mismo día y las visitas sin cita están disponibles con frecuencia.',
      '¿Qué incluye un examen preventivo anual?',
      '¿Es un examen físico anual lo mismo que una Visita Anual de Bienestar de Medicare?',
      '¿Qué debo llevar a un examen físico deportivo?',
    ],
    prohibited: [
      /El examen físico anual es la base del cuidado preventivo/i,
      /la condición cardiovascular, la salud musculoesquelética/i,
      /¿Hacen exámenes físicos DOT\/CDL para licencia comercial\?/i,
    ],
    source: ['Formulario de evaluación física previa a la participación de OSSAA', 'https://ossaaillustrated.com/2026/04/13/pre-participation-physical-evaluation-form-and-parental-consent/'],
  },
]

for (const { page, required, prohibited, source } of annualPhysicalPages) {
  const file = path.join(outputDir, page)
  const html = await readFile(file, 'utf8')
  for (const expected of required) requireText(html, expected, file)
  for (const unexpected of prohibited) rejectText(html, unexpected, file)
  requireLinkDestination(html, source[0], source[1], file)
}

const immigrationPages = [
  {
    page: 'services/immigration-medical-exam/index.html',
    required: [
      'Immigration Medical Exam (Form I-693)',
      'USCIS-designated civil surgeon',
      'required evaluation of your physical and mental health history',
      'at least one dose of each applicable age-appropriate vaccine',
      'in a sealed envelope for submission to USCIS',
      'Do not open the sealed envelope.',
      'Immigration medical examinations are generally self-pay.',
      'What to bring',
      'Government-issued photo identification',
      '45–90 minutes',
      'not routinely required for naturalization or citizenship applications',
      'Hepatitis A, for example, is generally an immigration requirement only through age 18—not for every adult applicant.',
      'https://www.cdc.gov/immigrant-refugee-health/hcp/civil-surgeons/vaccination.html',
      'https://www.cdc.gov/immigrant-refugee-health/hcp/civil-surgeons/tuberculosis.html',
      'https://www.uscis.gov/i-485',
    ],
    prohibited: [
      /USCIS-certified/i,
      /citizenship applicants/i,
      /every applicant must submit (?:the )?I-693 with (?:Form )?I-485/i,
      /Hepatitis A.*all adult applicants/i,
    ],
    faqRequired: [
      '45–90 minutes',
      'not routinely required for naturalization or citizenship applications',
      'Hepatitis A, for example, is generally an immigration requirement only through age 18—not for every adult applicant.',
    ],
  },
  {
    page: 'es/servicios/examen-medico-inmigracion/index.html',
    required: [
      'Examen Médico de Inmigración (Formulario I-693)',
      'cirujano civil designado por USCIS',
      'evaluación requerida de sus antecedentes de salud física y mental',
      'al menos una dosis de cada vacuna aplicable y apropiada para la edad',
      'en un sobre sellado para presentarlo a USCIS',
      'No abra el sobre sellado.',
      'Los exámenes médicos de inmigración generalmente son de pago propio.',
      'Qué debe traer',
      'Identificación oficial con foto',
      '45–90 minutos',
      'no se requiere habitualmente para solicitudes de naturalización o ciudadanía',
      'La hepatitis A, por ejemplo, generalmente es un requisito de inmigración solo hasta los 18 años, no para todos los solicitantes adultos.',
      'https://www.cdc.gov/immigrant-refugee-health/hcp/civil-surgeons/vaccination.html',
      'https://www.cdc.gov/immigrant-refugee-health/hcp/civil-surgeons/tuberculosis.html',
      'https://www.uscis.gov/i-485',
    ],
    prohibited: [
      /certificado por USCIS/i,
      /todos los solicitantes deben presentar.*I-693.*I-485/i,
    ],
    faqRequired: [
      '45–90 minutos',
      'no se requiere habitualmente para solicitudes de naturalización o ciudadanía',
      'La hepatitis A, por ejemplo, generalmente es un requisito de inmigración solo hasta los 18 años, no para todos los solicitantes adultos.',
    ],
  },
]

for (const { page, required, prohibited, faqRequired } of immigrationPages) {
  const file = path.join(outputDir, page)
  const html = await readFile(file, 'utf8')
  for (const expected of required) requireText(html, expected, file)
  for (const unexpected of prohibited) rejectText(html, unexpected, file)

  const faqSchema = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((match) => JSON.parse(match[1]))
    .find((schema) => schema['@type'] === 'FAQPage')
  if (!faqSchema) throw new Error(`Missing FAQPage JSON-LD in ${page}`)

  const faqJson = JSON.stringify(faqSchema)
  for (const expected of faqRequired) requireText(faqJson, expected, file)
  for (const unexpected of prohibited) rejectText(faqJson, unexpected, file)
}

console.log(`Rendered HTML checks passed for ${allFiles.length} pages.`)
