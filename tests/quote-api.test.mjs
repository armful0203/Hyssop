import assert from 'node:assert/strict';
import { test } from 'node:test';
import endpoint from '../api/cotizacion.ts';
import { content } from '../src/data/content.ts';

test('valida la cotización y Turnstile antes de enviar correo como texto plano', async (t) => {
  const config = {
    QUOTE_ORIGIN: 'https://hyssop.example',
    PUBLIC_PRIVACY_URL: '/privacidad',
    TURNSTILE_SECRET_KEY: 'turnstile-test',
    RESEND_API_KEY: 'resend-test',
    QUOTE_FROM_EMAIL: 'HYSSOP <cotizaciones@hyssop.example>',
  };
  const previous = Object.fromEntries(Object.keys(config).map(key => [key, process.env[key]]));
  Object.assign(process.env, config);
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  const payload = {
    name: 'Contacto de prueba', company: 'Empresa de prueba', email: 'cliente@example.com',
    service: content.services.items[0].title, frequency: 'Semanal', size: 'Hasta 100 m²',
    message: 'Entrega <detalles> & horario', consent: 'on', 'cf-turnstile-response': 'test-token',
  };
  const request = (data, origin = config.QUOTE_ORIGIN) => new Request(`${config.QUOTE_ORIGIN}/api/cotizacion`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify(data),
  });
  const upstream = t.mock.method(globalThis, 'fetch', () => Response.json({ success: false }));
  assert.equal((await endpoint.fetch(request({ ...payload, frequency: 'OTHER' }))).status, 400);
  assert.equal((await endpoint.fetch(request({ ...payload, message: 'a'.repeat(41_000) }))).status, 400);
  assert.equal((await endpoint.fetch(request(payload, 'https://other.example'))).status, 403);
  assert.equal((await endpoint.fetch(request({ ...payload, 'cf-turnstile-response': '' }))).status, 403);
  assert.equal(upstream.mock.callCount(), 0);
  assert.equal((await endpoint.fetch(request(payload))).status, 403);
  assert.equal(upstream.mock.callCount(), 1);

  upstream.mock.mockImplementation((url, init) => {
    if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      return Response.json({ success: true, action: 'quote', hostname: 'hyssop.example' });
    }
    assert.equal(url, 'https://api.resend.com/emails');
    const mail = JSON.parse(init.body);
    assert.deepEqual(mail.to, ['administracion@hyssopecu.com']);
    assert.ok(mail.text.includes(payload.message));
    assert.equal(mail.html, undefined);
    return Response.json({ id: 'mail-test' });
  });
  assert.equal((await endpoint.fetch(request(payload))).status, 200);
  assert.equal(upstream.mock.callCount(), 3);
});
