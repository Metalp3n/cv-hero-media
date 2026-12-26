/* Shared engine for the immersive prototypes: stage layout, media loading, sound, the film layer and the two-pane choice.
   Each version (day.js, walk.js, match.js) drives it through the IM object. */
const IM = (() => {
  const $ = id => document.getElementById(id);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = $('stage');

  // The stage layers this engine drives (film, panes, question card, captions, time card, header) are static markup:
  // build.py writes layers.html and header.html into each version's page.

  const film = $('film'), fa = $('fa'), fb = $('fb'), backdrop = $('backdrop');
  const panes = { a: $('paneA'), b: $('paneB') };
  const ask = $('ask'), caption = $('caption'), stamp = $('stamp'), scrim = $('scrim'), card = $('card');
  const api = { $, sleep, reduced, stage, panes, film, lines: {}, framing: {}, urls: {}, buffers: {}, started: false };

  /* ---------- layout ---------- */
  function layout() {
    const w = stage.clientWidth, h = stage.clientHeight;
    const side = w / h >= 0.8;
    const pw = side ? Math.min(w, Math.round(Math.max(h * 9 / 16, Math.min(w * 0.5, h * 0.8)))) : w;
    stage.style.setProperty('--pw', pw + 'px');
    stage.style.setProperty('--pl', Math.round((w - pw) / 2) + 'px');
    stage.dataset.split = side ? 'side' : 'stack';
    stage.dataset.wide = w - pw > 40 ? '1' : '0';
  }
  addEventListener('resize', layout);
  layout();

  /* ---------- media: everything is fetched whole, so playback never stalls mid-scene ---------- */
  const jobs = {}, queue = [];
  let running = 0, actx = null, master = null, ambBus = null, voBus = null;
  try {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    master = actx.createGain(); master.connect(actx.destination);
    ambBus = actx.createGain(); ambBus.connect(master);
    voBus = actx.createGain(); voBus.connect(master);
  } catch (e) { actx = null; }
  function pump() {
    while (running < 3 && queue.length) {
      const job = queue.shift(); running++;
      job().finally(() => { running--; pump(); });
    }
  }
  /* a second address holding the same files (the previous pinned build). The CDN now and then refuses a file at one address for good
     ("package size exceeded"), and serves the same file at the other. */
  const alt = window.CV_DAY_ALT || '';
  function load(key, path, audio) {
    if (jobs[key]) return jobs[key];
    jobs[key] = new Promise(resolve => {
      queue.push(async () => {
        /* three tries: a phone signal drops, and a CDN can refuse one file of a burst the first time it is asked for it */
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            const res = await fetch(attempt === 1 && alt ? alt + path : path);
            if (!res.ok) throw new Error(path);
            if (audio) {
              const raw = await res.arrayBuffer();
              if (actx) api.buffers[key] = await new Promise((ok, no) => actx.decodeAudioData(raw, ok, no));
            } else {
              api.urls[key] = URL.createObjectURL(await res.blob());
            }
            break;
          } catch (e) { await new Promise(r => setTimeout(r, 500 * (attempt + 1))); /* after the last try: a missing sound or picture never stops the experience */ }
        }
        resolve();
      });
      pump();
    });
    return jobs[key];
  }
  api.load = load;
  api.clip = c => Promise.all([load('v-' + c, 'media/' + c + '.mp4'), load('p-' + c, 'media/' + c + '.jpg'), load('s-' + c, 'media/amb-' + c + '.mp3', true)]);
  api.shot = c => load('v-' + c, 'media/' + c + '.mp4');
  api.still = (key, file) => load('p-' + key, 'media/' + file);
  api.voice = v => load('vo-' + v, 'media/vo-' + v + '.mp3', true);
  api.sound = (key, file) => load(key, 'media/' + file, true);

  /* ---------- sound ---------- */
  let muted = false;
  api.unlock = primeClip => {
    api.started = true;
    if (primeClip && api.urls['v-' + primeClip]) {
      /* only the film and the two panes: any other video on the stage (Mike's hello on the cover) is not the engine's to load or play */
      for (const v of stage.querySelectorAll('.film video, .pane video')) { v.src = api.urls['v-' + primeClip]; v.dataset.clip = primeClip; const p = v.play(); if (p && p.catch) p.catch(() => {}); }
    }
    if (!actx) return;
    try { actx.resume(); } catch (e) {}
    // A playing media element keeps iPhones on the silent switch from muting Web Audio.
    try {
      const n = 4000, wav = new DataView(new ArrayBuffer(44 + n));
      const put = (o, s) => [...s].forEach((c, i) => wav.setUint8(o + i, c.charCodeAt(0)));
      put(0, 'RIFF'); wav.setUint32(4, 36 + n, true); put(8, 'WAVEfmt '); wav.setUint32(16, 16, true); wav.setUint16(20, 1, true); wav.setUint16(22, 1, true);
      wav.setUint32(24, 8000, true); wav.setUint32(28, 8000, true); wav.setUint16(32, 1, true); wav.setUint16(34, 8, true); put(36, 'data'); wav.setUint32(40, n, true);
      for (let i = 0; i < n; i++) wav.setUint8(44 + i, 128);
      const el = new Audio(URL.createObjectURL(new Blob([wav], { type: 'audio/wav' })));
      el.loop = true; el.play().catch(() => {});
    } catch (e) {}
  };
  function ramp(param, to, secs) {
    const t = actx.currentTime;
    param.cancelScheduledValues(t); param.setValueAtTime(param.value, t); param.linearRampToValueAtTime(to, t + Math.max(secs, 0.02));
  }
  const ambient = {};
  function ambStart(clip, once) {
    if (!actx || ambient[clip] || !api.buffers['s-' + clip]) return;
    const buf = api.buffers['s-' + clip], bus = actx.createGain(), fade = Math.min(0.9, buf.duration / 4);
    bus.gain.value = 0; bus.connect(ambBus);
    const ch = { bus, nodes: [], timer: 0, dead: false };
    let at = actx.currentTime + 0.03;
    (function next() {
      if (ch.dead) return;
      const src = actx.createBufferSource(), g = actx.createGain();
      src.buffer = buf;
      g.gain.setValueAtTime(once ? 1 : 0, at); g.gain.linearRampToValueAtTime(1, at + fade);
      g.gain.setValueAtTime(1, at + buf.duration - fade); g.gain.linearRampToValueAtTime(once ? 0.6 : 0, at + buf.duration);
      src.connect(g); g.connect(bus); src.start(at); ch.nodes.push(src);
      if (ch.nodes.length > 4) ch.nodes.shift();
      if (once) return;
      at += buf.duration - fade;
      ch.timer = setTimeout(next, Math.max(200, (at - actx.currentTime - 0.6) * 1000));
    })();
    ambient[clip] = ch;
  }
  api.ambTo = (clip, level, secs, once) => {
    if (!actx) return;
    ambStart(clip, once);
    if (ambient[clip]) ramp(ambient[clip].bus.gain, level, secs);
  };
  api.ambStop = (clip, secs) => {
    const ch = ambient[clip];
    if (!ch) return;
    delete ambient[clip];
    ramp(ch.bus.gain, 0, secs); ch.dead = true; clearTimeout(ch.timer);
    setTimeout(() => ch.nodes.forEach(n => { try { n.stop(); } catch (e) {} }), secs * 1000 + 120);
  };
  api.ambStopAll = (secs, except) => Object.keys(ambient).forEach(c => { if (c !== except) api.ambStop(c, secs); });
  api.ambient = ambient;

  let speaking = null;
  api.hush = () => {
    if (!speaking) return;
    const s = speaking; speaking = null;
    try { ramp(s.gain.gain, 0, 0.18); setTimeout(() => { try { s.src.stop(); } catch (e) {} }, 240); } catch (e) {}
    clearTimeout(s.timer); s.done();
    if (actx) ramp(ambBus.gain, 1, 0.5);
  };
  api.say = (key, withCaption) => {
    api.hush();
    const buf = api.buffers['vo-' + key], text = api.lines[key] || '';
    const secs = buf ? buf.duration : Math.max(1.4, text.length * 0.062);
    if (withCaption && text) { caption.textContent = text; caption.classList.add('on'); scrim.classList.add('on'); }
    return new Promise(done => {
      const me = { done, timer: 0, src: null, gain: null };
      if (buf && actx) {
        me.src = actx.createBufferSource(); me.gain = actx.createGain();
        me.src.buffer = buf; me.src.connect(me.gain); me.gain.connect(voBus); me.src.start();
        ramp(ambBus.gain, 0.5, 0.3);
      }
      me.timer = setTimeout(() => {
        if (speaking === me) { speaking = null; if (actx) ramp(ambBus.gain, 1, 0.7); }
        done();
      }, secs * 1000 + 150);
      if (me.src) speaking = me;
    });
  };

  let music = null;
  api.musicStop = secs => {
    if (!music) return;
    const m = music; music = null;
    ramp(m.gain.gain, 0, secs); setTimeout(() => { try { m.src.stop(); } catch (e) {} }, secs * 1000 + 120);
  };
  api.musicStart = (key, level, loop) => {
    api.musicStop(0.05);
    if (!actx || !api.buffers[key]) return;
    const src = actx.createBufferSource(), gain = actx.createGain();
    src.buffer = api.buffers[key]; src.loop = !!loop; gain.gain.value = 0; src.connect(gain); gain.connect(master); src.start();
    ramp(gain.gain, level == null ? 0.85 : level, 0.15); music = { src, gain };
  };
  api.musicTo = (level, secs) => { if (music) ramp(music.gain.gain, level, secs); };

  // tiny synthesized interface sounds, so a tap or a match has a feel without another file
  api.blip = kind => {
    if (!actx) return;
    const t = actx.currentTime, shape = { tick: [880, 880, 0.07], yes: [660, 990, 0.22], no: [240, 150, 0.26], win: [520, 1040, 0.5] }[kind] || [440, 440, 0.1];
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = kind === 'no' ? 'triangle' : 'sine';
    o.frequency.setValueAtTime(shape[0], t); o.frequency.exponentialRampToValueAtTime(shape[1], t + shape[2] * 0.7);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + shape[2]);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + shape[2] + 0.05);
  };

  // a soft camera shutter: two short bursts of filtered noise
  api.snap = () => {
    if (!actx) return;
    const t = actx.currentTime, len = Math.floor(actx.sampleRate * 0.05), buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    for (const at of [0, 0.085]) {
      const src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
      src.buffer = buf; f.type = 'bandpass'; f.frequency.value = at ? 2600 : 3800; f.Q.value = 0.8; g.gain.value = at ? 0.2 : 0.14;
      src.connect(f); f.connect(g); g.connect(master); src.start(t + at);
    }
  };

  $('sound').addEventListener('click', () => {
    muted = !muted;
    $('sound').setAttribute('aria-pressed', String(!muted));
    $('soundLabel').textContent = muted ? 'Sound off' : 'Sound on';
    if (actx) { try { actx.resume(); } catch (e) {} ramp(master.gain, muted ? 0 : 1, 0.25); }
  });
  document.addEventListener('visibilitychange', () => {
    if (!actx || !api.started) return;
    try { document.hidden ? actx.suspend() : actx.resume(); } catch (e) {}
  });

  /* ---------- picture ---------- */
  api.backdrop = clip => {
    if (api.urls['p-' + clip]) backdrop.style.backgroundImage = 'url(' + api.urls['p-' + clip] + ')';
    backdrop.classList.add('on');
  };
  function point(video, clip) {
    const src = api.urls['v-' + clip];
    if (!src) return false;
    if (video.dataset.clip !== clip) { video.src = src; video.dataset.clip = clip; video.style.objectPosition = api.framing[clip] || '50% 50%'; }
    return true;
  }
  async function playInto(video, clip, loop) {
    if (!point(video, clip)) return;
    video.loop = loop !== false;
    try { video.currentTime = 0; } catch (e) {}
    try { await video.play(); } catch (e) {}
  }
  api.playInto = playInto;
  let front = fb;
  api.filmPrep = clip => { point(front === fa ? fb : fa, clip); };
  api.filmCut = async (clip, loop) => {
    const next = front === fa ? fb : fa, prev = front;
    await playInto(next, clip, loop);
    next.classList.add('on'); prev.classList.remove('on');
    front = next; film.classList.add('on'); api.backdrop(clip);
    setTimeout(() => { if (front !== prev) prev.pause(); }, 600);
    return next;
  };
  api.filmOff = () => film.classList.remove('on');
  api.ended = (video, capMs) => new Promise(done => {
    let finished = false;
    const end = () => { if (!finished) { finished = true; video.removeEventListener('ended', end); done(); } };
    video.addEventListener('ended', end);
    setTimeout(end, capMs || 9000);
  });

  api.stamp = text => { if (text) { stamp.textContent = text; stamp.classList.add('on'); } else stamp.classList.remove('on'); };
  api.captionOff = () => caption.classList.remove('on');
  api.caption = text => { caption.textContent = text; caption.classList.add('on'); scrim.classList.add('on'); };
  api.scrim = on => scrim.classList.toggle('on', !!on);
  api.card = async (text, o) => {
    o = o || {};
    $('cardBig').textContent = text; $('cardSub').textContent = o.sub || '';
    $('sun').hidden = o.sun == null;
    if (o.sun != null) {
      $('sunDot').style.left = o.sun;
      card.querySelectorAll('.sun span').forEach((s, i) => s.classList.toggle('now', o.period === 'all' || i === o.period));
    }
    card.classList.add('on');
    await sleep(reduced ? 50 : 750);
  };
  api.cardOff = () => card.classList.remove('on');

  /* ---------- runs: a new run cancels whatever the last one was waiting on ---------- */
  let run = 0, cancelChoice = null;
  api.newRun = () => { if (cancelChoice) cancelChoice(); return ++run; };
  api.live = id => id === run;

  api.panesOff = () => {
    for (const k of ['a', 'b']) { panes[k].classList.add('gone'); panes[k].querySelector('video').pause(); }
  };
  api.reset = () => {
    api.hush(); api.ambStopAll(0.3); api.musicStop(0.3); api.captionOff(); api.stamp(null); api.cardOff();
    scrim.classList.remove('on'); ask.classList.remove('on'); film.classList.remove('cut');
    $('reelbar').classList.remove('on'); $('reelcap').classList.remove('on');
    for (const k of ['a', 'b']) { panes[k].classList.remove('win', 'lose', 'lit', 'dim', 'quick'); panes[k].classList.add('off', 'gone'); panes[k].querySelector('video').pause(); }
  };

  /* ---------- the two-pane choice: two living scenes trade the spotlight, a tap picks one and it opens to full screen ----------
     m = { time, q, hint, vo, quick, a: { clip, tag }, b: { clip, tag } }  ->  'a' | 'b' | null (cancelled) */
  api.choose = async (m, id) => {
    const vids = { a: panes.a.querySelector('video'), b: panes.b.querySelector('video') };
    for (const k of ['a', 'b']) {
      const p = panes[k];
      p.classList.remove('win', 'lose', 'lit', 'dim'); p.classList.toggle('quick', !!m.quick); p.classList.add('off'); p.classList.remove('gone');
      p.querySelector('.tag').textContent = m[k].tag;
      p.setAttribute('aria-label', m[k].tag);
      p.disabled = false;
      await playInto(vids[k], m[k].clip, true);
    }
    if (!api.live(id)) return null;
    $('askTime').textContent = m.time || ''; $('askQ').textContent = m.q; $('askHint').textContent = m.hint || ''; $('askHint').hidden = !m.hint;
    void panes.a.offsetWidth;
    panes.a.classList.remove('off'); panes.b.classList.remove('off');
    api.stamp(null); api.captionOff(); scrim.classList.remove('on');
    await sleep(reduced ? 50 : (m.quick ? 260 : 500));
    ask.classList.add('on');
    if (m.vo) api.say(m.vo, false);

    let lit = 'a', hovering = false;
    const light = k => {
      lit = k;
      for (const x of ['a', 'b']) { panes[x].classList.toggle('lit', x === k); panes[x].classList.toggle('dim', x !== k); }
      api.ambTo(m[k].clip, 0.9, 0.9); api.ambTo(m[k === 'a' ? 'b' : 'a'].clip, 0.08, 0.9);
    };
    light('a');
    const swing = setInterval(() => { if (!hovering) light(lit === 'a' ? 'b' : 'a'); }, m.quick ? 2200 : 3400);
    const enter = { a: () => { hovering = true; light('a'); }, b: () => { hovering = true; light('b'); } };
    const leave = () => { hovering = false; };
    const hoverable = matchMedia('(hover: hover)').matches;
    if (hoverable) for (const k of ['a', 'b']) { panes[k].addEventListener('mouseenter', enter[k]); panes[k].addEventListener('mouseleave', leave); }

    const pick = await new Promise(resolve => {
      panes.a.onclick = () => resolve('a'); panes.b.onclick = () => resolve('b');
      cancelChoice = () => resolve(null);
    });
    clearInterval(swing);
    panes.a.onclick = panes.b.onclick = null; cancelChoice = null;
    if (hoverable) for (const k of ['a', 'b']) { panes[k].removeEventListener('mouseenter', enter[k]); panes[k].removeEventListener('mouseleave', leave); }
    if (!pick || !api.live(id)) return null;

    const other = pick === 'a' ? 'b' : 'a';
    api.hush(); ask.classList.remove('on');
    panes[pick].classList.remove('dim', 'lit'); panes[pick].classList.add('win');
    panes[other].classList.add('lose');
    panes.a.disabled = panes.b.disabled = true;
    api.ambTo(m[pick].clip, 1, 0.8); api.ambStop(m[other].clip, 0.8);
    api.backdrop(m[pick].clip); film.classList.remove('on');
    await sleep(reduced ? 80 : (m.quick ? 480 : 900));
    if (!api.live(id)) return null;
    vids[other].pause();
    return pick;
  };

  return api;
})();
