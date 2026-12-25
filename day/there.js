/* Spend a day there: Pick a day and Walk in as one piece. You wake up in the room, walk the resort and take seven turns.
   Each walk is one continuous illustrated shot that ends with a blink, and then you are in the moment you walked to: a real resort clip wherever the library has one.
   The reel at the end is cut from the walks sped up plus a closer shot of each stop. The last card puts the turns into one sentence and takes the visitor's details.
   The real clips carry neutral names: nothing a browser receives says where they were shot, and nothing here says which resort fits which turn. */
const { $, sleep, reduced } = IM;

/* scene = the moment you arrive in, x = the closer shot the reel adds, amb = a background bed to raise when the scene has no sound of its own */
const STOPS = [
  { key: 'who', time: '9:15 a.m.', sun: '16%', period: 0, bed: 'bed_day', q: 'Which side is yours?', vo: 'walk_who',
    l: { tag: 'The quiet side', result: 'The quiet side', scene: 'r_who_l', x: 'rx_who_l', amb: 'bed_day', line: 'arr_who_l', brief: 'An adults-only resort' },
    r: { tag: 'The family side', result: 'The family side', scene: 'r_who_r', x: 'rx_who_r', line: 'real_who_r', brief: 'A family resort' } },
  { key: 'day', time: '11:30 a.m.', sun: '32%', period: 0, bed: 'bed_day', q: 'Beach, or pool?', vo: 'walk_day',
    l: { tag: 'The beach', result: 'The beach', scene: 'r_day_l', x: 'rx_day_l', line: 'real_day_l', brief: 'on a white-sand beach' },
    /* kids = what this side becomes once the visitor has taken the family side at the first stop */
    r: { tag: 'The pool', result: 'The pool', scene: 'r_day_r', x: 'rx_day_r', amb: 'chair_a', line: 'real_day_r', brief: 'built around the pool',
         kids: { scene: 'r_day_r_k', x: 'rx_day_r_k', amb: 'r_who_r', line: 'real_day_r_k' } } },
  { key: 'food', time: '1:00 p.m.', sun: '43%', period: 1, bed: 'bed_day', q: 'A menu, or the big spread?', vo: 'walk_food',
    l: { tag: 'A menu', result: 'A table by the water', scene: 'r_food_l', x: 'rx_food_l', amb: 'bed_day', line: 'real_food_l', brief: 'lunch at a table by the water' },
    r: { tag: 'The big spread', result: 'The big spread', scene: 'r_food_r', x: 'rx_food_r', line: 'real_food_r', brief: 'a big spread at lunch' } },
  { key: 'do', time: '2:30 p.m.', sun: '54%', period: 1, bed: 'bed_day', q: 'Do nothing, or do something?', vo: 'walk_do',
    l: { tag: 'A hammock', result: 'A hammock', scene: 'r_do_l', x: 'rx_do_l', line: 'arr_do_l', brief: 'a hammock for the afternoon' },
    r: { tag: 'The catamaran', result: 'The catamaran', scene: 'r_do_r', x: 'rx_do_r', line: 'real_do_r', brief: 'a catamaran at the dock' } },
  { key: 'room', time: '4:45 p.m.', sun: '67%', period: 1, bed: 'bed_day', q: 'Ground floor, or top floor?', vo: 'walk_room',
    l: { tag: 'The swim-out', result: 'A swim-out suite', scene: 'r_room_l', x: 'rx_room_l', line: 'real_room_l', brief: 'a swim-out suite' },
    r: { tag: 'Up high', result: 'A balcony up high', scene: 'r_room_r', x: 'rx_room_r', line: 'real_room_r', brief: 'a balcony up high' } },
  { key: 'dinner', time: '7:30 p.m.', sun: '80%', period: 2, bed: 'bed_night', q: 'Where are we eating?', vo: 'walk_dinner', voKids: 'walk_dinner_kids',
    /* dinner on the sand is the one illustrated moment: the library has no clip of a table on the beach at night */
    l: { tag: 'On the sand', result: 'Dinner on the sand', scene: 'dinner_a', x: 'x_dinner_a', line: 'arr_dinner_l', brief: 'dinner on the sand' },
    r: { tag: 'The rooftop', result: 'Dinner on the rooftop', scene: 'r_dinner_r', x: 'rx_dinner_r', line: 'real_dinner_r', brief: 'dinner on the rooftop' } },
  { key: 'night', time: '10:45 p.m.', sun: '96%', period: 2, bed: 'bed_night', q: 'How does tonight end?', vo: 'walk_night', approach: true,
    l: { tag: 'The fire pit', result: 'A fire, and nowhere to be', scene: 'r_night_l', x: 'rx_night_l', amb: 'night_a', line: 'real_night_l', brief: 'quiet nights by a fire' },
    r: { tag: 'The party', result: 'The fire show', scene: 'r_night_r', x: 'rx_night_r', line: 'arr_night_r', brief: 'a party after dark' } }
];
IM.lines = {
  open: "Good morning. It's 6:42. You made it.",
  arr_who_l: 'The quiet side. Grown-ups only, and it sounds like it.',
  real_who_r: "The family side. Somebody's already on the slides.",
  real_day_l: 'The beach. White sand, clear water. Pick your shade.',
  real_day_r: 'The pool. Yes, those are hammocks in it.',
  real_day_r_k: "The pool. You walk in like it's a beach.",
  real_food_l: 'A table by the water. Somebody brings the menu.',
  real_food_r: 'The big spread. Take a lap before you commit.',
  arr_do_l: 'A hammock. Wake me for dinner.',
  real_do_r: 'The catamaran. Just the wind from here.',
  real_room_l: 'The swim-out. Your terrace ends in the pool.',
  real_room_r: 'The top floor. All of that is your view.',
  arr_dinner_l: 'On the sand. Shoes off.',
  real_dinner_r: 'The rooftop. Dressed up, and look at that sky.',
  real_night_l: 'The fire pit. Nowhere to be.',
  arr_night_r: 'The party. You can sleep on the plane home.'
};
const BEAT = 576.9, LEAD = 559; /* the reel's cuts land on the beats of the music bed (104 bpm, first beat at 559 ms) */

const end = $('end'), cover = $('cover'), stage = IM.stage, lids = $('lids');
stage.addEventListener('scroll', () => { if (stage.scrollTop || stage.scrollLeft) { stage.scrollTop = 0; stage.scrollLeft = 0; } });   /* belt and braces for browsers without overflow: clip */
let taken = [];
/* every cut goes through here so a clip never inherits the double speed the reel gives the walks */
const cut = async (clip, loop, rate) => {
  IM.film.classList.remove('push');
  const v = await IM.filmCut(clip, loop); v.playbackRate = rate || 1;
  setTimeout(() => { if (v.paused && !v.ended) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } }, 350);   /* a clip a phone left paused gets one more push */
  return v;
};

/* ---------- loading: the morning first, then each stop behind it ---------- */
const needWalk = c => Promise.all([IM.shot(c), IM.load('s-' + c, 'media/amb-' + c + '.mp3', true)]);
/* The two background beds are long and plain (breeze and far-off water by day, crickets by night) because they sit under every choice for as long as the visitor takes.
   Until 2026-12-24 they were 6 s loops borrowed from the pool-chair and fire scenes, so a glass of ice clinked every five seconds all day (Mike heard it). Those sounds now belong to the pool and the fire pit only. */
const sfx = n => IM.load('s-' + n, 'media/amb-' + n + '.mp3', true);
const needScene = w => w.amb ? Promise.all([IM.shot(w.scene), IM.still(w.scene, w.scene + '.jpg'), sfx(w.amb)]) : IM.clip(w.scene); /* amb = a sound borrowed from a bed or another scene, for a clip with no usable sound of its own */
const forKids = w => Object.assign({}, w, w.kids);
const sides = s => [s.l, s.r].flatMap(w => w.kids ? [w, forKids(w)] : [w]);
const needStop = i => {
  const s = STOPS[i];
  return Promise.all([sfx(s.bed), IM.shot('idle_' + s.key), IM.still('fork_' + s.key, 'idle_' + s.key + '.jpg'), needWalk(s.key + '_l'), needWalk(s.key + '_r'),
    IM.voice(s.vo), s.voKids ? IM.voice(s.voKids) : null].concat(sides(s).map(needScene), sides(s).map(w => IM.voice(w.line))));
};
const REEL_SHOTS = ['t_plane', 'x_bfast_a', 't_golden', 't_last'];
const reelBase = () => Promise.all([IM.voice('there_fin'), IM.sound('music', 'reel.mp3')].concat(REEL_SHOTS.map(IM.shot)));
/* Loading keeps two stops ahead of the visitor and no more, so somebody who leaves early has not downloaded the whole day.
     want(n) = stop n, or the reel's own shots once n runs past the last stop. Each is fetched once. */
const ready = [];
const want = n => ready[n] || (ready[n] = n < STOPS.length ? needStop(n) : reelBase());
const ahead = async n => { for (let k = n; k <= Math.min(n + 2, STOPS.length); k++) await want(k); };
const needReel = () => Promise.all([want(STOPS.length)].concat(taken.map(t => IM.shot(t.x)), taken.map(t => IM.shot('f_' + t.clip))));
IM.still('open', 'open.jpg').then(() => { if (IM.urls['p-open']) $('eye').style.backgroundImage = 'url(' + IM.urls['p-open'] + ')'; })
  .then(() => Promise.all([IM.clip('open'), IM.voice('open'), IM.voice('there_go'), sfx('bed_day')]))
  .then(async () => {
    const b = $('start'); b.disabled = false; b.textContent = 'Wake up there';
    await want(0); await want(1);
  });

/* ---------- the roll: one frame per stop, shown on the time card ---------- */
const roll = document.createElement('div');
roll.className = 'roll'; roll.setAttribute('aria-hidden', 'true');
$('card').append(roll);
function drawRoll(fresh) {
  roll.textContent = '';
  STOPS.forEach((s, i) => {
    const frame = document.createElement('i'), t = taken[i];
    if (t) {
      frame.className = 'got' + (fresh && i === taken.length - 1 ? ' new' : '');
      if (IM.urls['p-' + t.scene]) frame.style.backgroundImage = 'url(' + IM.urls['p-' + t.scene] + ')';
    }
    roll.append(frame);
  });
}

/* ---------- a fork: two halves of the same picture, one tap ---------- */
let cancelWay = null;
function pickWay() {
  return new Promise(resolve => {
    $('wayL').onclick = () => resolve('l'); $('wayR').onclick = () => resolve('r');
    cancelWay = () => resolve(null);
  });
}
function waysOff() { stage.classList.remove('ways-on'); $('ask').classList.remove('on'); $('wayL').onclick = $('wayR').onclick = null; cancelWay = null; }

/* ---------- the blink between the end of a walk and the moment ---------- */
async function blink(swap) {
  if (reduced) { await swap(); return; }
  IM.film.classList.add('cut');
  lids.classList.add('shut');
  await sleep(200);
  await swap();
  await sleep(140);
  lids.classList.remove('shut');
  setTimeout(() => IM.film.classList.remove('cut'), 600);
}
/* the snapshot: a shutter and a soft flash as the moment goes into the roll */
function snap() {
  IM.snap();
  if (reduced) return;
  const f = $('flash');
  f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
}
const sceneAmb = w => w.amb || w.scene;

/* ---------- the three faces of the last card: the day, the form, the thank-you ---------- */
const views = { day: $('viewDay'), form: $('viewForm'), sent: $('viewSent') };
function show(name) { for (const k in views) views[k].hidden = k !== name; $('sheet').scrollTop = 0; }

/* ---------- the day ---------- */
async function day() {
  if (cancelWay) cancelWay();
  const id = IM.newRun(); taken = [];
  IM.reset(); waysOff(); end.classList.remove('on'); show('day'); lids.classList.remove('shut');
  await cut('open'); IM.ambTo('open', 1, 2.2);
  if (!IM.live(id)) return;
  await sleep(reduced ? 200 : 1700);
  IM.stamp('6:42 a.m.');
  await IM.say('open', true);
  if (!IM.live(id)) return;
  await sleep(500);

  for (let i = 0; i < STOPS.length; i++) {
    const s = STOPS[i];
    IM.captionOff(); IM.stamp(null);
    drawRoll(i > 0);
    await IM.card(s.time, { sub: i === 0 ? "Coffee's done. Walk with me." : '', sun: s.sun, period: s.period });
    IM.scrim(false);
    IM.ambStopAll(1.1, s.bed); IM.ambTo(s.bed, 0.55, 1.2);
    ahead(i);
    await Promise.all([want(i), i === 0 ? IM.say('there_go', false) : sleep(1500)]);
    if (!IM.live(id)) return;

    await cut('idle_' + s.key, true);
    IM.backdrop('fork_' + s.key);
    IM.cardOff();
    await sleep(reduced ? 60 : 500);
    $('askTime').textContent = s.time; $('askQ').textContent = s.q; $('askHint').textContent = i === 0 ? 'Tap the way you would go' : ''; $('askHint').hidden = i > 0;
    $('wayLt').textContent = s.l.tag; $('wayRt').textContent = s.r.tag;
    $('wayL').setAttribute('aria-label', s.l.tag); $('wayR').setAttribute('aria-label', s.r.tag);
    $('ask').classList.add('on'); stage.classList.add('ways-on');
    const kids = taken[0] && taken[0].d === 'r';
    IM.say(s.voKids && kids ? s.voKids : s.vo, false);
    const d = await pickWay();
    waysOff();
    if (!d || !IM.live(id)) return;

    IM.hush(); IM.blip('tick');
    const clip = s.key + '_' + d, won = kids && s[d].kids ? forKids(s[d]) : s[d];
    const video = await cut(clip, false);
    const amb = sceneAmb(won);
    if (s.approach) {
      /* no recorded footsteps on this walk: the sound of the place you are walking to comes up as you get closer */
      IM.ambTo(amb, 0.9, 5.5);
      if (amb !== s.bed) IM.ambTo(s.bed, 0.3, 1.5);
    } else {
      IM.ambTo(s.bed, 0.2, 0.4); IM.ambTo(clip, 1, 0.15, true);
    }
    IM.stamp(s.time);
    await IM.ended(video, 7500);
    if (!IM.live(id)) return;

    await blink(() => cut(won.scene, true));
    if (!reduced) IM.film.classList.add('push');   /* a slow push in, so a clip shot on a tripod never reads as a photograph */
    IM.ambStop(clip, 0.7); IM.ambTo(amb, 1, 0.8);
    if (amb !== s.bed) IM.ambTo(s.bed, 0.12, 0.8);
    taken.push({ key: s.key, d, time: s.time, clip, scene: won.scene, x: won.x, result: won.result, brief: won.brief });
    IM.shot(won.x); IM.shot('f_' + clip);
    await sleep(reduced ? 60 : 500);
    await IM.say(won.line, true);
    if (!IM.live(id)) return;
    await sleep(1100);
    snap();
    await sleep(reduced ? 60 : 380);
  }
  await reel(id);
}

/* ---------- the reel: each walk as a one-beat rush, the moment, and a closer shot they have not seen, with the trip around it ---------- */
function reelPlan() {
  const plan = [
    { clip: 't_plane', beats: 2, small: 'Getting there', big: 'You land', seg: 0 },
    { clip: 'open', beats: 2, small: '6:42 a.m.', big: 'You wake up here', seg: 0 },
    { clip: 'x_bfast_a', beats: 2, small: 'First', big: 'Coffee', seg: 0 }
  ];
  taken.forEach((t, i) => {
    if (t.key === 'dinner') plan.push({ clip: 't_golden', beats: 2, small: 'Golden hour', big: '', seg: i + 1 });
    plan.push({ clip: 'f_' + t.clip, beats: 1, rate: 2, small: t.time, big: t.result, seg: i + 1 });
    for (const clip of [t.scene, t.x]) plan.push({ clip, beats: 2, small: t.time, big: t.result, seg: i + 1 });
  });
  return plan;
}
async function reel(id) {
  const cap = $('reelcap'), bar = $('reelbar');
  IM.hush(); IM.captionOff(); IM.stamp(null); end.classList.remove('on'); show('day');
  drawRoll(taken.length === STOPS.length && !end.dataset.seen);
  await IM.card('Your day', { sub: 'Seven turns. Here is the reel.', sun: '96%', period: 'all' });
  await Promise.all([needReel(), sleep(1300)]);
  if (!IM.live(id)) return;
  IM.ambStopAll(0.5);
  const plan = reelPlan(), segBeats = [];
  plan.forEach(s => { segBeats[s.seg] = (segBeats[s.seg] || 0) + s.beats; });
  bar.textContent = '';
  const fills = segBeats.concat([9]).map(() => { const i = document.createElement('i'), b = document.createElement('b'); i.append(b); bar.append(i); return b; });
  const fill = (n, ms) => { void fills[n].offsetWidth; fills[n].style.transition = 'width ' + ms + 'ms linear'; fills[n].style.width = '100%'; };
  IM.film.classList.add('cut');
  IM.filmPrep(plan[0].clip);
  IM.musicStart('music', 0.85);
  const t0 = performance.now();
  const until = ms => sleep(Math.max(0, t0 + ms - performance.now()));
  let beat = 4, seg = -1, shown = '';
  for (let n = 0; n < plan.length; n++) {
    const s = plan[n], next = plan[n + 1];
    await until(LEAD + BEAT * beat - 70);
    if (!IM.live(id)) return;
    await cut(s.clip, undefined, s.rate);
    if (n === 0) { IM.cardOff(); IM.scrim(true); bar.classList.add('on'); }
    if (next) setTimeout(() => { if (IM.live(id)) IM.filmPrep(next.clip); }, 260);
    if (s.seg !== seg) { seg = s.seg; fill(seg, segBeats[seg] * BEAT); }
    const text = s.small + '|' + s.big;
    if (text !== shown) { shown = text; $('reelSmall').textContent = s.small; $('reelBig').textContent = s.big; cap.classList.add('on'); }
    beat += s.beats;
    if (!next || next.small + '|' + next.big !== shown) { await until(LEAD + BEAT * beat - 300); cap.classList.remove('on'); }
  }
  await until(LEAD + BEAT * beat - 70);
  if (!IM.live(id)) return;
  await cut('t_last');
  fill(fills.length - 1, 5200);
  $('reelSmall').textContent = 'Your day'; $('reelBig').textContent = 'That was one day.'; cap.classList.add('on');
  IM.musicTo(0.4, 0.3);
  await IM.say('there_fin', false);
  if (!IM.live(id)) return;
  await sleep(600);
  cap.classList.remove('on'); bar.classList.remove('on'); IM.scrim(false); IM.film.classList.remove('cut');
  IM.musicTo(0.26, 1.4);

  $('strip').textContent = '';
  taken.forEach(t => {
    const li = document.createElement('li'), th = document.createElement('i'), when = document.createElement('small');
    if (IM.urls['p-' + t.scene]) th.style.backgroundImage = 'url(' + IM.urls['p-' + t.scene] + ')';
    th.setAttribute('role', 'img'); th.setAttribute('aria-label', t.time + ', ' + t.result);
    when.textContent = t.time.replace(/ [ap]\.m\.$/, '');
    li.append(th, when); $('strip').append(li);
  });
  const b = taken.map(t => t.brief), rest = b.slice(2);
  $('brief').textContent = b[0] + ' ' + b[1] + ', with ' + rest.slice(0, -1).join(', ') + ' and ' + rest[rest.length - 1] + '.';
  end.dataset.seen = '1';
  end.classList.add('on');
}

$('start').addEventListener('click', () => {
  if (IM.started) return;
  IM.unlock('open');
  cover.classList.add('leaving');
  setTimeout(() => { cover.hidden = true; }, 2000);
  day();
});
const walkAgain = () => { delete end.dataset.seen; day(); };
const watchAgain = () => { const id = IM.newRun(); IM.musicStop(0.2); IM.ambStopAll(0.3); reel(id); };
$('again').addEventListener('click', walkAgain); $('again2').addEventListener('click', walkAgain);
$('rewatch').addEventListener('click', watchAgain); $('rewatch2').addEventListener('click', watchAgain);

/* ---------- the send step: who they are, when, who's going. Their turns and the sentence ride along. ----------
   On caballerosvacations.com the page hands over SITE (its own hidden form, which emails Mike). On the private test page the day is saved to that page's own list. */
const SITE = window.CV_DAY_SEND || null;
let db = null;
if (!SITE && window.claude && claude.use) claude.use('db').then(d => { db = d; }, () => {});
const within = (p, ms) => Promise.race([p, sleep(ms).then(() => { throw new Error('slow'); })]);
/* The site asks every form for Cloudflare's human check. It runs on the page's own hidden form, outside this frame, silently for most people.
   If it wants to be seen, the page brings its box up over the bottom of the screen until the visitor has answered it. */
async function humanCheck(onAsk) {
  let host, holder, box;
  try { host = window.parent; holder = host.document.getElementById('cv-day-form'); box = holder && holder.querySelector('.cf-turnstile'); } catch (e) { return { token: '' }; }
  if (!box || !host.turnstile) return { token: '' };
  const read = () => { try { return host.turnstile.getResponse(box) || ''; } catch (e) { return ''; } };
  let token = read();
  for (let i = 0; i < 12 && !token; i++) { await sleep(250); token = read(); }
  if (!token) {
    holder.classList.add('cv-show'); if (onAsk) onAsk();
    for (let i = 0; i < 360 && !token; i++) { await sleep(250); token = read(); }
    holder.classList.remove('cv-show');
  }
  return { token, needed: true, reset: () => { try { host.turnstile.reset(box); } catch (e) {} } };
}
async function deliver(lead, onAsk) {
  if (SITE) {
    const check = await humanCheck(onAsk);
    if (check.needed && !check.token) return false;
    const fd = new FormData(), put = (k, v) => fd.append('form_fields[' + k + ']', v);
    if (check.token) fd.append('cf-turnstile-response', check.token);
    fd.append('post_id', SITE.post); fd.append('form_id', SITE.form); fd.append('queried_id', SITE.post); fd.append('referer_title', 'Spend a day there');
    put('name', lead.name); put('email', lead.email); put('when', lead.when); put('who', lead.who);
    put('day', lead.turns.map(t => t.time + '  ' + t.pick).join('\n')); put('sentence', lead.sentence);
    fd.append('action', 'elementor_pro_forms_send_form'); fd.append('referrer', SITE.page);
    let r = null;
    try { r = await within(fetch(SITE.url, { method: 'POST', body: fd, credentials: 'same-origin' }).then(x => x.json()), 20000); } finally { if (check.reset) check.reset(); }
    return !!(r && r.success);
  }
  if (!db) return false;
  await within(db.doc('days/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)).set(lead), 10000);
  return true;
}
$('send').addEventListener('click', () => { show('form'); $('fErr').hidden = true; $('fName').focus({ preventScroll: true }); });
$('fBack').addEventListener('click', () => show('day'));
$('viewForm').addEventListener('submit', async e => {
  e.preventDefault();
  const val = id => $(id).value.trim(), err = $('fErr'), btn = $('fSend');
  const fail = (id, text) => { err.textContent = text; err.hidden = false; if (id) $(id).focus(); };
  const name = val('fName'), email = val('fEmail');
  err.hidden = true;
  if (!name) return fail('fName', 'Add your name so I know who I am writing to.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('fEmail', 'That email looks off. Check it and send again.');
  btn.disabled = true; btn.textContent = 'Sending';
  const lead = { name, email, when: val('fWhen'), who: val('fWho'), turns: taken.map(t => ({ time: t.time, pick: t.result })), sentence: $('brief').textContent, sent: new Date().toISOString() };
  let saved = false;
  try { saved = await deliver(lead, () => { btn.textContent = 'One quick check below'; }); } catch (x) { saved = false; }
  btn.disabled = false; btn.textContent = 'Send it';
  if (SITE && !saved) return fail(null, "That didn't go through. Give it one more try.");
  $('sentName').textContent = name.split(/\s+/)[0];
  $('sentText').textContent = "I'll write back with the two or three resorts where that's an ordinary day.";
  $('sentNote').hidden = !!SITE;
  $('sentNote').textContent = saved
    ? 'Test page: nothing was emailed. Your answers went into a private list that only you can open. On the site this emails Mike.'
    : 'Test page: this view could not save, so nothing was stored or emailed. On the site this emails Mike.';
  show('sent');
});
