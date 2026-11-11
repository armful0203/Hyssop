const trigger = document.querySelector<HTMLButtonElement>('.menu-toggle');
const menu = document.querySelector<HTMLDialogElement>('#mobile-menu');
const closeButton = menu?.querySelector<HTMLButtonElement>('.close');

if (trigger && menu && closeButton) {
  let returnFocus: HTMLElement | null = null;
  const closeMenu = () => menu.close();
  trigger.addEventListener('click', () => {
    if (menu.open) return;
    returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : trigger;
    menu.showModal();
    trigger.setAttribute('aria-expanded', 'true');
    document.body.classList.add('menu-open');
    closeButton.focus();
  });
  closeButton.addEventListener('click', closeMenu);
  menu.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const focusable = Array.from(menu.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), [tabindex="0"]'));
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  });
  menu.addEventListener('click', event => {
    if (event.target === menu && event.clientX >= menu.getBoundingClientRect().right) closeMenu();
  });
  menu.addEventListener('close', () => {
    trigger.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('menu-open');
    if (returnFocus && getComputedStyle(returnFocus).display !== 'none') returnFocus.focus();
  });
  menu.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach(link => {
    link.addEventListener('click', () => {
      closeMenu();
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;
      requestAnimationFrame(() => {
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
        target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
      });
    });
  });
  const desktop = matchMedia('(min-width: 1200px)');
  desktop.addEventListener('change', event => { if (event.matches && menu.open) closeMenu(); });

  const links = document.querySelectorAll<HTMLAnchorElement>('nav a[href^="#"]');
  const sections = ['inicio', 'servicios', 'protocolos', 'nosotros', 'contacto']
    .map(id => document.getElementById(id)).filter((node): node is HTMLElement => Boolean(node));
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (!visible) return;
      links.forEach(link => {
        if (link.hash === '#' + visible.target.id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }, { rootMargin: '0px 0px -65% 0px', threshold: 0 });
    sections.forEach(section => observer.observe(section));
  }
}
