(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const C = window.KUMARAN, F = window.Figure;
  const el = (t, txt, cls) => { const e = document.createElement(t); if (txt) e.textContent = txt; if (cls) e.className = cls; return e; };

  /* ---------- Menu ---------- */
  const nav = $('#nav'), burger = $('.burger');
  const setMenu = o => { nav.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); burger.firstChild.textContent = o ? 'Close' : 'Menu'; };
  burger.onclick = () => setMenu(!nav.classList.contains('open'));
  $$('#menu a').forEach(a => (a.onclick = () => setMenu(false)));
  addEventListener('keydown', e => e.key === 'Escape' && setMenu(false));
  const stage = $('.stage');
  const onScroll = () => { nav.classList.toggle('solid', scrollY > 30); nav.classList.toggle('light', stage.getBoundingClientRect().bottom < 60); };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- Doctors in the first screen ---------- */
  const tabs = $('.doctor-tabs'), img = $('.doctor-photo img');
  const show = i => {
    const d = C.doctors[i];
    img.src = d.photo; img.style.objectPosition = d.position || 'center';
    img.alt = d.stockPhoto ? 'A physiotherapist treating a patient (illustrative photo)' : d.name;
    $('.doctor-photo figcaption').hidden = !d.stockPhoto;
    $('.doctor h2').textContent = d.name; $('.doctor .role').textContent = d.role;
    const dl = $('.doctor dl'); dl.replaceChildren();
    d.facts.forEach(([k, v]) => { const r = el('div'); r.append(el('dt', k), el('dd', v)); dl.append(r); });
    $$('button', tabs).forEach((b, j) => b.setAttribute('aria-pressed', j === i));
  };
  C.doctors.forEach((d, i) => { const b = el('button', d.short); b.type = 'button'; b.onclick = () => show(i); tabs.append(b); });
  tabs.hidden = C.doctors.length < 2; show(0);

  /* ---------- Body map ---------- */
  const AREAS = [
    ['neck', 'Neck', 'Neck pain', ['Stiff or painful neck', 'Cervical spondylitis', 'Pain after long hours at a desk or machine'], 'Gentle mobilisation and posture work, then exercises to keep it from coming back.'],
    ['shoulder', 'Shoulder', 'Shoulder pain', ['Frozen shoulder', 'Shoulder injuries', 'Pain when lifting or reaching'], 'We ease the pain first, then work step by step to win back your full reach.', ['Proper treatment given for my shoulder pain and results in a great pain relief']],
    ['wrist', 'Elbow and wrist', 'Elbow or wrist pain', ['Tendonitis', 'Sprains and strains', 'Weak or painful grip'], 'Hands-on care to settle the tendon or joint, followed by grip and forearm strengthening.'],
    ['back', 'Lower back', 'Back pain', ['Low back pain', 'Prolapsed or bulging disc (PIVD)', 'Lumbar spondylitis'], 'Spine mobilisation and guided exercise, planned around your assessment.', ['Good service for all body pain , especially for spinal cord issues.']],
    ['hip', 'Hip and pelvis', 'Hip or pelvic pain', ['Hip pain and stiffness', 'Pelvic rehabilitation', 'Muscle strain'], 'Private, careful treatment to rebuild control and strength around the pelvis.'],
    ['knee', 'Knee', 'Knee pain', ['Knee pain', 'Ligament injuries', 'Rehabilitation after knee surgery'], 'We bring the pain down, then strengthen the muscles that protect the joint.', ['I came for knee pain,, doctor\u2019s hand done a magic and it is relieved']],
    ['ankle', 'Ankle and foot', 'Ankle or foot pain', ['Ankle sprains', 'Muscle strains', 'Recovery after a fracture'], 'Restore movement and balance so the ankle holds up when you walk, run or play.'],
    ['head', 'Face and nerves', 'Stroke or Bell\u2019s palsy', ['Bell\u2019s palsy', 'Weakness after a stroke', 'Balance and walking problems'], 'Patient, repeated practice to bring back movement and everyday skills.'],
  ];
  const areas = $('#areas'), spots = $('#spots'), panel = $('#panel'), sel = $('#area');
  AREAS.forEach(a => sel.append(el('option', a[2])));
  ['Sports injury', 'After a fracture or surgery', 'Home visit', 'Something else'].forEach(x => sel.append(el('option', x)));
  const pick = id => {
    const a = AREAS.find(x => x[0] === id); F.area = id; F.drag = 0;
    $$('button', areas).concat($$('button', spots)).forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id));
    const ul = el('ul'); a[3].forEach(x => ul.append(el('li', x)));
    const go = el('a', 'Book for ' + a[2].replace(/^(?!Bell|Stroke)./, c => c.toLowerCase()).replace(/^Stroke/, 'stroke'), 'btn btn-mint'); go.href = '#visit'; go.onclick = () => (sel.value = a[2]);
    const kids = [el('h3', a[1]), ul, el('p', a[4])];
    if (a[5]) { const q = el('blockquote'); q.append(el('p', a[5][0]), el('cite', 'From a Google review')); kids.push(q); }
    kids.push(go); panel.replaceChildren(...kids); F.kick && F.kick();
  };
  AREAS.forEach(a => {
    const b = el('button', a[1]); b.type = 'button'; b.dataset.id = a[0]; b.onclick = () => pick(a[0]); areas.append(b);
    const s = el('button'); s.type = 'button'; s.dataset.id = a[0]; s.setAttribute('aria-label', a[1]); s.tabIndex = -1; s.onclick = () => pick(a[0]); spots.append(s);
  });
  pick('knee');
  const sb = $$('button', spots);
  F.onframe = (pos, k, cr, slot) => {
    spots.style.opacity = k > .85 ? 1 : 0; spots.style.pointerEvents = k > .85 ? '' : 'none';
    if (k > .5) sb.forEach(b => { const p = pos(F.AREAS[b.dataset.id].j); b.style.transform = `translate(${p[0] + cr.left - slot.left}px,${p[1] + cr.top - slot.top}px)`; });
  };
  const slot = $('#slot-map'); let px = null;
  slot.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; px = e.clientX; slot.setPointerCapture(e.pointerId); });
  slot.addEventListener('pointermove', e => { if (px === null) return; F.drag += (e.clientX - px) * .011; px = e.clientX; F.kick && F.kick(); });
  ['pointerup', 'pointercancel'].forEach(n => slot.addEventListener(n, () => (px = null)));

  /* ---------- Motion button ---------- */
  const mo = $('#motion');
  if (F.toggle) { mo.hidden = false; const lab = () => (mo.textContent = F.playing ? 'Pause motion' : 'Play motion'); lab(); mo.onclick = () => { F.toggle(); lab(); }; }

  /* ---------- Five stages ---------- */
  const st = $$('#stages li');
  const openStage = li => st.forEach(x => { x.classList.toggle('on', x === li); $('button', x).setAttribute('aria-expanded', x === li); });
  st.forEach(li => { $('button', li).onclick = () => openStage(li); if (matchMedia('(hover:hover)').matches) li.onmouseenter = () => openStage(li); });

  /* ---------- Treatments ---------- */
  const ti = $('#treat-img'), ds = $$('#treat-list details');
  ds.forEach(d => ($('summary', d).onclick = e => {
    e.preventDefault(); const open = !d.open; ds.forEach(x => (x.open = false)); d.open = open;
    if (open) { const n = new Image(); n.onload = () => { ti.src = n.src; }; n.src = `assets/img/${d.dataset.img}.webp`; }
  }));

  /* ---------- Open now (India time) ---------- */
  const mins = s => s.split(':').reduce((h, m) => h * 60 + +m, 0);
  const ist = new Date(Date.now() + 330 * 6e4), now = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  const isOpen = now >= mins(C.hours.open) && now < mins(C.hours.close);
  const o = $('#open'); o.textContent = isOpen ? 'Open now, until 9.30 pm' : 'Closed now. Opens at 9 am'; o.classList.toggle('yes', isOpen);
  $('#date').min = ist.toISOString().slice(0, 10);

  /* ---------- Booking ---------- */
  $('#book').onsubmit = e => {
    e.preventDefault(); const f = new FormData(e.target), name = f.get('name').trim(), err = $('#err');
    if (!name) { err.textContent = 'Enter your name so the clinic knows who is writing.'; $('[name=name]').setAttribute('aria-invalid', 'true'); $('[name=name]').focus(); return; }
    err.textContent = ''; $('[name=name]').removeAttribute('aria-invalid');
    const d = f.get('date') ? new Date(f.get('date') + 'T00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }) : 'Any day';
    const msg = [`Hello Kumaran Physiotherapy, I would like to book a visit.`, `Name: ${name}`, `For: ${f.get('area')}`, `When: ${d}, ${f.get('time').toLowerCase()}`, f.get('note').trim() && `Note: ${f.get('note').trim()}`].filter(Boolean).join('\n');
    open(`https://wa.me/${C.whatsapp}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
  };
})();
