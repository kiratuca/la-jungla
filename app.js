const db = window.supabase.createClient(window.JUNGLA.url, window.JUNGLA.key);
const app = document.getElementById('app');
const $ = (s) => app.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = () => new Date().toLocaleDateString('sv');
const nice = (d) => (d ? new Date(d + 'T12:00').toLocaleDateString('ca', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const must = ({ data, error }) => { if (error) throw error; return data; };
const backTo = (href, text) => `<a href="${href}" class="back"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 5.5-6.5 6.5 6.5 6.5"/></svg>${text}</a>`;
const back = backTo('#', 'La jungla');
let rooms = [];
let filter = 'totes', query = '';
const fold = (v) => String(v).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const days = (d) => Math.round((new Date(today() + 'T12:00') - new Date(d + 'T12:00')) / 864e5);
// En aigua no es rega: es canvia l'aigua.
const WATER = "Canviar l'aigua cada setmana; arrels sempre cobertes";
const careOf = (p) => ({ ...window.careFor(p.species), ...p.care, ...(p.in_water ? { reg: WATER } : {}) });
const watered = (p) => {
  if (p.in_water) {
    if (!p.watered_on) return 'En aigua';
    const n = days(p.watered_on);
    return n <= 0 ? 'Aigua canviada avui' : n === 1 ? 'Aigua canviada ahir' : `Aigua de fa ${n} dies`;
  }
  if (!p.watered_on) return 'Sense reg apuntat';
  const n = days(p.watered_on);
  return n <= 0 ? 'Regada avui' : n === 1 ? 'Regada ahir' : `Fa ${n} dies que no la regues`;
};

// Interval de reg segons l'època; la calor escurça el de les d'exterior.
const summer = (date = today()) => { const m = Number(date.slice(5, 7)); return m >= 4 && m <= 9; };
const every = (p, date) => {
  if (p.in_water) return 7;
  const d = window.daysFor(p.species);
  const n = summer(date) ? p.water_summer ?? d?.[0] : p.water_winter ?? d?.[1];
  if (!n) return null;
  return !date && p.place === 'exterior' && forecast?.max >= 30 ? Math.max(1, Math.round(n * 0.7)) : n;
};
const due = (p) => !!(p.watered_on && every(p) && days(p.watered_on) >= every(p));
const rained = (p) => p.place === 'exterior' && !p.in_water && forecast?.rain >= 8;
// Línia de la targeta: lloc i estat del reg.
function meta(p) {
  const where = p.room || (p.place === 'interior' ? 'Interior' : 'Exterior');
  if (!p.watered_on) return where;
  const n = days(p.watered_on), t = every(p);
  const state = due(p) ? 'li toca avui' : n === 0 ? (p.in_water ? 'aigua d\'avui' : 'regada avui') : n === 1 ? (p.in_water ? 'aigua d\'ahir' : 'regada ahir')
    : t && t - n <= 2 ? 'li toca aviat' : `fa ${n} dies`;
  return `${where} · ${state}`;
}

// Previsió de Sabadell (Open-Meteo, gratuït i sense clau).
let forecast = null;
async function getForecast() {
  if (forecast && Date.now() - forecast.at < 36e5) return;
  try {
    const res = await fetch('https://api.open-meteo.com/v1/forecast?latitude=41.55&longitude=2.11&daily=temperature_2m_min,temperature_2m_max,precipitation_sum&timezone=Europe%2FMadrid&past_days=2&forecast_days=3', { signal: AbortSignal.timeout(3000) });
    if (!res.ok) throw new Error(res.status);
    const { daily } = await res.json();
    forecast = {
      at: Date.now(),
      min: Math.round(Math.min(...daily.temperature_2m_min.slice(2))),
      max: Math.round(Math.max(...daily.temperature_2m_max.slice(2))),
      rain: daily.precipitation_sum.slice(0, 3).reduce((a, b) => a + (b || 0), 0), // abans-d'ahir, ahir i avui
    };
  } catch { forecast = null; }
}
function weather() {
  const box = $('#weather');
  if (!box) return;
  if (!forecast) { box.textContent = 'Ara no puc consultar el temps.'; return; }
  const { min, max } = forecast;
  const warn = [min <= 3 && `Fred a la vista (${min}°): protegeix les d'exterior.`, max >= 32 && `Calor forta (${max}°): vigila el reg i el sol de les d'exterior.`].filter(Boolean);
  // A l'inici només surt si hi ha alerta; a Reg, sempre.
  box.hidden = !warn.length && !box.dataset.always;
  box.className = warn.length ? 'box alert' : 'box';
  box.textContent = warn.join(' ') || `Sabadell, pròxims 3 dies: ${min}° a ${max}°. Cap alerta per a les d'exterior.`;
}

// Icones de línia del sistema de disseny.
const icon = (d) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  plus: icon('<path d="M12 5v14M5 12h14"/>'),
  search: icon('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/>'),
  close: icon('<path d="M6 6l12 12M18 6L6 18"/>'),
  drop: icon('<path d="M12 3.5c3.2 4.1 6 7.6 6 11a6 6 0 1 1-12 0c0-3.4 2.8-6.9 6-11Z"/>'),
  next: icon('<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>'),
  bag: icon('<rect x="3.5" y="8" width="17" height="12" rx="2.5"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><path d="M3.5 13.5h17"/>'),
  check: icon('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  leaf: icon('<path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14"/><path d="M5 19c3-5 6-7 9-9"/>'),
  camera: icon('<path d="M4 8h3l1.5-2.5h7L17 8h3v11H4Z"/><circle cx="12" cy="13" r="3.5"/>'),
  download: icon('<path d="M12 4v11m-5-4.5 5 5 5-5M5 20h14"/>'),
  exit: icon('<path d="M14 4H5v16h9M10 12h11m-4-4 4 4-4 4"/>'),
  trash: icon('<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/>'),
  dots: icon('<circle cx="5" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="19" cy="12" r="1" fill="currentColor"/>'),
};
const MARK = '<img class="mark" src="icon-180-v3.png" alt="">';

// Navegació: a baix al mòbil, a dalt a l'ordinador.
const nav = document.body.appendChild(document.createElement('nav'));
function navigation(key) {
  const tab = (href, ico, text, cur) => `<a href="${href}" ${cur ? 'aria-current="page"' : ''}>${ico}<span>${text}</span></a>`;
  nav.innerHTML = tab('#', MARK, 'Jungla', !key || key.startsWith('p/')) + tab('#reg', I.drop, 'Reg', key === 'reg')
    + `<a href="#nova" class="add" aria-label="Afegir planta">${I.plus}</a>`
    + tab('#vacances', I.bag, 'Vacances', key === 'vacances') + tab('#mes', I.dots, 'Més', ['mes', 'cementiri', 'importar'].includes(key));
}

// Recorda on eres a cada pantalla: en tornar a la llista no puja a dalt.
history.scrollRestoration = 'manual';
const positions = {};
let shown = null;
window.addEventListener('scroll', () => { if (shown !== null) positions[shown] = window.scrollY; }, { passive: true });
window.addEventListener('hashchange', () => (shown = null));
const draw = (html) => {
  const key = location.hash.slice(1);
  const keep = key === '' || key === 'cementiri' || key === shown;
  const y = keep ? positions[key] || 0 : 0;
  app.innerHTML = html;
  navigation(key);
  nav.hidden = !!$('#pass');
  window.scrollTo(0, y);
  shown = key;
};
const fail = (e) => alert('Alguna cosa ha fallat: ' + (e.message || e));
// Evita dobles clics i mostra els errors.
const on = (sel, ev, fn) => app.querySelectorAll(sel).forEach((el) => el.addEventListener(ev, async (e) => {
  e.preventDefault();
  if (el.disabled) return;
  el.disabled = true;
  try { await fn(el, e); } catch (err) { fail(err); }
  el.disabled = false;
}));

async function load() {
  const [plants, photos, entries] = await Promise.all([
    db.from('plants').select('*').order('created_at'),
    db.from('photos').select('*').order('taken_on').order('created_at'),
    db.from('entries').select('*').order('happened_on', { ascending: false }).order('created_at', { ascending: false }),
  ]).then((r) => r.map(must));
  const urls = {};
  if (photos.length) must(await db.storage.from('photos').createSignedUrls(photos.flatMap((p) => [p.path, miniPath(p.path)]), 3600)).forEach((u) => (urls[u.path] = u.signedUrl));
  plants.sort((a, b) => a.name.localeCompare(b.name, 'ca', { sensitivity: 'base' }));
  return plants.map((p) => ({
    ...p,
    // Les reals i la d'estudi van separades: l'evolució només fa servir les reals.
    photos: photos.filter((f) => f.plant_id === p.id && !f.studio).map((f) => ({ ...f, url: urls[f.path] || '', thumb: urls[miniPath(f.path)] || '' })),
    studio: photos.filter((f) => f.plant_id === p.id && f.studio).map((f) => ({ ...f, url: urls[f.path] || '', thumb: urls[miniPath(f.path)] || '' })).at(-1),
    entries: entries.filter((n) => n.plant_id === p.id),
  }));
}
const coverOf = (p) => p.photos.find((f) => f.id === p.cover) || p.studio || p.photos.at(-1);
const last = (p) => coverOf(p)?.url || 'icon.png';
// Miniatura per a les llistes (la foto sencera només al detall).
const mini = (p) => coverOf(p)?.thumb || last(p);
const miniPath = (path) => path.replace(/([^/]+)$/, 'mini-$1');

// Redueix la foto (1400 px, o 500 per a la miniatura) perquè ocupi poc.
async function shrink(file, max = 1400) {
  const img = new Image();
  img.src = URL.createObjectURL(file);
  await img.decode();
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(img.src);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('No he pogut llegir la foto'))), 'image/jpeg', 0.82));
}
async function savePhoto(plantId, blob, date, studio = false) {
  const { data: { user } } = await db.auth.getUser();
  const path = `${user.id}/${crypto.randomUUID()}.jpg`;
  must(await db.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg' }));
  must(await db.from('photos').insert({ plant_id: plantId, path, taken_on: date || today(), studio }));
  await saveMini(path, blob);
}
// Si la miniatura falla no passa res: es fa servir la foto sencera.
async function saveMini(path, blob) {
  try { await db.storage.from('photos').upload(miniPath(path), await shrink(blob, 500), { contentType: 'image/jpeg' }); } catch {}
}
const removeFiles = (paths) => db.storage.from('photos').remove(paths.flatMap((x) => [x, miniPath(x)]));
// Fotos antigues: crea les miniatures que falten, d'una en una i sense aturar res.
let backfilled = false;
async function backfill(plants) {
  if (backfilled || !plants.length) return;
  backfilled = true;
  for (const f of plants.map(coverOf)) {
    if (!f?.url || f.thumb) continue;
    try { const res = await fetch(f.url); if (res.ok) await saveMini(f.path, await res.blob()); } catch {}
  }
}

async function saveStudio(p, file) {
  await savePhoto(p.id, await shrink(file), today(), true);
  if (p.studio) {
    must(await db.from('photos').delete().eq('id', p.studio.id));
    await removeFiles([p.studio.path]);
  }
  must(await db.from('plants').update({ cover: null }).eq('id', p.id));
}

function importar(plants) {
  draw(`<div class="narrow">${backTo('#mes', 'Més')}<div><h1>Fotos d'estudi</h1><div class="muted">Tria-les totes de cop. Les reals es queden dins de cada planta.</div></div>
  <label class="btn filebtn">Triar les fotos<input type="file" id="files" accept="image/*" multiple></label>
  <div id="list" class="stack"></div><button id="go" class="dark" hidden>Desar</button></div>`);
  let files = [];
  // Del nom del fitxer ("08-monstera-1-estudi.jpg") a la planta: nom i número de repetida.
  const slug = (v) => fold(v).replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
  const guess = (name) => {
    const m = name.replace(/\.[^.]+$/, '').replace(/^\d+[-_ ]*/, '').replace(/[-_ ]*estudi$/i, '').match(/^(.*?)(?:[-_ ]*(\d+))?$/);
    return plants.filter((p) => slug(p.name) === slug(m[1]))[(Number(m[2]) || 1) - 1];
  };
  $('#files').onchange = () => {
    files = [...$('#files').files].sort((a, b) => a.name.localeCompare(b.name, 'ca', { numeric: true }));
    $('#list').innerHTML = files.map((f, i) => {
      const hit = guess(f.name);
      return `<div class="box match"><img src="${URL.createObjectURL(f)}" alt="Foto d'estudi"><img id="real${i}" src="${esc(hit?.photos.at(-1)?.url || 'icon.png')}" alt="Foto real">
      <div><div class="muted">${esc(f.name)}</div><select data-i="${i}" aria-label="Planta per a ${esc(f.name)}"><option value="">No la importis</option>${plants.map((p) => {
        const same = plants.filter((x) => x.name === p.name);
        return `<option value="${p.id}" ${hit === p ? 'selected' : ''}>${esc(p.name)}${same.length > 1 ? ' ' + (same.indexOf(p) + 1) : ''}</option>`;
      }).join('')}</select></div></div>`;
    }).join('');
    $('#go').hidden = !files.length;
    app.querySelectorAll('[data-i]').forEach((s) => (s.onchange = () => ($('#real' + s.dataset.i).src = plants.find((p) => p.id === s.value)?.photos.at(-1)?.url || 'icon.png')));
  };
  on('#go', 'click', async (b) => {
    const chosen = [...app.querySelectorAll('[data-i]')].filter((s) => s.value).map((s) => [files[s.dataset.i], plants.find((p) => p.id === s.value)]);
    if (new Set(chosen.map(([, p]) => p.id)).size < chosen.length) return alert('Hi ha dues fotos assignades a la mateixa planta.');
    let done = 0;
    for (const [file, p] of chosen) {
      b.textContent = `Desant ${++done} de ${chosen.length}…`;
      await saveStudio(p, file);
    }
    location.hash = '';
  });
}

function login() {
  draw(`<div class="narrow login"><div class="empty">${MARK}<h1>La jungla de la Laura</h1></div>
  <form id="f" class="stack">
  <label>Correu<input id="mail" type="email" autocomplete="username" required></label>
  <label>Contrasenya<input id="pass" type="password" autocomplete="current-password" required></label>
  <button class="dark" type="submit">Entrar</button></form></div>`);
  $('#f').onsubmit = async (e) => {
    e.preventDefault();
    const { error } = await db.auth.signInWithPassword({ email: $('#mail').value, password: $('#pass').value });
    if (error) return alert("No s'ha pogut entrar: revisa el correu i la contrasenya.");
    route();
  };
}

function cementiri(dead) {
  draw(`${backTo('#mes', 'Més')}<div><h1>Cementiri</h1><div class="muted">Plantes que ja no tens. Es guarda tot.</div></div>
  ${dead.length ? `<div class="grid cards">${dead.map((p) => `<a class="card gone" href="#p/${p.id}"><img class="ph" src="${esc(mini(p))}" alt="${esc(p.name)}" loading="lazy">
  <h3>${esc(p.name)}</h3><div class="muted">Fins al ${nice(p.archived_on)}</div></a>`).join('')}</div>` : `<div class="empty">${MARK}<p class="muted">Encara no n'hi ha cap.</p></div>`}`);
}

let dead = [];
function home(plants, archived = dead) {
  dead = archived;
  const list = plants.filter((p) => filter === 'totes' || (filter === 'aptes' ? window.catFor(p.species) === 'no' : p.place === filter));
  const chips = [['totes', 'Totes'], ['interior', 'Interior'], ['exterior', 'Exterior'], ['aptes', 'Aptes per a gats']];
  const thirsty = plants.filter((p) => due(p) && !rained(p));
  const names = [...new Set(thirsty.map((p) => p.name))];
  const band = thirsty.length
    ? ['Avui toca regar', `${thirsty.length} ${thirsty.length === 1 ? 'planta' : 'plantes'} · ${names.slice(0, 3).join(', ')}${names.length > 3 ? '…' : ''}`]
    : plants.some((p) => p.watered_on) ? ['Avui no cal regar', 'Les plantes apuntades van al dia'] : ['Apunta el primer reg', 'A partir d\'aquí t\'avisaré quan toqui'];
  const badge = (p) => ({ si: '<span class="badge toxic">Tòxica</span>', no: '' }[window.catFor(p.species)] ?? '<span class="badge">Sense confirmar</span>');
  draw(`<header class="top-bar"><div class="brand">${MARK}<div><h1>La jungla</h1><div class="muted">${plants.length} plantes · Laura</div></div>
  <a class="btn dark plus" href="#nova" aria-label="Afegir planta">${I.plus}</a></div>
  <label class="search">${I.search}<input type="search" id="search" placeholder="Cerca una planta…" aria-label="Cerca una planta" value="${esc(query)}"></label></header>
  <div class="chips">${chips.map(([f, t]) => `<button data-f="${f}" class="${f === filter ? 'dark' : ''}">${t}</button>`).join('')}</div>
  <div id="weather" hidden></div>
  <a class="band" href="#reg">${I.drop}<div><h2>${band[0]}</h2><div>${esc(band[1])}</div></div>${I.next}</a>
  <div class="grid cards">${list.map((p) => `<a class="card" data-id="${p.id}" data-q="${esc(fold(p.name + ' ' + p.species))}" href="#p/${p.id}">
  <img class="ph" src="${esc(mini(p))}" alt="${esc(p.name)}" loading="lazy">${badge(p)}
  <h3>${esc(p.name)}</h3><div class="sci">${esc(p.species)}</div><div class="muted">${esc(meta(p))}</div></a>`).join('') || `<div class="empty wide">${MARK}<p class="muted">Encara no hi ha cap planta aquí.</p></div>`}</div>`);
  const cards = [...app.querySelectorAll('.card')];
  const search = () => cards.forEach((c) => { c.hidden = !c.dataset.q.includes(fold(query.trim())); });
  $('#search').oninput = (e) => { query = e.target.value; search(); };
  search();
  weather();
  backfill(plants);
  on('[data-f]', 'click', (b) => { filter = b.dataset.f; home(plants); });
}

// Reg: què toca, què ve després i marcar-ne unes quantes de cop.
function reg(plants) {
  const left = (p) => every(p) - days(p.watered_on);
  const known = plants.filter((p) => p.watered_on && every(p));
  const thirsty = known.filter(due);
  const later = known.filter((p) => !due(p)).sort((a, b) => left(a) - left(b));
  const rest = plants.filter((p) => !known.includes(p));
  const picked = new Set(thirsty.filter((p) => !rained(p)).map((p) => p.id));
  const ago = (p) => { const n = days(p.watered_on); return n <= 0 ? 'avui' : n === 1 ? 'ahir' : `fa ${n} dies`; };
  const info = (p) => {
    if (!p.watered_on) return p.in_water ? 'En aigua' : 'Sense reg apuntat';
    const done = `${p.in_water ? 'aigua' : 'regada'} ${ago(p)}`;
    if (!every(p)) return done;
    if (due(p)) return rained(p) ? 'Ha plogut: mira la terra' : done;
    return `${left(p) === 1 ? 'toca demà' : `toca d'aquí a ${left(p)} dies`} · ${done}`;
  };
  const row = (p) => `<button class="pick" data-id="${p.id}" aria-pressed="${picked.has(p.id)}"><img class="thumb" src="${esc(mini(p))}" alt="" loading="lazy">
  <span><strong>${esc(p.name)}</strong><span class="muted">${esc([p.room, info(p)].filter(Boolean).join(' · '))}</span></span><i>${I.check}</i></button>`;
  const group = (title, list) => (list.length ? `<div class="group"><h2 class="label">${title}</h2>${list.map(row).join('')}</div>` : '');
  draw(`<div class="narrow"><div><h1>Reg</h1><div class="muted">${thirsty.length ? `Avui en toquen ${thirsty.length}` : 'Avui no en toca cap'}</div></div>
  <div id="weather" data-always="1">Mirant el temps…</div>
  ${plants.length ? '' : `<div class="empty">${MARK}<p class="muted">Encara no hi ha cap planta.</p></div>`}
  ${group('Avui toca', thirsty)}${group('Properes', later)}${group('Sense apuntar', rest)}
  ${plants.length ? '<button id="all" class="plain">Seleccionar-les totes</button><button id="apply" class="dark apply"></button>' : ''}</div>`);
  weather();
  const paint = () => {
    app.querySelectorAll('.pick').forEach((b) => b.setAttribute('aria-pressed', picked.has(b.dataset.id)));
    if (!$('#apply')) return;
    $('#apply').textContent = picked.size ? `Regades avui (${picked.size})` : 'Toca les que hagis regat';
    $('#apply').disabled = !picked.size;
    $('#all').textContent = picked.size === plants.length ? 'No en seleccionis cap' : 'Seleccionar-les totes';
  };
  paint();
  app.querySelectorAll('.pick').forEach((b) => (b.onclick = () => { if (!picked.delete(b.dataset.id)) picked.add(b.dataset.id); paint(); }));
  if ($('#all')) $('#all').onclick = () => {
    if (picked.size === plants.length) picked.clear(); else plants.forEach((p) => picked.add(p.id));
    paint();
  };
  on('#apply', 'click', async () => {
    for (const id of picked) must(await db.from('plants').update({ watered_on: today() }).eq('id', id));
    await route();
  });
}

async function backup(all) {
  const copy = await Promise.all(all.map(async (p) => ({ ...p, photos: await Promise.all([...p.photos, ...(p.studio ? [p.studio] : [])].map(async (f) => {
    const res = await fetch(f.url);
    if (!res.ok) throw new Error("No he pogut baixar una foto; la còpia no s'ha fet");
    const blob = await res.blob();
    const image = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
    return { taken_on: f.taken_on, studio: f.studio, image };
  })) })));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(copy)], { type: 'application/json' }));
  a.download = `jungla-${today()}.json`;
  a.click();
}

function mes(all) {
  const dead = all.filter((p) => p.archived_on).length;
  const item = (ico, title, sub, attr) => `<${attr.startsWith('href') ? 'a' : 'button'} class="item" ${attr}>${ico}<span><strong>${title}</strong><span class="muted">${sub}</span></span>${I.next}</${attr.startsWith('href') ? 'a' : 'button'}>`;
  draw(`<div class="narrow"><h1>Més</h1><div class="list">
  ${item(I.leaf, 'Cementiri', !dead ? 'Cap planta' : dead === 1 ? '1 planta' : `${dead} plantes`, 'href="#cementiri"')}
  ${item(I.camera, "Importar fotos d'estudi", 'Moltes de cop', 'href="#importar"')}
  ${item(I.download, 'Còpia de seguretat', 'Baixa les dades i les fotos', 'id="backup"')}
  ${item(I.exit, 'Sortir', 'Tanca la sessió en aquest aparell', 'id="out"')}</div></div>`);
  on('#backup', 'click', () => backup(all));
  on('#out', 'click', async () => { await db.auth.signOut(); login(); });
}

function nova() {
  let blob = null, species = '', place = 'interior', common = '', typed = false;
  // El nom comú s'omple sol fins que l'escrius tu.
  const suggest = () => { if (!typed) $('#name').value = window.nameFor(species) || common; };
  draw(`<div class="narrow">${back}<h1>Nova planta</h1>
  <label class="addphoto filebtn" id="drop">${I.camera}<span>Triar o fer una foto</span><input id="file" type="file" accept="image/*"></label>
  <img id="prev" class="ph" hidden alt="">
  <div id="opts" class="stack"></div>
  <div class="stack"><label>Espècie (pots corregir-la)<input id="species" placeholder="Nom científic"></label>
  <label>Nom comú<input id="name" placeholder="Potos, monstera…"></label>
  <label>Lloc de casa<input id="room" list="rooms" placeholder="Menjador, balcó…"><datalist id="rooms">${rooms.map((r) => `<option value="${esc(r)}">`).join('')}</datalist></label></div>
  <div class="grid"><button data-place="interior" class="dark">Interior</button><button data-place="exterior">Exterior</button></div>
  <button id="save" class="dark">Desar a la jungla</button></div>`);
  $('#species').oninput = () => { species = $('#species').value.trim(); common = ''; suggest(); };
  $('#name').oninput = () => (typed = $('#name').value.trim() !== '');
  $('#file').onchange = async () => {
    try {
      const file = $('#file').files[0];
      if (!file) return;
      blob = await shrink(file);
      $('#prev').src = URL.createObjectURL(blob);
      $('#prev').hidden = false;
      $('#drop span').textContent = 'Canviar la foto';
      $('#drop').classList.add('small');
      $('#opts').innerHTML = '<div class="muted">Mirant quina planta és…</div>';
      const body = new FormData();
      body.append('photo', blob, 'planta.jpg');
      const { data, error } = await db.functions.invoke('identify', { body });
      if (error || !data.results?.length) { $('#opts').innerHTML = '<div class="muted">No l\'he pogut identificar. Pots escriure l\'espècie o deixar-ho en blanc.</div>'; return; }
      $('#opts').innerHTML = '<h2 class="label">Quina és?</h2>' + data.results.map((r, i) => `<button data-i="${i}" class="pick" aria-pressed="false"><span><span class="sci big">${esc(r.species)}</span><span class="muted">${esc(r.score)} % de coincidència</span></span><i>${I.check}</i></button>`).join('');
      on('[data-i]', 'click', (b) => {
        ({ species, common = '' } = data.results[b.dataset.i]);
        $('#species').value = species;
        suggest();
        app.querySelectorAll('[data-i]').forEach((x) => x.setAttribute('aria-pressed', x === b));
      });
    } catch (e) { fail(e); }
  };
  on('[data-place]', 'click', (b) => { place = b.dataset.place; app.querySelectorAll('[data-place]').forEach((x) => x.classList.toggle('dark', x === b)); });
  on('#save', 'click', async () => {
    const name = $('#name').value.trim() || window.nameFor(species) || species || 'Planta';
    const plant = must(await db.from('plants').insert({ name, species, place, room: $('#room').value.trim(), care: window.careFor(species) }).select().single());
    if (blob) {
      try { await savePhoto(plant.id, blob); }
      catch (e) { alert("La planta s'ha desat, però la foto no. Torna-la a afegir des de la fitxa."); }
    }
    location.hash = 'p/' + plant.id;
  });
}

// Franja de reg del detall: què passa ara i quan toca la propera.
function waterBand(p) {
  const t = every(p);
  const day = (d) => new Date(d + 'T12:00').toLocaleDateString('ca', { day: 'numeric', month: 'long' });
  const of = (d) => { const x = day(d); return /^(1|11) /.test(x) ? `a l'${x}` : `al ${x}`; };
  let title = watered(p), sub = 'Apunta el primer reg per saber quan toca';
  if (p.watered_on && t) {
    const next = new Date(p.watered_on + 'T12:00');
    next.setDate(next.getDate() + t);
    const iso = next.toLocaleDateString('sv');
    sub = rained(p) && due(p) ? 'Ha plogut: mira la terra abans' : due(p) ? `Li tocava cap ${of(iso)}` : `La propera, cap ${of(iso)}`;
    if (due(p)) title = p.in_water ? "Toca canviar l'aigua" : 'Toca regar';
  }
  return `<section class="band">${I.drop}<div><h2>${title}</h2><div>${sub}</div></div>${p.archived_on ? '' : `<button id="water">${p.in_water ? 'Canviada' : 'Regar'}</button>`}</section>`;
}

function fitxa(p) {
  const [first, now] = [p.photos[0], p.photos.at(-1)];
  const care = { ...window.careFor(p.species), ...p.care }; // en terra
  const cover = last(p);
  const shots = [...[...p.photos].reverse(), ...(p.studio ? [p.studio] : [])];
  const tox = window.catFor(p.species);
  const where = p.place === 'interior' ? 'Interior' : 'Exterior';
  const days0 = window.daysFor(p.species) || [];
  draw(`<div class="row between">${back}<button id="openedit" class="plain">Editar</button></div>
  ${p.archived_on ? `<div class="box row between">Al cementiri des del ${nice(p.archived_on)}<button id="revive">Recuperar</button></div>` : ''}
  <div class="hero"><img class="ph" src="${esc(cover)}" alt="${esc(p.name)}">${tox === 'si' ? '<span class="badge toxic">Tòxica</span>' : tox ? '' : '<span class="badge">Sense confirmar</span>'}</div>
  <div class="title"><div><h1>${esc(p.name)}</h1><div class="sci big">${esc(p.species)}</div></div>
  <div class="where">${p.room ? `<strong>${esc(p.room)}</strong>` : ''}<span>${where}</span></div></div>
  ${waterBand(p)}
  <dl class="facts">${[['Llum', careOf(p).llum], ['Reg', careOf(p).reg], ['Compte', careOf(p).compte], ['Lloc', p.room ? `${p.room} · ${where}` : where]].map(([t, v]) => `<div><dt>${t}</dt><dd>${esc(v || 'Sense dades')}</dd></div>`).join('')}</dl>
  <div class="row"><button data-water="" class="${p.in_water ? '' : 'dark'}">En terra</button><button data-water="1" class="${p.in_water ? 'dark' : ''}">En aigua</button></div>

  <div class="row between head"><h2>Historial</h2><label class="plain filebtn">Afegir foto<input type="file" id="file" accept="image/*"></label></div>
  <div class="strip">${shots.map((f) => `<figure><button class="shot" data-open="${f.id}" aria-label="Opcions de la foto del ${nice(f.taken_on)}"><img src="${esc(f.url)}" alt=""><span>${I.dots}</span></button>
  <figcaption class="muted">${f.studio ? 'Estudi' : nice(f.taken_on) + ' · real'}${f.url === cover ? ' · portada' : ''}</figcaption></figure>`).join('')}
  <figure><label class="addshot filebtn">${I.plus}<span>Foto real</span><input type="file" id="file2" accept="image/*"></label></figure></div>
  ${p.studio ? '' : '<label class="btn filebtn">Pujar foto d\'estudi<input type="file" id="studio" accept="image/*"></label>'}

  ${p.photos.length > 1 ? `<h2>Evolució</h2><div class="compare"><img class="ph" src="${esc(now.url)}" alt="Ara"><div class="top" id="top" style="clip-path:inset(0 50% 0 0)"><img class="ph" src="${esc(first.url)}" alt="Abans"></div></div>
  <input type="range" id="range" value="50" aria-label="Comparar abans i ara" style="border:0;padding:0;accent-color:var(--green)">
  <div class="row between muted"><span>${nice(first.taken_on)}</span><span>${nice(now.taken_on)}</span></div>` : ''}

  <h2 class="head">Apunts</h2>
  ${p.entries.map((n) => `<div class="note"><div class="row between"><span class="muted">${nice(n.happened_on)} · ${esc(n.kind)}</span><button data-n="${n.id}" aria-label="Esborrar apunt" class="plain">${I.close}</button></div>${esc(n.body)}</div>`).join('')}
  <details><summary class="btn">Nou apunt</summary><div class="stack">
  <select id="kind" aria-label="Tipus d'apunt"><option>Nota</option><option>Trasplantament</option><option>Adob</option><option>Poda</option></select>
  <input type="date" id="when" value="${today()}" aria-label="Data de l'apunt"><textarea id="body" rows="2" placeholder="Què ha passat?" aria-label="Text de l'apunt"></textarea><button id="note" class="dark">Desar l'apunt</button></div></details>

  <button id="doubt">Tinc un dubte</button>
  ${p.archived_on ? '' : '<button id="archive" class="plain">Ja no la tinc</button>'}

  <dialog id="viewer"><div class="stack"><div class="row between dhead"><h2>Foto</h2><button data-close class="plain" aria-label="Tancar">${I.close}</button></div>
  <img id="big" class="ph" alt="Foto ampliada">
  <label id="datebox">Data de la foto<input type="date" id="pdate"></label>
  <button id="mkcover" class="dark">Fer portada</button>
  <label id="restudio" class="btn filebtn">Canviar la foto d'estudi<input type="file" id="studio2" accept="image/*"></label>
  <button id="gone" class="plain danger">${I.trash}Eliminar foto</button></div></dialog>

  <dialog id="editor"><div class="stack"><div class="row between dhead"><h2>Editar</h2><button data-close class="plain" aria-label="Tancar">${I.close}</button></div>
  <label>Nom comú<input id="ename" value="${esc(p.name)}"></label><label>Espècie<input id="especies" value="${esc(p.species)}"></label>
  <label>Lloc de casa<input id="room" list="rooms" value="${esc(p.room)}" placeholder="Menjador, balcó…"><datalist id="rooms">${rooms.map((r) => `<option value="${esc(r)}">`).join('')}</datalist></label>
  <label>Interior o exterior<select id="eplace"><option value="interior">Interior</option><option value="exterior" ${p.place === 'exterior' ? 'selected' : ''}>Exterior</option></select></label>
  <label>Llum<input id="llum" value="${esc(care.llum)}"></label><label>Reg (en terra)<input id="reg" value="${esc(care.reg)}"></label><label>Compte<input id="compte" value="${esc(care.compte)}"></label>
  <div class="grid"><label>Estiu: cada (dies)<input id="wsum" type="number" inputmode="numeric" min="1" max="120" value="${p.water_summer ?? days0[0] ?? ''}"></label>
  <label>Hivern: cada (dies)<input id="wwin" type="number" inputmode="numeric" min="1" max="120" value="${p.water_winter ?? days0[1] ?? ''}"></label></div>
  <button id="edit" class="dark">Desar canvis</button><button id="del" class="plain danger">${I.trash}Esborrar planta</button></div></dialog>`);

  let open = null;
  const viewer = $('#viewer');
  on('#openedit', 'click', () => {
    const d = $('#editor');
    d.querySelectorAll('input, select').forEach((x) => (x.dataset.start ??= x.value));
    d.showModal();
  });
  on('[data-close]', 'click', (b) => b.closest('dialog').close());
  // Tocar fora tanca la finestra. Si a Editar hi ha canvis sense desar, pregunta abans.
  app.querySelectorAll('dialog').forEach((d) => {
    const outside = (e) => { const r = d.getBoundingClientRect(); return e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); };
    let started = false;
    d.addEventListener('pointerdown', (e) => (started = outside(e)));
    d.addEventListener('click', (e) => {
      if (!started || !outside(e)) return;
      const changed = d.id === 'editor' && [...d.querySelectorAll('input, select')].some((x) => x.value !== x.dataset.start);
      if (!changed || confirm('Vols tancar sense desar els canvis?')) { d.close(); if (changed) route(); }
    });
  });
  on('[data-open]', 'click', (b) => {
    open = shots.find((f) => f.id === b.dataset.open);
    $('#big').src = open.url;
    $('#pdate').value = open.taken_on;
    $('#datebox').hidden = !!open.studio;
    $('#restudio').hidden = !open.studio;
    $('#mkcover').hidden = open.url === cover;
    viewer.showModal();
  });
  $('#pdate').onchange = async () => {
    try { if ($('#pdate').value) { must(await db.from('photos').update({ taken_on: $('#pdate').value }).eq('id', open.id)); await route(); } } catch (e) { fail(e); }
  };
  if ($('#range')) $('#range').oninput = (e) => ($('#top').style.clipPath = `inset(0 ${100 - e.target.value}% 0 0)`);
  const update = async (values) => { must(await db.from('plants').update(values).eq('id', p.id)); await route(); };
  const pick = (sel, fn) => {
    const el = $(sel);
    if (el) el.onchange = async () => { try { if (el.files[0]) { await fn(el.files[0]); await route(); } } catch (e) { fail(e); } };
  };
  pick('#file', async (f) => savePhoto(p.id, await shrink(f)));
  pick('#file2', async (f) => savePhoto(p.id, await shrink(f)));
  pick('#studio', (f) => saveStudio(p, f));
  pick('#studio2', (f) => saveStudio(p, f));
  on('#mkcover', 'click', () => update({ cover: open.studio ? null : open.id }));
  on('#gone', 'click', async () => {
    if (!confirm('Vols eliminar aquesta foto? No es pot desfer.')) return;
    must(await db.from('photos').delete().eq('id', open.id));
    await removeFiles([open.path]);
    await route();
  });
  on('#archive', 'click', async () => {
    const why = prompt(`${p.name} anirà al cementiri, amb les fotos i apunts. Què ha passat? (opcional)`, '');
    if (why === null) return;
    must(await db.from('entries').insert({ plant_id: p.id, kind: 'Comiat', body: why.trim(), happened_on: today() }));
    must(await db.from('plants').update({ archived_on: today() }).eq('id', p.id));
    location.hash = '';
  });
  on('#revive', 'click', () => update({ archived_on: null }));
  on('[data-water]', 'click', (b) => update({ in_water: b.dataset.water === '1' }));
  on('#water', 'click', () => update({ watered_on: today() }));
  on('#edit', 'click', () => {
    const species = $('#especies').value.trim();
    // Si canvia l'espècie, es torna a la fitxa d'aquella espècie.
    const newCare = species !== p.species ? window.careFor(species) : { llum: $('#llum').value, reg: $('#reg').value, compte: $('#compte').value };
    const typedName = $('#ename').value.trim();
    const name = (typedName === p.name && species !== p.species && window.nameFor(species)) || typedName || p.name;
    // Només es desa l'interval si l'has canviat; si no, segueix el de l'espècie.
    const interval = (sel, i) => {
      const n = Math.min(120, Math.round(Number($(sel).value)));
      return species !== p.species || !(n >= 1) || n === window.daysFor(species)?.[i] ? null : n;
    };
    return update({ name, species, room: $('#room').value.trim(), place: $('#eplace').value, care: newCare, water_summer: interval('#wsum', 0), water_winter: interval('#wwin', 1) });
  });
  on('#note', 'click', async () => {
    must(await db.from('entries').insert({ plant_id: p.id, kind: $('#kind').value, body: $('#body').value.trim(), happened_on: $('#when').value || today() }));
    await route();
  });
  on('[data-n]', 'click', async (b) => {
    if (!confirm('Vols esborrar aquest apunt?')) return;
    must(await db.from('entries').delete().eq('id', b.dataset.n));
    await route();
  });
  on('#del', 'click', async () => {
    if (!confirm(`Vols esborrar ${p.name} amb les fotos i apunts? No es pot desfer.`)) return;
    const paths = [...p.photos, p.studio].filter(Boolean).map((f) => f.path);
    if (paths.length) must(await removeFiles(paths));
    must(await db.from('plants').delete().eq('id', p.id));
    location.hash = '';
  });
  on('#doubt', 'click', async () => {
    const text = `Tinc una planta (${p.species || 'no sé quina és'}), ${p.place === 'interior' ? "d'interior" : "d'exterior"}. El meu dubte és: `;
    if (navigator.share) await navigator.share({ text }).catch(() => {});
    else { await navigator.clipboard.writeText(text); alert('Pregunta copiada. Enganxa-la al xat que vulguis.'); }
  });
}

function vacances(plants) {
  draw(`<div class="narrow"><div><h1>Vacances</h1><div class="muted">Instruccions per a qui et regui les plantes</div></div>
  <div class="grid"><label>Marxo<input type="date" id="from"></label><label>Torno<input type="date" id="to"></label></div>
  ${plants.length ? `<div class="group">${plants.map((p) => `<div class="vac"><img class="thumb" src="${esc(mini(p))}" alt="" loading="lazy"><div><strong>${esc(p.name)}</strong><span class="muted">${esc(p.room || (p.place === 'interior' ? 'Interior' : 'Exterior'))}</span>
  <textarea data-id="${p.id}" rows="3" aria-label="Instruccions per a ${esc(p.name)}">${esc([careOf(p).reg, !p.in_water && every(p, today()) ? `Cada ${every(p, today())} dies aprox.` : ''].filter(Boolean).join('. '))}</textarea></div></div>`).join('')}</div>
  <button id="send" class="dark apply">Enviar instruccions</button>` : `<div class="empty">${MARK}<p class="muted">Encara no hi ha cap planta.</p></div>`}</div>`);
  on('#send', 'click', async () => {
    const text = [`Plantes de la Laura ${nice($('#from').value)}${$('#to').value ? ' – ' + nice($('#to').value) : ''}`,
      ...plants.map((p) => `• ${p.name} (${p.room || p.place}${window.catFor(p.species) === 'si' ? ', tòxica per a gats' : ''}): ${app.querySelector(`[data-id="${p.id}"]`).value || 'sense instruccions'}`)].join('\n');
    if (navigator.share) await navigator.share({ text }).catch(() => {});
    else window.open('https://wa.me/?text=' + encodeURIComponent(text));
  });
}

async function route() {
  try {
    const { data: { session } } = await db.auth.getSession();
    if (!session) return login();
    const h = location.hash.slice(1);
    if (!app.firstElementChild) app.innerHTML = `<div class="grid cards skeleton" aria-label="Carregant">${'<div><div class="ph"></div><p></p></div>'.repeat(6)}</div>`;
    if (h === 'nova') { if (!rooms.length) rooms = [...new Set(must(await db.from('plants').select('*')).map((p) => p.room).filter(Boolean))].sort(); return nova(); }
    const [all] = await Promise.all([load(), getForecast()]);
    const plants = all.filter((p) => !p.archived_on);
    rooms = [...new Set(all.map((p) => p.room).filter(Boolean))].sort();
    if (h === 'reg') return reg(plants);
    if (h === 'mes') return mes(all);
    if (h === 'cementiri') return cementiri(all.filter((p) => p.archived_on));
    if (h === 'vacances') return vacances(plants);
    if (h === 'importar') return importar(plants);
    const p = h.startsWith('p/') && all.find((x) => x.id === h.slice(2));
    return p ? fitxa(p) : home(plants, all.filter((x) => x.archived_on));
  } catch (e) {
    draw(`<p>No he pogut carregar la jungla.</p><p class="muted">${esc(e.message || e)}</p><button onclick="location.reload()">Tornar-ho a provar</button>`);
  }
}
window.addEventListener('hashchange', route);
route();
