(() => {
  const menu = document.querySelector('.menu-button');
  const nav = document.getElementById('navigation');
  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  }
  menu.addEventListener('click', event => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    setMenu(open);
    if (open && !event.detail) nav.querySelector('a').focus();
  });
  document.addEventListener('click', event => {
    if (nav.classList.contains('is-open') && !menu.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', event => {
    if (nav.classList.contains('is-open') && !nav.contains(event.target) && !menu.contains(event.target)) setMenu(false);
  });
  matchMedia('(max-width: 740px)').addEventListener('change', () => setMenu(false));

  const clock = document.getElementById('local-time');
  const localTime = new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Europe/Moscow', hour: '2-digit', minute: '2-digit'
  });
  function updateTime() {
    clock.dateTime = clock.textContent = localTime.format(new Date());
    setTimeout(updateTime, 60000 - Date.now() % 60000);
  }
  updateTime();

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  if (window.gsap && !reducedMotion.matches) {
    gsap.from('.hero-content > *', { y: 17, duration: .8, stagger: .06, ease: 'power3.out', clearProps: 'transform' });
  }
})();
