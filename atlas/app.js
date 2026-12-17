(() => {
  const $ = selector => document.querySelector(selector);
  const money = value => new Intl.NumberFormat('ru-RU').format(value) + ' ₽';
  const icon = Studio.icon;
  // Native lazy-loading may fetch photos several screens away on slow networks.
  // Start these secondary images only when their own block is approaching.
  const imageObserver='IntersectionObserver' in window?new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){const image=entry.target;image.src=image.dataset.src;delete image.dataset.src;imageObserver.unobserve(image);}},{rootMargin:'200px'}):null;
  function observeImage(image){if(!image?.dataset.src)return;if(imageObserver)imageObserver.observe(image);else{image.src=image.dataset.src;delete image.dataset.src;}}
  document.querySelectorAll('img[data-src]').forEach(observeImage);
  const services = {
    film: {title:'Защита кузова плёнкой',text:'Оклеиваем капот, передний бампер, крылья и зеркала. Прозрачная плёнка принимает на себя мелкие удары камней и сохраняет заводской лак.',image:'../assets/atlas-v9/film.webp',alt:'Укладка прозрачной защитной плёнки на капот зелёного Porsche 911',caption:'01 / Защита кузова',items:['Подбор зон и материала','Очистка и подготовка поверхности','Оклейка и контроль прилегания'],price:85000,time:'3–4 дня',href:'protection.html'},
    polish: {title:'Полировка кузова',text:'Под направленным светом на лаке видна сетка мелких царапин. Подбираем круг и пасту на пробном участке, чтобы вернуть глянец и сохранить слой лака.',image:'../assets/atlas-v9/polish.webp',alt:'Полировка капота Porsche 911 машинкой с мягким кругом',caption:'02 / Восстановление блеска',items:['Оценка состояния лакокрасочного покрытия','Согласование степени коррекции','Финишная обработка и контроль света'],price:24000,time:'1–2 дня',href:'paint.html'},
    coating: {title:'Керамическое покрытие',text:'Наносим керамику на чистый обезжиренный лак. Вода собирается в капли и скатывается, а дорожную грязь легче смыть.',image:'../assets/atlas-v9/coating.webp',alt:'Нанесение керамического состава аппликатором на зелёный кузов Porsche 911',caption:'03 / Защитные составы',items:['Подготовка поверхности перед нанесением','Выбор состава под задачу','Выдержка и рекомендации по уходу'],price:14000,time:'от 1 дня',href:'paint.html?service=coating'},
    interior: {title:'Химчистка салона',text:'Чистим сиденья, дверные карты и ковры. Подбираем средства для каждого материала, чтобы сохранить матовую фактуру кожи и мягкость ворса.',image:'../assets/atlas-v9/interior.webp',alt:'Деликатная чистка кожаного сиденья в салоне Porsche 911',caption:'04 / Уход за интерьером',items:['Оценка материалов и загрязнений','Очистка кожи, текстиля и пластика','Сушка и проверка труднодоступных зон'],price:11000,time:'1–2 дня',href:'interior.html'}
  };
  const hero = $('.a-hero');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function showFrame(images, index) {
    images.forEach((image, i) => {
      image.classList.toggle('is-current', i === index);
      image.setAttribute('aria-hidden', String(i !== index));
    });
  }

  if (hero) {
    const stage = $('.gallery-images');
    const images = [...stage.querySelectorAll('img')];
    const thumbs = [...document.querySelectorAll('.gallery-thumbs button')];
    const scale = $('.frame-scale');
    let frame = 0;
    function selectFrame(index) {
      frame = (index + images.length) % images.length;
      showFrame(images, frame);
      thumbs.forEach((button, i) => button.setAttribute('aria-pressed', String(i === frame)));
      scale.querySelector('span').textContent = String(frame + 1).padStart(2, '0');
      scale.style.setProperty('--frame', frame * 100 + '%');
      $('#gallery-caption').textContent = images[frame].alt;
    }
    thumbs.forEach((button, i) => button.addEventListener('click', () => selectFrame(i)));
    hero.querySelectorAll('[data-step]').forEach(button => {
      button.addEventListener('click', () => selectFrame(frame + Number(button.dataset.step)));
    });
    hero.addEventListener('keydown', event => {
      if (!event.target.closest('.hero-bottom') || !['ArrowRight','ArrowLeft'].includes(event.key)) return;
      event.preventDefault();
      selectFrame(frame + (event.key === 'ArrowRight' ? 1 : -1));
      if (event.target.closest('.gallery-thumbs')) thumbs[frame].focus({preventScroll:true});
    });
    let start;
    hero.addEventListener('pointerdown', event => {
      if (event.pointerType === 'touch' && event.isPrimary && !event.target.closest('a,button')) start = event;
    });
    hero.addEventListener('pointercancel', () => start = null);
    hero.addEventListener('pointerup', event => {
      if (event.pointerId !== start?.pointerId) return;
      const dx = event.clientX - start.clientX, dy = event.clientY - start.clientY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) selectFrame(frame - Math.sign(dx));
      start = null;
    });

    if (window.gsap && window.ScrollTrigger) {
      const motion = gsap.matchMedia();
      motion.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.hero-copy > *', { y: 18, opacity: 0, duration: .78, stagger: .07, ease: 'power3.out', clearProps:'opacity,transform' });
        gsap.to(stage, { yPercent: 9, scale: 1.055, ease: 'none',
          scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: .6 } });
        gsap.from('.programs a', { y: 36, stagger: .08, duration: .9, ease: 'power3.out',
          scrollTrigger: { trigger: '.programs', start: 'top 94%', once: true }, clearProps: 'transform' });
      });
      motion.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
        const reflection = document.createElement('i');
        stage.append(reflection);
        const horizontal = gsap.quickTo(reflection,'x',{duration:.85, ease:'power2.out'});
        const vertical = gsap.quickTo(reflection,'y',{duration:.85, ease:'power2.out'});
        function shine(event) {
          const bounds = hero.getBoundingClientRect();
          horizontal(event.clientX - bounds.left);
          vertical(event.clientY - bounds.top);
        }
        hero.addEventListener('pointermove', shine);
        return () => {
          hero.removeEventListener('pointermove', shine);
          reflection.remove();
        };
      });
    }
  }

  function setupServices() {
    const panel = $('#a-service-panel');
    if (!panel) return;
    const tabs = [...document.querySelectorAll('[data-service]')];
    const photos = tabs.map(button => {
      const item = services[button.dataset.service];
      return `<img data-src="${item.image}" alt="${item.alt}" width="1536" height="1024" loading="lazy" fetchpriority="low">`;
    });
    panel.innerHTML = `<div class="service-image">${photos.join('')}<span></span></div><div class="service-description"></div>`;
    const images = [...panel.querySelectorAll('img')];
    images.forEach(observeImage);
    const copy = panel.querySelector('.service-description');
    function activate(index) {
      const item = services[tabs[index].dataset.service];
      tabs.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
      showFrame(images, index);
      panel.querySelector('.service-image span').textContent = item.caption;
      copy.innerHTML = `<h3>${item.title}</h3>
        <p>${item.text}</p>
        <ul>${item.items.map(text => `<li>${icon('check')}${text}</li>`).join('')}</ul>
        <div class="service-facts">
          <div><small>Стоимость</small><b>от ${money(item.price)}</b></div>
          <div><small>Срок</small><b>${item.time}</b></div>
        </div>
        <a class="a-button secondary" href="${item.href}">Подробнее об услуге ${icon('chevron-right')}</a>`;
      if (window.gsap && !reduced.matches) {
        gsap.fromTo(copy.children, { y: 8, opacity: .5 }, { y: 0, opacity: 1, duration: .38, stagger: .035, ease: 'power2.out', clearProps: 'transform,opacity' });
      }
    }
    tabs.forEach((button, i) => button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') !== 'true') activate(i);
    }));
    const selected = new URLSearchParams(location.search).get('service');
    activate(Math.max(0, tabs.findIndex(button => button.dataset.service === selected)));
  }
  setupServices();

  // The paint page serves two tabs. Keep the route back to the chosen service.
  if (new URLSearchParams(location.search).get('service') === 'coating') {
    const back = $('.route-back[data-coating-return]');
    if (back) {
      back.href = back.dataset.coatingReturn;
      const image = $('.detail-body img');
      image.src = services.coating.image;
      image.alt = services.coating.alt;
    }
  }

  const menu = $('[data-menu]');
  document.addEventListener('click', event => {
    if (menu?.getAttribute('aria-expanded') === 'true' && !event.target.closest('.a-nav')) menu.click();
  });

  const steps = [...document.querySelectorAll('[data-process-step]')];
  const processImages = [...document.querySelectorAll('.process-visual img')];
  steps.forEach((button,index) => button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') === 'true';
    steps.forEach((step,i) => {
      const expanded = !open && index === i;
      step.setAttribute('aria-expanded',String(expanded));
      document.getElementById(step.getAttribute('aria-controls')).setAttribute('aria-hidden',String(!expanded));
    });
    showFrame(processImages,index);
    $('.process-count span').textContent = String(index+1).padStart(2,'0');
  }));
  if(!$('#configuration-result'))return;
  const Care=window.AtlasCare;
  const {extras}=Care;
  let state=Care.initial(new URLSearchParams(location.search).get('package'));
  let configuration;
  function render(changed){
    const c=configuration=Care.calculate(state);
    document.querySelectorAll('input[name="car-class"]').forEach(input=>input.checked=input.value===state.vehicle);
    document.querySelectorAll('input[name="package"]').forEach(input=>input.checked=input.value===state.program);
    document.querySelectorAll('input[name="extra"]').forEach(input=>{
      const included=c.pack.includes.includes(input.value);
      input.checked=c.effective.includes(input.value);
      input.disabled=included;
      input.closest('label').dataset.included=String(included);
      $(`[data-extra-cost="${input.value}"]`).textContent=included?'В программе':'+ '+money(Math.round(extras[input.value].price*c.factor));
    });
    $('#interior-extra-note').textContent=c.pack.includes.includes('interior')?'Уже включена. Повторной оплаты нет.':'Кожа, текстиль, пластик и сушка';
    $('#configuration-result').dataset.package=c.key;
    $('#package-title').textContent=c.pack.title;
    $('#package-included').innerHTML=c.pack.items.map(text=>`<li>${icon('check')}${text}</li>`).join('');
    $('#estimate-price').textContent='от '+money(c.total);
    $('#preview-price-value').textContent='от '+money(c.total);
    $('#estimate-duration').textContent='Программа: '+c.pack.time+(c.chosen.length?' · дополнения могут увеличить срок':'');
    $('#estimate-breakdown').innerHTML=`<div><span>${c.pack.title}</span><span>${money(c.base)}</span></div>`+c.chosen.map(item=>`<div><span>${item.title}</span><span>${money(Math.round(item.price*c.factor))}</span></div>`).join('');
    window.AtlasShowroom?.update({vehicle:c.vehicle,key:c.key,extras:c.effective,changed});
  }
  document.querySelectorAll('.configure-options input').forEach(input=>input.addEventListener('change',()=>{
    const type={'car-class':'vehicle',package:'program',extra:'extra'}[input.name];
    state=Care.change(state,{type,value:input.value,checked:input.checked});
    render(type==='extra'?input.value:type);
  }));
  document.querySelectorAll('[data-package-link]').forEach(link=>link.addEventListener('click',()=>{
    state=Care.change(state,{type:'program',value:link.dataset.packageLink});render('program');
  }));
  render();
  const brief=$('#a-brief');
  document.querySelectorAll('[data-save-brief]').forEach(button=>button.addEventListener('click',()=>{
    const c=configuration;
    $('#brief-estimate').innerHTML=`${c.className} · ${c.pack.title}<b>от ${money(c.total)}</b>Ориентир: ${c.pack.time}${c.chosen.length?' без учёта времени на дополнения':''}`;
    $('#brief-error').textContent='';$('#brief-success').textContent='';
    brief.showModal();
  }));
  $('#a-brief-form').addEventListener('submit',event=>{
    event.preventDefault();
    const model=$('#car-model'),year=$('#car-year');
    model.removeAttribute('aria-invalid');year.removeAttribute('aria-invalid');
    $('#brief-error').textContent='';$('#brief-success').textContent='';
    if(!model.value.trim()){model.setAttribute('aria-invalid','true');$('#brief-error').textContent='Укажите марку и модель автомобиля.';model.focus();return;}
    if(year.value.trim()&&(!/^\d{4}$/.test(year.value.trim())||Number(year.value)<1900||Number(year.value)>new Date().getFullYear()+1)){
      year.setAttribute('aria-invalid','true');$('#brief-error').textContent='Укажите год четырьмя цифрами: от 1900 до '+(new Date().getFullYear()+1)+'.';year.focus();return;
    }
    const c=configuration;
    Studio.download('atlas-care-brief.txt',[
      'ATLAS — демонстрационный бриф','',
      'Автомобиль: '+model.value.trim(),'Год: '+(year.value.trim()||'не указан'),'Класс: '+c.className,'',
      'Программа: '+c.pack.title,...c.pack.items.map(item=>'• '+item),'Базовая стоимость для выбранного класса: '+money(c.base),'',
      'Дополнения:',...(c.chosen.length?c.chosen.map(item=>'• '+item.title+': '+money(Math.round(item.price*c.factor))):['Нет']),
      '', 'Предварительно: от '+money(c.total),'Ориентир по базовой программе: '+c.pack.time,
      c.chosen.length?'Дополнения могут увеличить срок.':'','Пожелания: '+($('#car-note').value.trim()||'не указаны'),'',
      'Вымышленная студия. Демонстрационные цены. Заказ не создан, данные никуда не отправлены.',
      'Окончательный состав, цена и срок в реальной студии согласуются после осмотра автомобиля.'
    ].join('\n'));
    $('#brief-success').textContent='Бриф подготовлен к скачиванию. Заказ не создавался.';
  });
})();
