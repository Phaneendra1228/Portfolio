(() => {
  const find = selector => document.querySelector(selector);
  const palette = find('#palette');
  const input = palette.querySelector('input');
  const download = () => find('#resume-download-link').click();
  find('#download').onclick = download;
  const actions = () => [
    ...Array.from(document.querySelectorAll('section[id]:not([hidden])'), section => [
      section.id==='home'?'Home':section.querySelector('h2')?.textContent.trim() || section.id, () => location.hash = section.id
    ]),
    ['Recruiter View', () => location.hash = 'recruiter'],
    ['Download resume', download],
    ['Toggle theme', () => find('#theme-switch').click()],
    ['Ask Phaneendra AI', () => find('#ai-chat-bubble').click()]
  ];
  input.oninput = () => {
    const list = palette.querySelector('div');
    list.replaceChildren();
    for (const [label, run] of actions()) {
      if (!label.toLowerCase().includes(input.value.trim().toLowerCase())) continue;
      const option = document.createElement('button');
      option.textContent = label;
      option.onclick = () => { palette.close(); run(); };
      list.append(option);
    }
    if (!list.children.length) list.textContent = 'No matching commands';
  };
  find('#commands').onclick = () => {
    input.value = '';
    input.oninput();
    palette.showModal();
    input.focus();
  };
  palette.onclick = event => {
    if (event.target === palette) palette.close();
  };
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (palette.open) palette.close();
      else find('#commands').click();
    } else if (palette.open) {
      if (event.key === 'Enter' && event.target === input) palette.querySelector('button')?.click();
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const options = Array.from(palette.querySelectorAll('input,button'));
        const next = options.indexOf(event.target) + (event.key === 'ArrowDown' ? 1 : -1);
        options[(next + options.length) % options.length].focus();
      }
    } else if (event.key === 'Escape' && find('.menu.active')) find('.menu-btn').click();
  });

  const links = document.querySelectorAll('.menu a[href^="#"]:not([href="#"])');
  const menu = find('#site-menu');
  function markSection(link) {
    if (!link || matchMedia('(max-width:1100px)').matches || !menu.offsetWidth) return;
    const rect = link.getBoundingClientRect();
    menu.style.setProperty('--active-left', (rect.left - menu.getBoundingClientRect().left) + 'px');
    menu.style.setProperty('--active-width', rect.width + 'px');
  }
  let offsets = [];
  const updateOffsets = () => {
    offsets = Array.from(links, link => find(link.hash).getBoundingClientRect().top + scrollY);
    activeSection();
  };
  const activeSection = () => {
    if (document.querySelector("#portfolio-home").hidden) return;
    let current = links[0];
    const marker = scrollY + innerHeight * .36;
    offsets.forEach((top, i) => { if (top < marker) current = links[i]; });
    if (!current.hasAttribute('aria-current')) {
      links.forEach(link => link === current ? link.setAttribute('aria-current','location') : link.removeAttribute('aria-current'));
      markSection(current);
    }
  };
  new ResizeObserver(() => markSection(menu.querySelector('[aria-current]'))).observe(menu);
  const toggle = find('.menu-btn');
  const narrow = matchMedia('(max-width:1100px)');
  toggle.addEventListener('click', () => {
    const open = menu.classList.contains('active');
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (open) menu.querySelector('a').focus({preventScroll:true});
    else toggle.focus({preventScroll:true});
  });
  menu.addEventListener('click', event => {
    if (event.target.closest('a')) toggle.setAttribute('aria-label','Open menu');
  });
  function closeDropdown(event) {
    if (menu.classList.contains('active') && !menu.contains(event.target) && !toggle.contains(event.target)) {
      const target = event.target;
      toggle.click();
      if (event.type === 'focusin' && target.isConnected) target.focus({preventScroll:true});
    }
  }
  document.addEventListener('pointerdown', closeDropdown);
  document.addEventListener('focusin', closeDropdown);
  narrow.addEventListener('change', () => {
    if (!narrow.matches && menu.classList.contains('active')) find('.menu-btn').click();
  });
  const sizes = new ResizeObserver(updateOffsets);
  document.querySelectorAll('#portfolio-home > *').forEach(item => sizes.observe(item));
  addEventListener('hashchange', updateOffsets);
  addEventListener('scroll', activeSection, {passive:true});
  activeSection();

})();

// Animate each item once, including content refreshed from the profile database.
(() => {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const skills = document.querySelectorAll('.skills-bg img');
  skills.forEach(img => {
    const fallback = () => { img.hidden = true; img.parentElement.classList.add('text-only'); };
    img.addEventListener('error', fallback);
    if (img.complete && !img.naturalWidth) fallback();
  });
  if (matchMedia('(pointer: coarse), (max-width: 820px)').matches || !motion.matches || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(entries => {
    let order = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      if (!motion.matches || entry.boundingClientRect.top < 0) continue;
      const item = entry.target;
      item.style.setProperty('--delay', Math.min(order++, 3) * 35 + 'ms');
      item.classList.add('arriving', 'entered');
      const finish = event => {
        if (event.target !== item || event.pseudoElement) return;
        item.classList.remove('arriving');
        item.removeEventListener('animationend', finish);
      };
      item.addEventListener('animationend', finish);
    }
  }, {threshold:0,rootMargin:'0px 0px 48px 0px'});
  document.querySelectorAll('.feature .duo article, .moment, .building, .tools, .impact a, section h2.title, #about .right, .focus a, .skill-group, .check-bg, #contact .column, .footer-col, .footer-horizon').forEach(item=>observer.observe(item));
  for (const grid of document.querySelectorAll('#projectsGrid,#educationGrid,#certificatesGrid,#blogGrid')) {
    const register = () => Array.from(grid.children).forEach(item=>{if(!item.classList.contains('entered'))observer.observe(item)});
    register();
    new MutationObserver(register).observe(grid,{childList:true});
  }
})();

const copyEmail = document.querySelector('#copyEmail');
let clearCopyStatus;
copyEmail.addEventListener('click', async () => {
  const address = copyEmail.previousElementSibling.querySelector('a');
  const label = copyEmail.querySelector('span');
  try {
    await navigator.clipboard.writeText(address.textContent.trim());
    label.textContent = 'Email copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(address);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    label.textContent = 'Selected for copying';
  }
  clearTimeout(clearCopyStatus);
  clearCopyStatus = setTimeout(() => { label.textContent = 'Copy email'; }, 2600);
});

(() => {
  const viewer = document.querySelector('#poster-view');
  const poster = viewer.querySelector('img');
  document.querySelector('#blogGrid').addEventListener('click', event => {
    const photo = event.target.closest('.blog-image');
    if (!photo) return;
    poster.src = photo.querySelector('img').src;
    poster.alt = photo.parentElement.querySelector('h3').textContent;
    viewer.showModal();
  });
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('close', () => poster.removeAttribute('src'));
})();

// Keep local time readable for visitors in other time zones.
(() => {
  const clock = document.querySelector('#hyderabad-time');
  const format = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true
  });
  function updateClock() {
    const now = new Date();
    clock.dateTime = now.toISOString();
    clock.textContent = format.format(now) + ' IST';
  }
  updateClock();
  setInterval(updateClock, 15000);
})();

// Keep the highlight local to the cover, without a continuous animation loop.
(() => {
  const cover = document.querySelector('#home');
  const enabled = matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)');
  let frame;
  cover.addEventListener('pointermove', event => {
    if (!enabled.matches || event.pointerType === 'touch') return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const rect = cover.getBoundingClientRect();
      cover.style.setProperty('--spot-x', event.clientX - rect.left + 'px');
      cover.style.setProperty('--spot-y', event.clientY - rect.top + 'px');
    });
  });
  cover.addEventListener('pointerleave', () => {
    cancelAnimationFrame(frame);
    cover.style.removeProperty('--spot-x');
    cover.style.removeProperty('--spot-y');
  });
})();

/* Keep the accessible totals stable while the visual counters animate. */
;(() => {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const row = document.querySelector('.impact');
  if (!row || !window.IntersectionObserver) return;
  let visible = false, started = false;
  const counters = Array.from(row.querySelectorAll('strong'), (source,index) => {
    const display = document.createElement('span');
    display.className = 'count-frame';
    display.setAttribute('aria-hidden','true');
    source.after(display);
    let frame, current = 0, target;
    function update(initial = false) {
      const next = Number(source.textContent);
      if (!Number.isFinite(next) || next === target) return;
      target = next;
      cancelAnimationFrame(frame);
      if (!visible || !motion.matches || current === next) {
        current = next;
        display.hidden = true;
        return;
      }
      const from = current;
      const start = performance.now() + (initial ? index * 75 : 0);
      const duration = initial ? 1150 : 550;
      display.hidden = false;
      display.textContent = from;
      function step(now) {
        const t = Math.max(0,Math.min(1,(now-start)/duration));
        current = Math.round(from + (next-from) * (1-Math.pow(1-t,2)));
        if (display.textContent !== String(current)) display.textContent = current;
        if (t<1 && motion.matches && visible) frame = requestAnimationFrame(step);
        else {display.hidden = true;current = next;}
      }
      frame=requestAnimationFrame(step);
    }
    new MutationObserver(()=>{if(started) update()}).observe(source,{childList:true,characterData:true,subtree:true});
    display.hidden=true;
    return update;
  });
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting && entry.intersectionRatio>=.3;
    if (visible && !started) {
      started=true;
      counters.forEach(update=>update(true));
    }
  },{threshold:[0,.3]}).observe(row);
})();
