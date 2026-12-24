import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applicationServer } from './applications.mjs'

test('Serve only active positions and send valid PDF applications to the clinic', async t => {
  const origin = 'https://preview.example'
  const jobs = [], outbox = []
  const server = applicationServer({
    origin, jobs, from: 'jobs@example.com', apiKey: 'test',
    send: async (_, options) => {
      outbox.push(JSON.parse(options.body))
      return Response.json({ id: 'test-receipt' })
    },
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const submit = async (fields = {}, site = origin) => {
    const body = new FormData()
    for (const [key, value] of Object.entries({
      name: 'Test Applicant', email: 'example@example.org', phone: '405-555-0123', position: 'test',
      resume: new File(['%PDF-1.4\n%%EOF'], 'dummy.pdf', {type:'application/pdf'}), ...fields,
    })) body.set(key, value)
    const result = await fetch('http://127.0.0.1:' + server.address().port + '/applications', {
      method: 'POST', headers: { Origin: site }, body,
    })
    return result.status
  }
  assert.equal(await submit(), 404)
  jobs.push({id: 'test', title: { en: 'Test position' }})
  assert.equal(await submit({}, 'https://outside.example'), 403)
  assert.equal(await submit({position:'closed'}), 400)
  assert.equal(await submit({email:'invalid'}), 400)
  assert.equal(await submit({website:'spam'}), 400)
  assert.equal(await submit({resume:new File(['invalid'], 'bad.pdf', {type:'application/pdf'})}), 400)
  assert.equal(await submit({resume:new File([new Uint8Array(5_100_000)], 'big.pdf')}), 413)
  assert.equal(outbox.length, 0)
  assert.equal(await submit(), 201)
  assert.equal(outbox.length, 1)
  assert.deepEqual(outbox[0].to, ['clinic1924@healthwatchclinic.com'])
  assert.equal(outbox[0].reply_to, 'example@example.org')
  assert.equal(outbox[0].attachments[0].filename, 'resume.pdf')
})
