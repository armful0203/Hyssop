import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const source = ts.transpileModule(readFileSync(new URL('../src/scripts/quote-form.ts', import.meta.url), 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
}).outputText;

function setup(endpoint = '/test-only') {
  let handler;
  let requests = 0;
  let finish;
  let reset = false;
  const input = { disabled: false, value: 'Datos de prueba' };
  const submit = { disabled: false, textContent: 'Enviar' };
  const status = { hidden: true, dataset: {}, textContent: '' };
  const attributes = new Map();
  const form = {
    dataset: { endpoint },
    elements: { namedItem: () => null },
    querySelector: selector => ({ '.status': status, 'button[type="submit"]': submit })[selector] ?? null,
    querySelectorAll: () => [input],
    addEventListener: (_, fn) => { handler = fn; },
    reportValidity: () => true,
    setAttribute: (name, value) => attributes.set(name, value),
    removeAttribute: name => attributes.delete(name),
    reset: () => { reset = true; input.value = ''; },
  };
  vm.runInNewContext(source, {
    document: { querySelector: () => form, querySelectorAll: () => [] },
    FormData: class { entries() { return [['name', input.value]][Symbol.iterator](); } },
    fetch: () => { requests++; return new Promise((resolve, reject) => { finish = { resolve, reject }; }); },
    AbortSignal,
    HTMLSelectElement: class {},
  });
  return {
    submit, status, input, attributes,
    send: () => handler({ preventDefault() {} }),
    get requests() { return requests; },
    get finish() { return finish; },
    get reset() { return reset; },
  };
}

test('sin endpoint no realiza solicitudes', async () => {
  const state = setup('');
  await state.send();
  assert.equal(state.requests, 0);
});

test('bloquea solicitudes duplicadas mientras está enviando', async () => {
  const state = setup();
  const pending = state.send();
  assert.equal(state.status.dataset.state, 'sending');
  assert.equal(state.submit.disabled, true);
  assert.equal(state.input.disabled, true);
  await state.send();
  assert.equal(state.requests, 1);
  state.finish.resolve({ ok: true });
  await pending;
  assert.equal(state.status.dataset.state, 'success');
  assert.equal(state.reset, true);
  assert.equal(state.submit.disabled, false);
  assert.equal(state.attributes.has('aria-busy'), false);
});

test('un error HTTP conserva datos y permite reintentar', async () => {
  const state = setup();
  const pending = state.send();
  state.finish.resolve({ ok: false, status: 500 });
  await pending;
  assert.equal(state.status.dataset.state, 'error');
  assert.equal(state.reset, false);
  assert.equal(state.input.value, 'Datos de prueba');
  assert.equal(state.input.disabled, false);
  const retry = state.send();
  assert.equal(state.requests, 2);
  state.finish.resolve({ ok: true });
  await retry;
  assert.equal(state.status.dataset.state, 'success');
});

test('un error de red conserva datos y restaura el botón', async () => {
  const state = setup();
  const pending = state.send();
  state.finish.reject(new Error('Sin conexión'));
  await pending;
  assert.equal(state.status.dataset.state, 'error');
  assert.equal(state.input.value, 'Datos de prueba');
  assert.equal(state.submit.textContent, 'Enviar');
  assert.equal(state.submit.disabled, false);
});
