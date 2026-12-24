// Separate from the static site. The form and this handler share one list of live positions.
import { createServer } from 'node:http'
import { pathToFileURL } from 'node:url'
import openings from '../src/data/openings.json' with { type: 'json' }

const maxFileSize = 5_000_000
const maxRequestSize = maxFileSize + 16_384

export function applicationServer({ origin, from, apiKey, jobs = openings, send = fetch }) {
  // Bound the number of uploads and messages per process without keeping applicant data.
  let remaining = 20
  let resetAt = Date.now() + 60_000
  return createServer({ requestTimeout: 30_000 }, async (req, res) => {
    const finish = status => {
      res.writeHead(status, { 'Cache-Control': 'no-store' })
      res.end()
    }
    if (req.url !== '/applications' || !jobs.length) return finish(404)
    if (!origin || req.headers.origin !== origin) return finish(403)
    res.setHeader('Access-Control-Allow-Origin', origin)
    if (req.method !== 'POST') return finish(405)
    if (!apiKey || !from) return finish(503)
    if (!req.headers['content-type']?.startsWith('multipart/form-data;')) return finish(400)
    if (Number(req.headers['content-length']) > maxRequestSize) return finish(413)
    if (Date.now() >= resetAt) {
      remaining = 20
      resetAt = Date.now() + 60_000
    }
    if (remaining-- <= 0) return finish(429)

    let form
    try {
      const chunks = []
      let size = 0
      for await (const chunk of req) {
        size += chunk.length
        if (size > maxRequestSize) return finish(413)
        chunks.push(chunk)
      }
      form = await new Response(Buffer.concat(chunks), {
        headers: { 'Content-Type': req.headers['content-type'] },
      }).formData()
    } catch {
      return finish(400)
    }
    const job = jobs.find(j => j.id === form.get('position'))
    const value = key => typeof form.get(key) === 'string' ? form.get(key).trim() : ''
    const name = value('name'), email = value('email'), phone = value('phone')
    const resume = form.get('resume')
    if (!job || form.get('website') || !name || name.length > 100 || /[\r\n]/.test(name)
      || email.length > 254 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)
      || !/^[+() .0-9-]{7,30}$/.test(phone) || phone.replace(/\D/g, '').length < 7
      || !(resume instanceof File) || !/\.pdf$/i.test(resume.name)
      || resume.type !== 'application/pdf' || resume.size > maxFileSize) return finish(400)
    const pdf = Buffer.from(await resume.arrayBuffer())
    if (!pdf.subarray(0, 5).equals(Buffer.from('%PDF-')) || !pdf.subarray(-1024).includes('%%EOF')) return finish(400)

    try {
      const response = await send('https://api.resend.com/emails', {
        method: 'POST',
        signal: AbortSignal.timeout(15_000),
        headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from, to: ['clinic1924@healthwatchclinic.com'], reply_to: email,
          subject: 'Job application — ' + job.title.en,
          text: [job.title.en, name, phone, email].join('\n'),
          attachments: [{ filename: 'resume.pdf', content: pdf.toString('base64') }],
        }),
      })
      return finish(response.ok && (await response.json()).id ? 201 : 502)
    } catch {
      return finish(502)
    }
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  applicationServer({
    origin: process.env.CAREERS_SITE_ORIGIN,
    from: process.env.APPLICATION_FROM,
    apiKey: process.env.RESEND_API_KEY,
  }).listen(Number(process.env.PORT || 3000))
}
