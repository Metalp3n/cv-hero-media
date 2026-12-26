/* Spend a day there: Pick a day and Walk in as one piece. You wake up in the room, walk the resort and take seven turns.
   Each walk is one continuous illustrated shot that ends with a blink, and then you are in the moment you walked to: a real resort clip wherever the library has one.
   The reel at the end is cut from the walks sped up plus a closer shot of each stop. The last card puts the turns into one sentence and takes the visitor's details.
   The real clips carry neutral names: nothing a browser receives says where they were shot, and nothing here says which resort fits which turn. */
const { $, sleep, reduced } = IM;
/* A preview copy of this page reaches the browser through Cloudflare, which swaps the Google Fonts link for its own copy of the fonts at an address
   this frame is not allowed to read, so every word fell back to a plain face (found 2026-12-26). When the link is gone, it is put back. */
if (!document.querySelector('link[href*="fonts.googleapis.com/css"]')) {
  const l = document.createElement('link'); l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Mouse+Memoirs&family=Work+Sans:wght@400;500;600&display=swap';
  document.head.append(l);
}

/* scene = the moment you arrive in, x = the closer shot the reel adds, amb = a background bed to raise when the scene has no sound of its own */
const STOPS = [
  { key: 'who', time: '9:15 a.m.', sun: '16%', period: 0, bed: 'bed_day', q: 'Which side is yours?', vo: 'walk_who',
    l: { tag: 'The quiet side', result: 'The quiet side', scene: 'r_who_l', x: 'rx_who_l', amb: 'bed_day', line: 'arr_who_l', brief: 'An adults-only resort' },
    r: { tag: 'The family side', result: 'Family fun', scene: 'r_who_r', x: 'rx_who_r', line: 'real_who_r', brief: 'A family resort' } },
  { key: 'day', time: '11:30 a.m.', sun: '32%', period: 0, bed: 'bed_day', q: 'Beach, or pool?', vo: 'walk_day',
    l: { tag: 'The beach', result: 'The beach', scene: 'r_day_l', x: 'rx_day_l', line: 'real_day_l', brief: 'on a white-sand beach' },
    /* kids = what this side becomes once the visitor has taken the family side at the first stop */
    r: { tag: 'The pool', result: 'The pool', scene: 'r_day_r', x: 'rx_day_r', amb: 'chair_a', line: 'real_day_r', brief: 'built around the pool',
         kids: { scene: 'r_day_r_k', x: 'rx_day_r_k', amb: 'r_who_r', line: 'real_day_r_k' } } },
  { key: 'food', time: '1:00 p.m.', sun: '43%', period: 1, bed: 'bed_day', q: 'A menu, or the big spread?', vo: 'walk_food',
    l: { tag: 'A menu', result: 'A table by the water', scene: 'r_food_l', x: 'rx_food_l', amb: 'bed_day', line: 'real_food_l', brief: 'lunch at a table by the water' },
    r: { tag: 'The big spread', result: 'The big spread', scene: 'r_food_r', x: 'rx_food_r', line: 'real_food_r', brief: 'a big spread at lunch' } },
  /* kidsKey = on the family route this stop has its own fork picture and walks (media named park_*): the right-hand way is a nature park, not the catamaran */
  { key: 'do', kidsKey: 'park', time: '2:30 p.m.', sun: '54%', period: 1, bed: 'bed_day', q: 'Do nothing, or do something?', vo: 'walk_do',
    l: { tag: 'A hammock', result: 'A hammock', scene: 'r_do_l', x: 'rx_do_l', line: 'arr_do_l', brief: 'a hammock for the afternoon' },
    r: { tag: 'The catamaran', result: 'The catamaran', scene: 'r_do_r', x: 'rx_do_r', line: 'real_do_r', brief: 'a catamaran at the dock',
         kids: { tag: 'The park', result: 'A day at the park', scene: 'r_do_r_k', x: 'rx_do_r_k', amb: 'park', line: 'real_do_r_k', brief: 'an afternoon at a nature park' } } },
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
  real_do_r_k: "The park. Those are manatees. Nobody's in a hurry here.",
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
/* ---------- a shared day ----------
   A finished day can be sent on as a link: the page address plus ?d= and seven letters, one per turn (l or r). Nothing else rides in the link.
   Whoever opens it watches that day's reel first, then walks their own, and the last card says how many turns the two of them match. */
const query = (() => { try { return window.parent.location.search || location.search; } catch (e) { return location.search; } })();
const SHARED = (query.match(/[?&]d=([lr]{7})(?:&|$)/) || [])[1] || '';
const PREVIEW = (query.match(/[?&]c=([0-9a-f]{7,40})(?:&|$)/) || [])[1] || '';   /* a preview build of the page: links made from it stay on it */
let watching = false;   /* true while the reel on screen is the shared day, not the visitor's own */
const codeOf = t => t.map(x => x.d).join('');
/* counting. Microsoft Clarity is on the site page and takes named events; Google Analytics gets the same ones whenever its tag is on the page. No personal detail goes into either. */
function track(name, data) {
  try { const p = window.parent; if (p.clarity) p.clarity('event', name); if (p.gtag) p.gtag('event', name, data || {}); } catch (e) {}
}
/* every cut goes through here so a clip never inherits the double speed the reel gives the walks */
let held = 0;   /* goes up with every cut, so a clip being held on screen (stay, below) knows when something else has taken its place */
const cut = async (clip, loop, rate, mine) => {
  if (!mine) held++;
  IM.film.classList.remove('push');
  const v = await IM.filmCut(clip, loop); v.playbackRate = rate || 1;
  setTimeout(() => { if (v.paused && !v.ended) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } }, 350);   /* a clip a phone left paused gets one more push */
  return v;
};

/* A real clip is one plain cut with no loop built into the file. Until 2026-12-24 each one dissolved back to its own first frame after five seconds,
   which landed on the snapshot and read as the clip starting over (Mike saw it on every moving shot). In the day a moment now plays once, straight through the snapshot.
   A screen that waits on the visitor uses stay(): it fades the clip back into itself near the end, for as long as nothing else is cut in. */
async function stay(clip) {
  const real = /^r_/.test(clip), mine = ++held;
  for (;;) {
    const v = await cut(clip, !real, 1, true);
    if (!reduced) IM.film.classList.add('push');
    if (!real) return;
    await IM.ended(v, Math.max(2000, ((v.duration || 6) - 0.5) * 1000));
    if (mine !== held) return;
  }
}

/* ---------- loading: the morning first, then each stop behind it ---------- */
const needWalk = c => Promise.all([IM.shot(c), IM.load('s-' + c, 'media/amb-' + c + '.mp3', true)]);
/* The two background beds are long and plain (breeze and far-off water by day, crickets by night) because they sit under every choice for as long as the visitor takes.
   Until 2026-12-24 they were 6 s loops borrowed from the pool-chair and fire scenes, so a glass of ice clinked every five seconds all day (Mike heard it). Those sounds now belong to the pool and the fire pit only. */
const sfx = n => IM.load('s-' + n, 'media/amb-' + n + '.mp3', true);
const needScene = w => w.amb ? Promise.all([IM.shot(w.scene), IM.still(w.scene, w.scene + '.jpg'), sfx(w.amb)]) : IM.clip(w.scene); /* amb = a sound borrowed from a bed or another scene, for a clip with no usable sound of its own */
const forKids = w => Object.assign({}, w, w.kids);
const sides = s => [s.l, s.r].flatMap(w => w.kids ? [w, forKids(w)] : [w]);
const keyOf = (s, kids) => kids && s.kidsKey ? s.kidsKey : s.key;   /* which fork picture and walks a stop uses on this route */
const onKids = () => !!taken[0] && taken[0].d === 'r';
const needStop = (i, kids) => {
  const s = STOPS[i], k = keyOf(s, kids);
  const ws = s.kidsKey ? [pickOf(s, 'l', kids), pickOf(s, 'r', kids)] : sides(s);   /* a stop with a family version fetches only the moments of the route it is on */
  return Promise.all([sfx(s.bed), IM.shot('idle_' + k), IM.still('fork_' + k, 'idle_' + k + '.jpg'), needWalk(k + '_l'), needWalk(k + '_r'),
    IM.voice(s.vo), s.voKids ? IM.voice(s.voKids) : null].concat(ws.map(needScene), ws.map(w => IM.voice(w.line))));
};
const REEL_SHOTS = ['t_plane', 'x_bfast_a', 't_golden', 't_last'];
const reelBase = () => Promise.all([IM.sound('music', 'reel.mp3')].concat(REEL_SHOTS.map(IM.shot), ['there_fin', 'ask_when', 'ask_who', 'ask_name', 'ask_mail'].map(IM.voice)));
/* Loading keeps two stops ahead of the visitor and no more, so somebody who leaves early has not downloaded the whole day.
     want(n) = stop n, or the reel's own shots once n runs past the last stop. Each is fetched once. */
const ready = {};
const want = n => {
  if (n >= STOPS.length) return ready.reel || (ready.reel = reelBase());
  const kids = onKids() && !!STOPS[n].kidsKey, id = n + (kids ? 'k' : '');   /* a stop with a family version is fetched once for each route that asks for it */
  return ready[id] || (ready[id] = needStop(n, kids));
};
const ahead = async n => { for (let k = n; k <= Math.min(n + 2, STOPS.length); k++) await want(k); };
const needReel = () => Promise.all([want(STOPS.length)].concat(taken.map(t => IM.shot(t.x)), taken.map(t => IM.shot('f_' + t.clip))));
const pickOf = (s, d, kids) => kids && s[d].kids ? forKids(s[d]) : s[d];
const fromCode = code => STOPS.map((s, i) => { const d = code[i], w = pickOf(s, d, code[0] === 'r');
  return { key: s.key, d, time: s.time, clip: keyOf(s, code[0] === 'r') + '_' + d, scene: w.scene, x: w.x, result: w.result, brief: w.brief }; });
const needShared = t => Promise.all([needReel()].concat(t.map(x => IM.shot(x.scene)), t.map(x => IM.still(x.scene, x.scene + '.jpg'))));
/* Mike's hello on the first screen (not on a day somebody sent): the card waits for a tap, plays with its own sound, and steps aside at the wake-up */
const intro = $('intro'), introV = $('introV'), HAS_INTRO = !!intro && !SHARED;
if (HAS_INTRO) {
  intro.hidden = false; cover.classList.add('has-intro');
  $('covLede').textContent = 'Seven taps, three minutes, best with sound.';
  intro.addEventListener('click', () => {
    /* the label pulses from the tap until the picture moves, so a slow connection does not read as a dead button (and a second tap in that wait does not stop it) */
    if (intro.classList.contains('waiting')) return;
    if (introV.paused) {
      intro.classList.add('waiting');
      introV.play().then(() => intro.classList.add('playing')).catch(() => {}).then(() => intro.classList.remove('waiting'));
      track('day_intro_play');
    } else { introV.pause(); intro.classList.remove('playing'); }
  });
  introV.addEventListener('ended', () => { intro.classList.remove('playing'); introV.load(); track('day_intro_done'); });
}
/* the eye sits in the middle of whatever room the cover's words leave above them, on any screen; Mike's card takes that same room when it is there */
function placeEye() {
  const top = 56, room = $('covCopy').getBoundingClientRect().top - top - 16;
  cover.style.setProperty('--ey', Math.round(top + Math.max(room, 0) / 2) + 'px');
  cover.style.setProperty('--eh', Math.round(room < 70 ? 0 : Math.min(room / 2, stage.clientHeight * 0.17)) + 'px');
  const pw = parseFloat(getComputedStyle(stage).getPropertyValue('--pw')) || stage.clientWidth;
  const ih = Math.max(0, Math.min(room - 4, (pw - 40) * 1.25, 640));
  cover.style.setProperty('--ih', Math.round(ih) + 'px');
  cover.style.setProperty('--it', Math.round(top + Math.max(room - ih, 0) / 2) + 'px');
  if (HAS_INTRO && !IM.started) {
    /* a short screen gets a small card: the tap label drops its length note to fit, on a very short one it is the play mark alone,
       and with no room at all (a phone on its side) the card steps out, stopped, so no sound plays from a card nobody can see */
    const gone = ih < 110;
    if (gone && !introV.paused) { introV.pause(); intro.classList.remove('playing'); }
    intro.hidden = gone;
    intro.classList.toggle('small', ih < 340); intro.classList.toggle('tiny', ih < 230);
  }
}
placeEye(); addEventListener('resize', placeEye);
if (document.fonts && document.fonts.ready) { document.fonts.ready.then(placeEye); if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', placeEye); }   /* a face that arrives late moves the words, so the card is placed again */
/* the cover dreams: every few seconds the sleeping eye opens on one of the real places (the shared day's own, when there is one) and closes again */
let dreaming = 0;
function dream(scenes) {
  if (reduced) return;
  const box = $('dream'), pic = box.firstElementChild; let n = 0;
  const peek = () => {
    const k = scenes[n++ % scenes.length];
    if (IM.started || !IM.urls['p-' + k]) return;
    pic.style.backgroundImage = 'url(' + IM.urls['p-' + k] + ')';
    box.classList.add('peek');
    setTimeout(() => box.classList.remove('peek'), 2200);
  };
  Promise.all(scenes.map(k => IM.still(k, k + '.jpg'))).then(() => { if (IM.started) return; setTimeout(peek, 600); dreaming = setInterval(peek, 3800); });
}
if (SHARED) {
  $('covEyebrow').textContent = 'Somebody sent you their day';
  $('covH').textContent = 'Watch their day.';
  $('covLede').textContent = 'Seven turns at a resort, cut into a reel. Then walk your own and see how many turns you two match. Best with sound.';
  $('covBonus').hidden = true; $('start').textContent = 'Loading their day';
}
IM.still('open', 'open.jpg').then(() => { if (IM.urls['p-open']) $('eye').style.backgroundImage = 'url(' + IM.urls['p-open'] + ')'; })
  .then(() => Promise.all([IM.clip('open'), IM.voice('open'), IM.voice('there_go'), sfx('bed_day')]))
  .then(async () => {
    const b = $('start');
    if (SHARED) {
      const theirs = fromCode(SHARED);
      $('skip').hidden = false;
      dream(theirs.map(t => t.scene));
      await needShared((taken = theirs));
      if (IM.started) return;   /* they skipped to their own day while it loaded */
      b.disabled = false; b.textContent = 'Play their reel';
      return;
    }
    b.disabled = false; b.textContent = 'Wake up there';
    if (HAS_INTRO) introV.preload = 'metadata';   /* once the morning is in: the hello's first picture and size, so a tap on it starts at once. The film itself still waits for the tap. */
    dream(['r_who_r', 'r_do_r', 'r_day_r', 'r_dinner_r', 'r_night_r', 'r_who_l']);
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
const views = { day: $('viewDay'), sent: $('viewSent') };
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

    const kids = onKids(), k = keyOf(s, kids), wl = pickOf(s, 'l', kids), wr = pickOf(s, 'r', kids);
    await cut('idle_' + k, true);
    IM.backdrop('fork_' + k);
    IM.cardOff();
    await sleep(reduced ? 60 : 500);
    $('askTime').textContent = s.time; $('askQ').textContent = s.q; $('askHint').textContent = i === 0 ? 'Tap the way you would go' : ''; $('askHint').hidden = i > 0;
    $('wayLt').textContent = wl.tag; $('wayRt').textContent = wr.tag;
    $('wayL').setAttribute('aria-label', wl.tag); $('wayR').setAttribute('aria-label', wr.tag);
    $('ask').classList.add('on'); stage.classList.add('ways-on');
    IM.say(s.voKids && kids ? s.voKids : s.vo, false);
    const d = await pickWay();
    waysOff();
    if (!d || !IM.live(id)) return;

    IM.hush(); IM.blip('tick'); track('day_turn_' + (i + 1), { pick: d });
    const clip = k + '_' + d, won = d === 'l' ? wl : wr;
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

    await blink(() => cut(won.scene, false));   /* once through, no loop: the snapshot is taken while it plays */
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
  await IM.card(watching ? 'Their day' : 'Your day', { sub: watching ? 'Seven turns, one reel.' : 'Seven turns. Here is the reel.', sun: '96%', period: 'all' });
  track(watching ? 'day_shared_reel' : 'day_reel');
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
  $('reelSmall').textContent = watching ? 'Their day' : 'Your day'; $('reelBig').textContent = 'That was one day.'; cap.classList.add('on');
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
  /* the last card: after somebody else's reel it sends the visitor off on their own day; after their own it can say how the two days compare */
  const w = watching;
  $('dayEyebrow').textContent = w ? 'The day they walked' : 'The day you just walked';
  $('dayH1').textContent = w ? 'That was theirs.' : "It's a real place.";
  $('dayH2').textContent = w ? 'Now show me yours.' : 'I know which one.';
  $('dayP').textContent = w ? 'Walk your own day. At the end you will see how many of the seven turns you two match.' : "Tell me when you'd go. I'll send you the two or three resorts where that's an ordinary day.";
  $('send').textContent = w ? 'Walk my own day' : 'Send my day to Mike';
  $('rewatch').textContent = w ? 'Watch their reel again' : 'Watch again';
  $('again').hidden = $('shareLink').hidden = $('dayFine').hidden = w;
  $('shareNote1').hidden = true;
  const same = SHARED && !w ? taken.filter((t, i) => t.d === SHARED[i]).length : -1;
  $('match').hidden = same < 0;
  if (same >= 0) $('match').textContent = same === STOPS.length ? 'You two picked the same day, all seven turns.' : 'You matched their day on ' + same + ' of 7 turns.';
  end.dataset.same = same;
  end.dataset.seen = '1';
  end.classList.add('on');
  track(w ? 'day_shared_end' : 'day_end');
}

function begin(mine) {
  if (IM.started) return;
  /* Mike's hello is put away before the day wakes up: stopped and emptied, so a phone has the same four videos to run as it had before the card existed,
     and nothing with sound of its own is alive when the day's sound starts (its picture stays on the card while the cover fades) */
  if (HAS_INTRO) { introV.pause(); intro.classList.remove('playing', 'waiting'); introV.removeAttribute('src'); introV.load(); }
  IM.unlock('open');
  clearInterval(dreaming); $('dream').classList.remove('peek');
  cover.classList.add('leaving');
  setTimeout(() => { cover.hidden = true; }, 2000);
  track(mine ? (SHARED ? 'day_start_after_shared' : 'day_start') : 'day_shared_play');
  if (mine) return day();
  watching = true; taken = fromCode(SHARED); reel(IM.newRun());
}
$('start').addEventListener('click', () => begin(!SHARED));
$('skip').addEventListener('click', () => begin(true));
const walkAgain = () => { watching = false; delete end.dataset.seen; day(); };
/* sending a day on: the phone's own share sheet where there is one, the link on the clipboard where there is not */
const dayLink = () => ((SITE && SITE.page) || (location.origin + location.pathname)) + '?d=' + codeOf(taken) + (PREVIEW ? '&c=' + PREVIEW : '');
async function shareDay(note) {
  const url = dayLink();
  track('day_share');
  try {
    if (navigator.share) { await navigator.share({ title: 'My perfect resort day', text: 'I just walked my perfect resort day. Watch my reel, then walk yours and see how many turns we match.', url }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); note.textContent = 'Link copied. Paste it into a text.'; } catch (e) { note.textContent = url; }
  note.hidden = false;
}
$('shareLink').addEventListener('click', () => shareDay($('shareNote1')));
$('share').addEventListener('click', () => shareDay($('shareNote2')));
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
    put('day', lead.turns.map(t => t.time + '  ' + t.pick).join('\n') + '\n\nWatch their reel: ' + lead.link + (lead.match ? '\n' + lead.match : '')); put('sentence', lead.sentence);
    fd.append('action', 'elementor_pro_forms_send_form'); fd.append('referrer', SITE.page);
    let r = null;
    try { r = await within(fetch(SITE.url, { method: 'POST', body: fd, credentials: 'same-origin' }).then(x => x.json()), 20000); } finally { if (check.reset) check.reset(); }
    return !!(r && r.success);
  }
  if (!db) return false;
  await within(db.doc('days/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)).set(lead), 10000);
  return true;
}
/* ---------- the last four turns: when, who, a name, an address ----------
   The day stays on film and asks one thing a screen, in the same bubble as every turn before it (Mike, 2026-12-24: a form at the end breaks the illusion).
   Dates are a calendar that cannot go backwards: the first tap is the day they arrive, the second the day they leave, and the earlier days dim in between. */
const DAYMS = 86400000;
const today = (() => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); })();
const when = { mode: 'dates', a: null, b: null, month: null, nights: 7 };
const party = { adults: 2, ages: [] };   /* ages: one entry per kid, '' until they say */
const fmtDay = d => d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const fmtMonth = d => d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
const nightsOf = () => Math.round((when.b - when.a) / DAYMS);
function whenText() {
  if (when.mode === 'month') return when.month ? fmtMonth(when.month) + ', about ' + when.nights + ' nights (dates open)' : '';
  if (when.a && when.b) return fmtDay(when.a) + ' to ' + fmtDay(when.b) + ', ' + when.b.getFullYear() + ' (' + nightsOf() + (nightsOf() === 1 ? ' night)' : ' nights)');
  return when.a ? 'Arriving ' + fmtDay(when.a) + ', ' + when.a.getFullYear() + ' (no day to leave picked)' : '';
}
function whoText() {
  const k = party.ages.length, known = party.ages.filter(a => a !== '');
  return party.adults + (party.adults === 1 ? ' adult' : ' adults')
    + (k ? ', ' + k + (k === 1 ? ' kid' : ' kids') + (known.length ? ' (' + (known.length === 1 ? 'age ' : 'ages ') + known.join(', ') + ')' : '') : '');
}
const cal = $('cal'), cells = [];
function tapDay(date) {
  if (!when.a || when.b || date <= when.a) { when.a = date; when.b = null; } else when.b = date;   /* a tap on or before the arrival day starts over from there */
  drawWhen();
}
for (let m = 0; m < 16; m++) {
  const first = new Date(today.getFullYear(), today.getMonth() + m, 1), days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const h = document.createElement('h3'), grid = document.createElement('div');
  h.textContent = fmtMonth(first); grid.className = 'mo';
  for (let i = 0; i < first.getDay(); i++) grid.append(document.createElement('span'));
  for (let d = 1; d <= days; d++) {
    const date = new Date(first.getFullYear(), first.getMonth(), d), b = document.createElement('button');
    b.type = 'button'; b.className = 'd'; b.textContent = d; b.setAttribute('aria-label', fmtDay(date));
    if (date < today) { b.disabled = true; b.classList.add('off'); } else b.addEventListener('click', () => tapDay(date));
    if (+date === +today) b.classList.add('today');
    cells.push({ date, b }); grid.append(b);
  }
  cal.append(h, grid);
  const label = first.toLocaleDateString('en-US', { month: 'short' }) + (m === 0 || first.getMonth() === 0 ? ' ' + first.getFullYear() : '');
  const j = document.createElement('button'); j.type = 'button'; j.textContent = label;
  j.addEventListener('click', () => { cal.scrollTop = h.offsetTop; });
  $('calJump').append(j);
  if (m < 12) {
    const mb = document.createElement('button'); mb.type = 'button'; mb.textContent = first.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }); mb.dataset.t = +first;
    mb.addEventListener('click', () => { when.month = first; drawWhen(); });
    $('months').append(mb);
  }
}
function drawWhen() {
  const dates = when.mode === 'dates', a = when.a ? +when.a : 0, b = when.b ? +when.b : 0;
  $('wExact').classList.toggle('on', dates); $('wMonth').classList.toggle('on', !dates);
  $('calWrap').hidden = !dates; $('monWrap').hidden = dates;
  for (const c of cells) {
    const t = +c.date, cl = c.b.classList;
    cl.toggle('a', t === a); cl.toggle('b', t === b); cl.toggle('span', t === a && !!b);
    cl.toggle('in', !!b && t > a && t < b); cl.toggle('pre', !!a && !b && t < a && !c.b.disabled);
  }
  for (const m of $('months').children) m.classList.toggle('on', !!when.month && +m.dataset.t === +when.month);
  $('nVal').textContent = when.nights; $('nMinus').disabled = when.nights <= 2; $('nPlus').disabled = when.nights >= 21;
  $('whenSaid').textContent = dates
    ? (a && b ? fmtDay(when.a) + ' to ' + fmtDay(when.b) + '. ' + nightsOf() + (nightsOf() === 1 ? ' night.' : ' nights.') : a ? 'Arriving ' + fmtDay(when.a) + '. Now tap the day you leave.' : 'Tap the day you arrive.')
    : (when.month ? fmtMonth(when.month) + ', about ' + when.nights + ' nights.' : 'Tap the month.');
  nextLabel();
}
function drawWho() {
  $('aVal').textContent = party.adults; $('aMinus').disabled = party.adults <= 1; $('aPlus').disabled = party.adults >= 12;
  $('kVal').textContent = party.ages.length; $('kMinus').disabled = !party.ages.length; $('kPlus').disabled = party.ages.length >= 8;
  const box = $('ages'); box.textContent = '';
  party.ages.forEach((age, i) => {
    const l = document.createElement('label'), sel = document.createElement('select');
    l.textContent = 'Kid ' + (i + 1) + ' ';
    ['Age', 'under 1'].concat(Array.from({ length: 17 }, (_, n) => String(n + 1))).forEach((txt, n) => { const o = document.createElement('option'); o.value = n ? txt : ''; o.textContent = txt; sel.append(o); });
    sel.value = age; sel.setAttribute('aria-label', 'Age of kid ' + (i + 1));
    sel.addEventListener('change', () => { party.ages[i] = sel.value; });
    l.append(sel); box.append(l);
  });
}
/* each question plays over a scene they already know: the bed they woke up in, their side of the resort, their room, the last sunset */
const pickAt = key => taken.find(t => t.key === key) || {};
const ASKS = [
  { id: 'sWhen', q: 'When do you want to wake up here?', vo: 'ask_when', clip: () => 'open', amb: 'open' },
  { id: 'sWho', q: "Who's waking up here with you?", vo: 'ask_who', clip: () => pickAt('who').scene, amb: 'bed_day' },
  { id: 'sName', q: 'What name is the room under?', vo: 'ask_name', clip: () => pickAt('room').scene, amb: 'bed_day', input: 'fName' },
  { id: 'sMail', q: 'Where do I send your resorts?', vo: 'ask_mail', clip: () => 't_last', amb: 'bed_day', input: 'fEmail' }
];
let askAt = -1, sending = false;
function nextLabel() {
  if (askAt < 0) return;
  $('aNext').textContent = askAt === 0 && !whenText() ? "I don't know yet" : askAt === ASKS.length - 1 ? 'Send it to Mike' : 'Next';
}
function askShow(n) {
  const a = ASKS[n], panel = $('aPanel');
  askAt = n;
  ASKS.forEach((x, i) => { $(x.id).hidden = i !== n; });
  $('fErr').hidden = true;
  $('asks').classList.toggle('typing', !!a.input); $('asks').hidden = false; end.classList.remove('on');
  panel.style.animation = 'none'; void panel.offsetWidth; panel.style.animation = '';
  $('askTime').textContent = 'For real \u00b7 ' + (n + 1) + ' of ' + ASKS.length; $('askQ').textContent = a.q; $('askHint').hidden = true; $('ask').classList.add('on');
  nextLabel();
  $('mailSaid').textContent = [$('fName').value.trim(), whenText() || 'Dates open', whoText()].filter(Boolean).join(' \u00b7 ');   /* what Mike is about to get, said back to them */
  if (a.input) $(a.input).focus({ preventScroll: true });   /* inside the tap that brought them here, or a phone will not raise its keyboard */
  const clip = a.clip();
  if (clip && IM.urls['v-' + clip]) stay(clip);
  IM.scrim(false); IM.musicStop(1.2); IM.ambStopAll(0.8, a.amb); IM.ambTo(a.amb, 0.5, 0.9);
  IM.say(a.vo, false);
  track('day_ask_' + (n + 1));
}
function asksOff() { askAt = -1; $('asks').hidden = true; $('ask').classList.remove('on'); IM.hush(); }
function backToCard(view) { asksOff(); cut('t_last'); IM.ambStopAll(0.6); show(view); end.classList.add('on'); }

$('send').addEventListener('click', () => {
  if (watching) return walkAgain();
  track('day_form');
  askShow(0);
});
$('wExact').addEventListener('click', () => { when.mode = 'dates'; drawWhen(); });
$('wMonth').addEventListener('click', () => { when.mode = 'month'; drawWhen(); });
$('nMinus').addEventListener('click', () => { when.nights--; drawWhen(); });
$('nPlus').addEventListener('click', () => { when.nights++; drawWhen(); });
$('aMinus').addEventListener('click', () => { party.adults--; drawWho(); });
$('aPlus').addEventListener('click', () => { party.adults++; drawWho(); });
$('kMinus').addEventListener('click', () => { party.ages.pop(); drawWho(); });
$('kPlus').addEventListener('click', () => { party.ages.push(''); drawWho(); });
for (const id of ['fName', 'fEmail']) {
  $(id).addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('aNext').click(); } });
  $(id).addEventListener('input', () => { $('fErr').hidden = true; });
}
$('aBack').addEventListener('click', () => {
  if (sending) return;
  if (askAt > 0) return askShow(askAt - 1);
  backToCard('day');
});
$('aNext').addEventListener('click', async () => {
  if (sending) return;
  const err = $('fErr'), btn = $('aNext'), last = ASKS.length - 1;
  const fail = (id, text) => { err.textContent = text; err.hidden = false; if (id) $(id).focus({ preventScroll: true }); };
  const name = $('fName').value.trim(), email = $('fEmail').value.trim();
  err.hidden = true;
  if (askAt === 2 && !name) return fail('fName', 'Add a name so I know who I am writing to.');
  if (askAt < last) return askShow(askAt + 1);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('fEmail', 'That email looks off. Check it and send again.');
  const same = Number(end.dataset.same);
  const lead = { name, email, when: whenText(), who: whoText(), turns: taken.map(t => ({ time: t.time, pick: t.result })), sentence: $('brief').textContent, sent: new Date().toISOString(),
    link: dayLink(), match: same >= 0 ? 'Came in from a shared day and matched it on ' + same + ' of 7 turns (' + ((SITE && SITE.page) || '') + '?d=' + SHARED + ').' : '' };
  sending = true; btn.disabled = true; btn.textContent = 'Sending';
  let saved = false;
  try { saved = await deliver(lead, () => { btn.textContent = 'One quick check below'; }); } catch (x) { saved = false; }
  sending = false; btn.disabled = false; nextLabel();
  if (SITE && !saved) return fail(null, "That didn't go through. Give it one more try.");
  track('day_sent');
  $('fEmail').blur();
  $('shareNote2').hidden = true;
  $('sentName').textContent = name.split(/\s+/)[0];
  $('sentText').textContent = "I'll write back with the two or three resorts where that's an ordinary day.";
  $('sentNote').hidden = !!SITE;
  $('sentNote').textContent = saved
    ? 'Test page: nothing was emailed. Your answers went into a private list that only you can open. On the site this emails Mike.'
    : 'Test page: this view could not save, so nothing was stored or emailed. On the site this emails Mike.';
  backToCard('sent');
});
drawWhen(); drawWho();
