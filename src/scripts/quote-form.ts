const form = document.querySelector<HTMLFormElement>('#quote-form');
if (form) {
  const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const status = form.querySelector<HTMLElement>('.status');
  const endpoint = form.dataset.endpoint ?? '';
  const challenge = form.querySelector<HTMLElement>('.cf-turnstile');
  let sending = false;

  document.querySelectorAll<HTMLAnchorElement>('[data-quote-service]').forEach(link => {
    link.addEventListener('click', () => {
      const select = form.elements.namedItem('service');
      if (select instanceof HTMLSelectElement) select.value = link.dataset.quoteService ?? '';
    });
  });

  const showStatus = (state: string, message: string) => {
    if (!status) return;
    status.hidden = false;
    status.dataset.state = state;
    status.textContent = message;
  };

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending || !submit) return;
    if (!endpoint) return;
    if (!form.reportValidity()) return;
    const data = Object.fromEntries(new FormData(form).entries());
    if (challenge && !data['cf-turnstile-response']) {
      showStatus('error', 'Completa la verificación de seguridad para enviar tu solicitud.');
      return;
    }
    sending = true;
    submit.disabled = true;
    const originalLabel = submit.textContent;
    submit.textContent = 'Enviando…';
    form.setAttribute('aria-busy', 'true');
    showStatus('sending', 'Enviando tu solicitud…');
    const controls = Array.from(form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input, select, textarea'));
    const enabledControls = controls.filter(control => !control.disabled);
    enabledControls.forEach(control => { control.disabled = true; });
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(20000),
      });
      if (response.status === 429) {
        showStatus('error', 'Se han realizado demasiados intentos. Espera unos minutos y vuelve a intentar.');
        return;
      }
      if (response.status === 403) {
        showStatus('error', 'Completa de nuevo la verificación de seguridad e inténtalo otra vez.');
        return;
      }
      if (!response.ok) throw new Error('HTTP ' + response.status);
      form.reset();
      showStatus('success', 'Tu solicitud se ha enviado correctamente.');
    } catch {
      showStatus('error', 'No pudimos enviar tu solicitud. Tus datos se conservan; inténtalo de nuevo.');
    } finally {
      enabledControls.forEach(control => { control.disabled = false; });
      sending = false;
      submit.disabled = false;
      submit.textContent = originalLabel;
      form.removeAttribute('aria-busy');
      if (challenge) (window as Window & { turnstile?: { reset: (widget: HTMLElement) => void } }).turnstile?.reset(challenge);
    }
  });
  if (submit && endpoint) submit.disabled = false;
}
