# Careers applications

The static site shows the closed state while `src/data/openings.json` is empty. No form or external email service is needed in that state. The server also rejects submissions when there are no jobs.

## Opening a position

1. Confirm the job descriptions in both languages. Each entry in the shared JSON array has a unique `id`, a `title` object and a `description` object. Both objects contain `en` and `es` strings.
2. Run `node --test server/applications.test.mjs` to test the handler with a local mock outbox. Use synthetic data for testing.
3. When the clinic is ready for applications, configure an approved email provider and verified sender. This handler supports Resend. Run `node server/applications.mjs` as a separate HTTPS-backed Node service on Node 22.12 or later. Set `CAREERS_SITE_ORIGIN` to the exact site origin without a trailing slash, `APPLICATION_FROM` to the verified sender, and `RESEND_API_KEY` in the service’s secret settings. The server uses `PORT` or 3000. Keep credentials off the static host.
4. Set the static build’s `PUBLIC_APPLICATION_ENDPOINT` to the full HTTPS URL ending in `/applications`. Deploy the handler and site from the same revision. Test with a controlled mailbox before enabling real submissions to the clinic. The handler sends only to the clinic address configured in the code. It accepts a single PDF up to 5 MB and keeps no local copies. Check the provider’s retention settings and mailbox attachment scanning before launch.
5. When a job closes, remove the entry and redeploy the handler first, then the site. Stale forms cannot apply to a closed job.

Use this handler for hiring inquiries only. Patient appointment links go to the clinic’s phone scheduling page.
