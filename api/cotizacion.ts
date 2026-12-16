import { content } from '../src/data/content.ts';
import { settings } from '../src/data/settings.ts';

declare const process: { env: Record<string, string | undefined> };

const recipient = 'administracion@hyssopecu.com';
const maxBodyBytes = 40_960;
const options: Record<string, Set<string>> = {
  service: new Set(content.services.items.map(({ title }) => title)),
  frequency: new Set(settings.frequencyOptions.map(({ value }) => value)),
  size: new Set(settings.sizeOptions.map(({ value }) => value)),
};

function reply(status: number, code: string, headers: Record<string, string> = {}) {
  return Response.json({ code }, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

async function parseBody(request: Request) {
  const reader = request.body!.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let body = '';
  let bytes = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > maxBodyBytes) {
      await reader.cancel();
      return null;
    }
    body += decoder.decode(value, { stream: true });
  }
  return JSON.parse(body + decoder.decode()) as Record<string, unknown> | null;
}

export default {
  async fetch(request: Request) {
    if (request.method !== 'POST') return reply(405, 'method', { Allow: 'POST' });
    if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      return reply(415, 'content_type');
    }
    const { TURNSTILE_SECRET_KEY, QUOTE_ORIGIN, RESEND_API_KEY, QUOTE_FROM_EMAIL, PUBLIC_PRIVACY_URL } = process.env;
    if (!TURNSTILE_SECRET_KEY || !QUOTE_ORIGIN || !RESEND_API_KEY || !QUOTE_FROM_EMAIL || !PUBLIC_PRIVACY_URL?.trim()) {
      return reply(503, 'unavailable');
    }
    if (request.headers.get('origin') !== QUOTE_ORIGIN) return reply(403, 'origin');
    if (!request.body) return reply(400, 'invalid_body');

    let input;
    try {
      input = await parseBody(request);
    } catch {
      return reply(400, 'invalid_body');
    }
    if (!input || typeof input !== 'object' || Array.isArray(input)) return reply(400, 'invalid_body');
    const fields: Record<string, string> = {};
    for (const field of [...content.contact.fields, { name: 'message', required: false }]) {
      const value = input[field.name] ?? '';
      if (typeof value !== 'string' || value.length > (field.name === 'message' ? 5000 : 200)) {
        return reply(400, 'invalid_field');
      }
      const normalized = value.trim();
      if ((field.required && !normalized) || (options[field.name] && !options[field.name].has(normalized))) {
        return reply(400, 'invalid_field');
      }
      fields[field.name] = normalized;
    }
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/u.test(fields.email) || input.consent !== 'on') {
      return reply(400, 'invalid_field');
    }
    const token = input['cf-turnstile-response'];
    if (typeof token !== 'string' || !token.trim() || token.length > 2048) return reply(403, 'challenge');

    try {
      const verification = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        body: new URLSearchParams({ secret: TURNSTILE_SECRET_KEY, response: token }),
        signal: AbortSignal.timeout(5000),
      });
      if (!verification.ok) return reply(503, 'unavailable');
      const result = await verification.json();
      if (result.success !== true || result.action !== 'quote' || result.hostname !== new URL(QUOTE_ORIGIN).hostname) {
        return reply(403, 'challenge');
      }

      const lines = content.contact.fields.map(({ name, label }) => `${label.replace(/ \*$/, '')}: ${fields[name] || 'Sin indicar'}`);
      lines.push('', 'Mensaje:', fields.message || 'Sin mensaje', '', 'Consentimiento: aceptado en el formulario.');
      const email = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: QUOTE_FROM_EMAIL, to: [recipient], subject: 'Nueva solicitud de cotización | HYSSOP', text: lines.join('\n') }),
        signal: AbortSignal.timeout(8000),
      });
      return email.ok ? reply(200, 'accepted') : reply(502, 'mail_unavailable');
    } catch {
      return reply(503, 'unavailable');
    }
  },
};
