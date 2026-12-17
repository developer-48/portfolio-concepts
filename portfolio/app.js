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
  const grid = document.querySelector('.project-grid');
  const showcase = document.querySelector('.showcase');
  const views = document.querySelectorAll('[data-view]');
  views.forEach(button => button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    views.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
    grid.hidden = button.dataset.view !== 'grid';
    showcase.hidden = !grid.hidden;
    if (window.gsap && !reducedMotion.matches) {
      gsap.fromTo(grid.hidden ? showcase : grid, { y: 8 },
        { y: 0, duration: .38, ease: 'power2.out', clearProps: 'transform', overwrite: true });
    }
  }));

  const projects = {
    kf21: { title: 'KF21', url: 'https://kf21.ru/', caption: 'Сайт образовательного проекта · Разработка с нуля по макету', description: 'Публичный лендинг образовательного проекта. Реализовал сайт с нуля по предоставленному макету.', role: 'Выполнил фронтенд-реализацию всего лендинга, адаптивную вёрстку и собственные визуальные доработки.', status: 'Показан публичный лендинг. Опыт работы над личными кабинетами описан отдельно.' },
    donuts: { title: '39 Donuts', url: 'https://developer-48.github.io/39donuts-franchise-concept-demo/', caption: 'Редизайн сайта франшизы · Дизайн и разработка', description: 'Самостоятельный редизайн рекламного сайта франшизы: структура, визуальная концепция и реализация.', role: 'Полностью разработал новый дизайн и сайт без участия других дизайнеров и разработчиков.', status: 'Здесь доступна демонстрация редизайна.' },
    conference: {
      title: "Конференция KF21",
      url: "https://educonf.kf21.ru/",
      caption: "Сайт конференции · Программа и регистрация",
      description: "Сайт конференции «Классы Физтех XXI: среда для STEM-мышления» с расписанием по онлайн-залам, карточками спикеров и секцией для докладов.",
      role: "Доработал дизайн по исходным референсам и полностью реализовал фронтенд: программу с фильтрацией по залам, карточки спикеров и форму регистрации участников.",
      status: "Конференция прошла 13 декабря 2026 года. На сайте доступны программа и материалы.",
    },
    luch: {
      title: "Олимпиада «ЛУЧ»",
      url: "https://olymp.kf21.ru/",
      caption: "Олимпиада «ЛУЧ» · Регистрация и оплата участия",
      description: "Сайт всероссийского математического конкурса для школьников. Информационная страница, регистрация и оплата участия.",
      role: "Доработал исходную концепцию дизайна и полностью реализовал фронтенд: страницы олимпиады, форму со справочником школ и сценарий перехода к оплате с отображением результата.",
      status: "Публичный сайт олимпиады.",
    },
    atlas: {"title": "ATLAS", "url": "../atlas/", "caption": "ATLAS · Концепт сайта детейлинг-студии", "description": "Сайт детейлинга с подробным составом услуг, этапами работы и подбором ухода под автомобиль.", "role": "Разработал дизайн и четыре страницы. Создал расчёт программы с учётом класса автомобиля и дополнений, интерактивную автомобильную сцену с четырьмя кузовами и скачивание персонального брифа.", "status": "Самостоятельный авторский концепт для портфолио. Бренд, изображения, услуги и цены вымышлены. Реальные заявки и оплата недоступны."}
  };
  document.querySelectorAll('[data-showcase]').forEach(button => button.addEventListener('click', () => {
    const key = button.dataset.showcase, project = projects[key];
    document.querySelectorAll('[data-showcase]').forEach(other => other.setAttribute('aria-pressed', String(other === button)));
    document.querySelectorAll('[data-shot]').forEach(image => {
      const active = image.dataset.shot === key;
      image.classList.toggle('is-active', active);
      image.setAttribute('aria-hidden', String(!active));
    });
    const stage = document.getElementById('showcase-link');
    stage.dataset.project = key;
    stage.href = project.url;
    document.getElementById('preview-detail').dataset.case = key;
    stage.setAttribute('aria-label', 'Открыть ' + project.title);
    document.getElementById('showcase-caption').textContent = project.caption;
  }));
  const dialog = document.getElementById('case-dialog');
  document.querySelectorAll('[data-case]').forEach(button => button.addEventListener('click', () => {
    const project = projects[button.dataset.case];
    for (const [id, text] of Object.entries({ 'case-title': project.title, 'case-description': project.description, 'case-role': project.role, 'case-status': project.status })) document.getElementById(id).textContent = text;
    document.getElementById('case-link').href = project.url;
    dialog.showModal();
    dialog.scrollTop = 0;
  }));
  document.getElementById('close-case').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target !== dialog) return; const rect = dialog.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close(); });
  if (window.gsap && !reducedMotion.matches) {
    gsap.from('.hero-content > *', { y: 17, duration: .8, stagger: .06, ease: 'power3.out', clearProps: 'transform' });
  }
})();
