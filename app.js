const db = window.supabase.createClient(window.JUNGLA.url, window.JUNGLA.key);
const app = document.getElementById('app');
const $ = (s) => app.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = () => new Date().toLocaleDateString('sv');
const nice = (d) => (d ? new Date(d + 'T12:00').toLocaleDateString('ca', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const must = ({ data, error }) => { if (error) throw error; return data; };
const back = '<a href="#" class="muted" style="min-height:32px;text-decoration:none">← La jungla</a>';
let filter = 'totes';

const draw = (html) => { app.innerHTML = html; window.scrollTo(0, 0); };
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
  if (photos.length) must(await db.storage.from('photos').createSignedUrls(photos.map((p) => p.path), 3600)).forEach((u) => (urls[u.path] = u.signedUrl));
  plants.sort((a, b) => a.name.localeCompare(b.name, 'ca', { sensitivity: 'base' }));
  return plants.map((p) => ({
    ...p,
    photos: photos.filter((f) => f.plant_id === p.id).map((f) => ({ ...f, url: urls[f.path] || '' })),
    entries: entries.filter((n) => n.plant_id === p.id),
  }));
}
const CAT = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M4 3l5 4a10 10 0 0 1 6 0l5-4v10c0 4.4-3.6 8-8 8s-8-3.6-8-8z"/><g fill="#fff"><circle cx="9" cy="13" r="1.4"/><circle cx="15" cy="13" r="1.4"/><path d="M10.800 16h2.4L12 17.400z"/></g></svg>';
const catText = { si: 'Tòxica per a gats', no: 'Apta per a gats' };
const catBadge = (p) => { const t = window.catFor(p.species); return t ? `<span class="cat ${t}" role="img" aria-label="${catText[t]}">${CAT}</span>` : ''; };
const last = (p) => p.photos.at(-1)?.url || 'icon.png';

// Redueix la foto a 1400 px perquè ocupi poc.
async function shrink(file) {
  const img = new Image();
  img.src = URL.createObjectURL(file);
  await img.decode();
  const k = Math.min(1, 1400 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(img.src);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('No he pogut llegir la foto'))), 'image/jpeg', 0.82));
}
async function savePhoto(plantId, blob, date) {
  const { data: { user } } = await db.auth.getUser();
  const path = `${user.id}/${crypto.randomUUID()}.jpg`;
  must(await db.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg' }));
  must(await db.from('photos').insert({ plant_id: plantId, path, taken_on: date || today() }));
}

function login() {
  draw(`<h1>La jungla de la Laura</h1>
  <form id="f" style="display:flex;flex-direction:column;gap:12px">
  <label>Correu<input id="mail" type="email" autocomplete="username" required></label>
  <label>Contrasenya<input id="pass" type="password" autocomplete="current-password" required></label>
  <button class="dark" type="submit">Entrar</button></form>`);
  $('#f').onsubmit = async (e) => {
    e.preventDefault();
    const { error } = await db.auth.signInWithPassword({ email: $('#mail').value, password: $('#pass').value });
    if (error) return alert("No s'ha pogut entrar: revisa el correu i la contrasenya.");
    route();
  };
}

function home(plants) {
  const list = plants.filter((p) => filter === 'totes' || p.place === filter);
  draw(`<div class="row between"><div><h1>La jungla de la Laura</h1>
  <div class="muted">${plants.length} plantes · <a href="#vacances">Mode vacances</a></div></div>
  <a class="btn dark plus" href="#nova" aria-label="Afegir planta">+</a></div>
  <div class="row">${['totes', 'interior', 'exterior'].map((f) => `<button data-f="${f}" class="${f === filter ? 'dark' : ''}">${f[0].toUpperCase() + f.slice(1)}</button>`).join('')}</div>
  <div class="row muted"><span class="cat si mini">${CAT}</span> Tòxica per a gats <span class="cat no mini">${CAT}</span> Apta</div>
  <div class="grid">${list.map((p, i) => `<a class="card ${i === 0 ? 'wide' : ''}" href="#p/${p.id}">
  <img class="ph" src="${esc(last(p))}" alt="${esc(p.name)}" loading="lazy">${catBadge(p)}
  <div style="font-weight:600;margin-top:8px">${esc(p.name)}</div></a>`).join('') || '<p class="muted wide">Encara no hi ha cap planta aquí.</p>'}</div>
  <div class="row"><button id="backup">Còpia de seguretat</button><button id="out">Sortir</button></div>`);
  on('[data-f]', 'click', (b) => { filter = b.dataset.f; home(plants); });
  on('#out', 'click', async () => { await db.auth.signOut(); login(); });
  on('#backup', 'click', async () => {
    const copy = await Promise.all(plants.map(async (p) => ({ ...p, photos: await Promise.all(p.photos.map(async (f) => {
      const res = await fetch(f.url);
      if (!res.ok) throw new Error("No he pogut baixar una foto; la còpia no s'ha fet");
      const blob = await res.blob();
      const image = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
      return { taken_on: f.taken_on, image };
    })) })));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(copy)], { type: 'application/json' }));
    a.download = `jungla-${today()}.json`;
    a.click();
  });
}

function nova() {
  let blob = null, species = '', place = 'interior', common = '', typed = false;
  // El nom comú s'omple sol fins que l'escrius tu.
  const suggest = () => { if (!typed) $('#name').value = window.nameFor(species) || common; };
  draw(`${back}<h1>Nova planta</h1>
  <label class="btn filebtn">Triar o fer una foto<input id="file" type="file" accept="image/*"></label>
  <img id="prev" class="ph" hidden alt="">
  <div id="opts" style="display:flex;flex-direction:column;gap:8px"></div>
  <label>Espècie (pots corregir-la)<input id="species" placeholder="Nom científic"></label>
  <label>Nom comú<input id="name" placeholder="Potos, monstera…"></label>
  <div class="grid"><button data-place="interior" class="dark">Interior</button><button data-place="exterior">Exterior</button></div>
  <button id="save" class="dark">Desar a la jungla</button>`);
  $('#species').oninput = () => { species = $('#species').value.trim(); common = ''; suggest(); };
  $('#name').oninput = () => (typed = $('#name').value.trim() !== '');
  $('#file').onchange = async () => {
    try {
      const file = $('#file').files[0];
      if (!file) return;
      blob = await shrink(file);
      $('#prev').src = URL.createObjectURL(blob);
      $('#prev').hidden = false;
      $('#opts').innerHTML = '<div class="muted">Mirant quina planta és…</div>';
      const body = new FormData();
      body.append('photo', blob, 'planta.jpg');
      const { data, error } = await db.functions.invoke('identify', { body });
      if (error || !data.results?.length) { $('#opts').innerHTML = '<div class="muted">No l\'he pogut identificar. Pots escriure l\'espècie o deixar-ho en blanc.</div>'; return; }
      $('#opts').innerHTML = '<strong>Quina és?</strong>' + data.results.map((r, i) => `<button data-i="${i}" class="row between" style="border-radius:14px"><span class="sci">${esc(r.species)}</span><span class="muted">${esc(r.score)} %</span></button>`).join('');
      on('[data-i]', 'click', (b) => {
        ({ species, common = '' } = data.results[b.dataset.i]);
        $('#species').value = species;
        suggest();
        app.querySelectorAll('[data-i]').forEach((x) => (x.style.border = x === b ? '2px solid #141414' : ''));
      });
    } catch (e) { fail(e); }
  };
  on('[data-place]', 'click', (b) => { place = b.dataset.place; app.querySelectorAll('[data-place]').forEach((x) => x.classList.toggle('dark', x === b)); });
  on('#save', 'click', async () => {
    const name = $('#name').value.trim() || window.nameFor(species) || species || 'Planta';
    const plant = must(await db.from('plants').insert({ name, species, place, care: window.careFor(species) }).select().single());
    if (blob) {
      try { await savePhoto(plant.id, blob); }
      catch (e) { alert("La planta s'ha desat, però la foto no. Torna-la a afegir des de la fitxa."); }
    }
    location.hash = 'p/' + plant.id;
  });
}

function fitxa(p) {
  const [first, now] = [p.photos[0], p.photos.at(-1)];
  const care = { ...window.careFor(p.species), ...p.care };
  draw(`${back}<img class="ph" src="${esc(last(p))}" alt="${esc(p.name)}">
  <div><h1>${esc(p.name)}</h1><div class="sci">${esc(p.species)}</div>
  <div class="catline ${window.catFor(p.species)}">${CAT} ${catText[window.catFor(p.species)] || 'Gats: sense confirmar'}</div></div>
  ${p.photos.length > 1 ? `<h2>Evolució</h2><div class="compare"><img class="ph" src="${esc(now.url)}" alt="Ara"><div class="top" id="top" style="clip-path:inset(0 50% 0 0)"><img class="ph" src="${esc(first.url)}" alt="Abans"></div></div>
  <input type="range" id="range" value="50" aria-label="Comparar abans i ara" style="border:0;padding:0;accent-color:#141414">
  <div class="row between muted"><span>${nice(first.taken_on)}</span><span>${nice(now.taken_on)}</span></div>` : ''}
  <label>Data de la foto<input type="date" id="date" value="${today()}"></label><label class="btn filebtn">Afegir foto<input type="file" id="file" accept="image/*"></label>
  <h2>Cures</h2><div class="grid">${[['llum', 'Llum'], ['reg', 'Reg'], ['compte', 'Compte']].map(([k, t]) => `<div class="care"><div class="muted">${t}</div><div>${esc(care[k] || 'Sense dades')}</div></div>`).join('')}
  <div class="care"><div class="muted">Lloc</div><div>${p.place === 'interior' ? 'Interior' : 'Exterior'}</div></div></div>
  <div class="muted">${p.watered_on ? 'Regada el ' + nice(p.watered_on) : ''}</div><button id="water">Regada avui</button>
  <details><summary class="btn">✎ Editar nom i cures</summary><div style="display:flex;flex-direction:column;gap:10px;margin-top:10px">
  <label>Nom comú<input id="ename" value="${esc(p.name)}"></label><label>Espècie<input id="especies" value="${esc(p.species)}"></label>
  <label>Lloc<select id="eplace"><option value="interior">Interior</option><option value="exterior" ${p.place === 'exterior' ? 'selected' : ''}>Exterior</option></select></label>
  <label>Llum<input id="llum" value="${esc(care.llum)}"></label><label>Reg<input id="reg" value="${esc(care.reg)}"></label><label>Compte<input id="compte" value="${esc(care.compte)}"></label>
  <button id="edit" class="dark">Desar canvis</button><button id="del" style="color:#a11">Esborrar planta</button></div></details>
  <h2>Apunts</h2><select id="kind"><option>Nota</option><option>Trasplantament</option><option>Adob</option><option>Poda</option></select>
  <input type="date" id="when" value="${today()}" aria-label="Data de l'apunt"><textarea id="body" rows="2" placeholder="Què ha passat?" aria-label="Text de l'apunt"></textarea><button id="note">+ Nou apunt</button>
  ${p.entries.map((n) => `<div class="box"><div class="row between"><span class="muted">${nice(n.happened_on)} · ${esc(n.kind)}</span><button data-n="${n.id}" aria-label="Esborrar apunt" style="border:0">✕</button></div>${esc(n.body)}</div>`).join('')}
  <button id="doubt" class="dark">Tinc un dubte</button>`);
  if ($('#range')) $('#range').oninput = (e) => ($('#top').style.clipPath = `inset(0 ${100 - e.target.value}% 0 0)`);
  const update = async (values) => { must(await db.from('plants').update(values).eq('id', p.id)); await route(); };
  $('#file').onchange = async () => {
    try { const f = $('#file').files[0]; if (f) { await savePhoto(p.id, await shrink(f), $('#date').value); await route(); } } catch (e) { fail(e); }
  };
  on('#water', 'click', () => update({ watered_on: today() }));
  on('#edit', 'click', () => {
    const species = $('#especies').value.trim();
    // Si canvia l'espècie, es torna a la fitxa d'aquella espècie.
    const newCare = species !== p.species ? window.careFor(species) : { llum: $('#llum').value, reg: $('#reg').value, compte: $('#compte').value };
    const typedName = $('#ename').value.trim();
    const name = (typedName === p.name && species !== p.species && window.nameFor(species)) || typedName || p.name;
    return update({ name, species, place: $('#eplace').value, care: newCare });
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
    if (p.photos.length) must(await db.storage.from('photos').remove(p.photos.map((f) => f.path)));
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
  draw(`${back}<div><h1>Mode vacances</h1><div class="muted">Instruccions per a qui et regui les plantes</div></div>
  <div class="grid"><label>Marxo<input type="date" id="from"></label><label>Torno<input type="date" id="to"></label></div>
  ${plants.map((p) => `<div class="row" style="gap:12px;align-items:flex-start"><img class="thumb" src="${esc(last(p))}" alt=""><div style="flex:1"><div style="font-weight:600">${esc(p.name)} <span class="muted">· ${esc(p.place)}</span></div>
  <textarea data-id="${p.id}" rows="2" aria-label="Instruccions per a ${esc(p.name)}">${esc(p.care.reg || window.careFor(p.species).reg || '')}</textarea></div></div>`).join('')}
  <button id="send" class="dark">Enviar instruccions</button>`);
  on('#send', 'click', async () => {
    const text = [`Plantes de la Laura 🌿 ${nice($('#from').value)}${$('#to').value ? ' – ' + nice($('#to').value) : ''}`,
      ...plants.map((p) => `• ${p.name} (${p.place}${window.catFor(p.species) === 'si' ? ', 🐈 tòxica per a gats' : ''}): ${app.querySelector(`[data-id="${p.id}"]`).value || 'sense instruccions'}`)].join('\n');
    if (navigator.share) await navigator.share({ text }).catch(() => {});
    else window.open('https://wa.me/?text=' + encodeURIComponent(text));
  });
}

async function route() {
  try {
    const { data: { session } } = await db.auth.getSession();
    if (!session) return login();
    const h = location.hash.slice(1);
    if (h === 'nova') return nova();
    const plants = await load();
    if (h === 'vacances') return vacances(plants);
    const p = h.startsWith('p/') && plants.find((x) => x.id === h.slice(2));
    return p ? fitxa(p) : home(plants);
  } catch (e) {
    draw(`<p>No he pogut carregar la jungla.</p><p class="muted">${esc(e.message || e)}</p><button onclick="location.reload()">Tornar-ho a provar</button>`);
  }
}
window.addEventListener('hashchange', route);
route();
