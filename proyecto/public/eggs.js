/* ============================================================
   MERCADO CENTRAL — eggs.js 🥚
   Easter eggs. Si estás leyendo esto: shhh, no le digas a nadie.
   ============================================================ */
(() => {
  "use strict";

  const EGGS = {
    konami:  { name: "Modo Aguacate Turbo", hint: "↑↑↓↓←→←→BA" },
    cart:    { name: "Rápido y Abarrotes", hint: "Haz clic 7 veces en el logo" },
    matrix:  { name: "Despertaste en el Mercado", hint: "Escribe «matrix»" },
    pollo:   { name: "El pollo cruzó el mercado", hint: "Escribe «pollo»" },
    roll:    { name: "Do a Barrel Roll", hint: "Escribe «barrelroll»" },
    disco:   { name: "Fiebre del Sábado en el Tianguis", hint: "Triple clic en tu avatar" }
  };
  const KEY = "mc-eggs";
  const found = new Set(JSON.parse(localStorage.getItem(KEY) || "[]"));

  /* ── Capa de efectos ─────────────────────────────────────── */
  const layer = document.createElement("div");
  layer.className = "egg-layer";
  document.addEventListener("DOMContentLoaded", () => document.body.appendChild(layer));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const after = (ms, fn) => setTimeout(fn, ms);

  /* ── Sonido chiptune (WebAudio, sin archivos) ────────────── */
  let ctx;
  function beep(freq, start, dur, type = "square", vol = 0.06) {
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, ctx.currentTime + start);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + start); o.stop(ctx.currentTime + start + dur + 0.02);
    } catch { /* sin audio, sin drama */ }
  }
  const fanfare = () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => beep(f, i * 0.11, i === 5 ? 0.5 : 0.12));
  const powerUp = () => [262, 330, 392, 523, 659, 784, 1047, 1319].forEach((f, i) => beep(f, i * 0.05, 0.08, "square", 0.05));

  /* ── Efectos reutilizables ───────────────────────────────── */
  function rain(emojis, count = 90, { dur = [2.5, 5], size = [22, 46] } = {}) {
    for (let i = 0; i < count; i++) {
      const s = document.createElement("span");
      s.className = "egg-drop";
      s.textContent = pick(emojis);
      s.style.left = `${rnd(-2, 100)}vw`;
      s.style.fontSize = `${rnd(...size)}px`;
      s.style.setProperty("--rot", `${rnd(-720, 720)}deg`);
      s.style.setProperty("--drift", `${rnd(-120, 120)}px`);
      s.style.animationDuration = `${rnd(...dur)}s`;
      s.style.animationDelay = `${rnd(0, 1.2)}s`;
      layer.appendChild(s);
      s.addEventListener("animationend", () => s.remove());
    }
  }

  function banner(title, sub = "", cls = "") {
    const b = document.createElement("div");
    b.className = `egg-banner ${cls}`;
    b.innerHTML = `<div class="egg-banner-title">${title}</div>${sub ? `<div class="egg-banner-sub">${sub}</div>` : ""}`;
    layer.appendChild(b);
    after(3200, () => { b.classList.add("out"); after(500, () => b.remove()); });
  }

  function shake(ms = 600) {
    document.body.classList.add("egg-shake");
    after(ms, () => document.body.classList.remove("egg-shake"));
  }

  function achievement(id) {
    const first = !found.has(id);
    found.add(id);
    localStorage.setItem(KEY, JSON.stringify([...found]));
    updateCounter();
    if (!first) return;
    const total = Object.keys(EGGS).length;
    const a = document.createElement("div");
    a.className = "egg-achievement";
    a.innerHTML = `<div class="egg-trophy">🏆</div><div><small>Logro desbloqueado · ${found.size}/${total}</small><b>${EGGS[id].name}</b></div>`;
    layer.appendChild(a);
    after(4200, () => { a.classList.add("out"); after(500, () => a.remove()); });
    if (found.size === total) after(4600, legend);
  }

  function legend() {
    fanfare(); after(700, fanfare);
    rain(["👑", "🏆", "✨", "🥇", "💎", "🥑", "🌮"], 160, { dur: [3, 6] });
    banner("👑 LEYENDA DEL MERCADO 👑", "Encontraste todos los secretos. El tianguis entero se inclina ante ti.", "gold");
  }

  function updateCounter() {
    const el = document.getElementById("eggCounter");
    if (!el) return;
    const total = Object.keys(EGGS).length;
    el.textContent = `🥚 ${found.size}/${total}`;
    el.title = found.size === total ? "¡Leyenda del Mercado!" : "Secretos encontrados… ¿quedan más?";
    el.classList.toggle("complete", found.size === total);
  }

  /* ════════════════════ LOS HUEVOS ════════════════════ */

  // 1. Código Konami → Modo Aguacate Turbo
  function konami() {
    powerUp(); shake(800);
    document.documentElement.classList.add("egg-turbo");
    rain(["🥑", "🍅", "🌶️", "🌽", "🥭", "🍉", "🌮", "🧅", "🍋"], 140);
    banner("🥑 MODO AGUACATE TURBO 🥑", "+30 vidas · guacamole infinito · precios en modo arcade");
    after(9000, () => document.documentElement.classList.remove("egg-turbo"));
    achievement("konami");
  }

  // 2. Logo ×7 → carrito con nitro cruzando la pantalla
  function cartRace() {
    const car = document.createElement("div");
    car.className = "egg-cart";
    car.innerHTML = `<span class="egg-cart-body">🛒</span><span class="egg-flame">🔥</span>`;
    layer.appendChild(car);
    [196, 0, 262, 0, 330, 392].forEach((f, i) => f && beep(f, i * 0.07, 0.25, "sawtooth", 0.04));
    let t = 0;
    const trail = setInterval(() => {
      const r = car.getBoundingClientRect();
      const p = document.createElement("span");
      p.className = "egg-smoke"; p.textContent = pick(["💨", "✨", "💵", "🍅"]);
      p.style.left = `${r.left}px`; p.style.top = `${r.top + rnd(10, 60)}px`;
      layer.appendChild(p); after(900, () => p.remove());
      if ((t += 60) > 2200) clearInterval(trail);
    }, 60);
    after(2400, () => { car.remove(); shake(400); banner("🏁 RÁPIDO Y ABARROTES 🏁", "0 a 100 en 3 pasillos. Sin frenos. Sin ticket."); });
    achievement("cart");
  }

  // 3. «matrix» → lluvia de código del mercado
  function matrix() {
    const c = document.createElement("canvas");
    c.className = "egg-matrix";
    layer.appendChild(c);
    const g = c.getContext("2d");
    const resize = () => { c.width = innerWidth; c.height = innerHeight; };
    resize();
    const chars = "MERCADO$0123456789アイウエオカキクケコ🥑🍅🌽".split("");
    const fs = 18, cols = Math.ceil(c.width / fs);
    const y = Array.from({ length: cols }, () => rnd(-40, 0));
    const id = setInterval(() => {
      g.fillStyle = "rgba(0, 10, 4, .12)"; g.fillRect(0, 0, c.width, c.height);
      g.font = `${fs}px JetBrains Mono, monospace`;
      y.forEach((v, i) => {
        g.fillStyle = Math.random() > .975 ? "#e8ffe8" : "#32d583";
        g.fillText(pick(chars), i * fs, v * fs);
        y[i] = v * fs > c.height && Math.random() > .975 ? 0 : v + 1;
      });
    }, 45);
    banner("<span class='mono'>Despierta, cajero…</span>", "La Matrix te tiene. Sigue al aguacate blanco. 🥑🐇", "matrix");
    after(7000, () => { c.classList.add("out"); after(800, () => { clearInterval(id); c.remove(); }); });
    achievement("matrix");
  }

  // 4. «pollo» → el pollo cruza el mercado
  function pollo() {
    const p = document.createElement("div");
    p.className = "egg-pollo";
    p.innerHTML = `<div class="egg-bubble">${pick([
      "¿Por qué crucé el mercado? ¡Porque la pechuga estaba en oferta! 😱",
      "¡No soy producto, soy CLIENTE! 🐔",
      "Me voy antes de que me pongan precio por kilo 🏃",
      "Revisé el inventario: yo NO tengo fecha de caducidad 😤"
    ])}</div><span class="egg-pollo-body">🐔</span>`;
    layer.appendChild(p);
    [880, 990, 880, 1175].forEach((f, i) => beep(f, i * 0.09, 0.08, "triangle", 0.07));
    after(6200, () => p.remove());
    for (let i = 0; i < 14; i++) after(300 + i * 380, () => {
      const f = document.createElement("span");
      f.className = "egg-feather"; f.textContent = "🪶";
      f.style.left = `${8 + i * 6.5}vw`;
      layer.appendChild(f); after(1600, () => f.remove());
    });
    achievement("pollo");
  }

  // 5. «barrelroll» → la página da una vuelta completa
  function barrelRoll() {
    document.body.classList.remove("egg-roll"); void document.body.offsetWidth;
    document.body.classList.add("egg-roll");
    [400, 500, 600, 800].forEach((f, i) => beep(f, i * 0.12, 0.15, "triangle", 0.06));
    after(1300, () => { document.body.classList.remove("egg-roll"); banner("✈️ ¡BARREL ROLL!", "Inventario reacomodado por la fuerza G."); });
    achievement("roll");
  }

  // 6. Triple clic en el avatar → disco tianguis
  function disco() {
    if (document.documentElement.classList.contains("egg-disco")) return;
    document.documentElement.classList.add("egg-disco");
    const ball = document.createElement("div");
    ball.className = "egg-ball"; ball.textContent = "🪩";
    layer.appendChild(ball);
    const lights = document.createElement("div");
    lights.className = "egg-lights";
    layer.appendChild(lights);
    const notes = [262, 330, 392, 330, 294, 349, 440, 349];
    for (let bar = 0; bar < 4; bar++) notes.forEach((f, i) => { beep(f, bar * 1.6 + i * 0.2, 0.16, "square", 0.04); if (i % 2 === 0) beep(60, bar * 1.6 + i * 0.2, 0.1, "sine", 0.2); });
    rain(["🕺", "💃", "🎶", "✨", "🪩", "🌈"], 60, { dur: [3, 6] });
    banner("🪩 FIEBRE DEL SÁBADO EN EL TIANGUIS 🪩", "Las básculas bailan. Los jitomates hacen la ola.");
    after(7000, () => { document.documentElement.classList.remove("egg-disco"); ball.classList.add("out"); lights.remove(); after(700, () => ball.remove()); });
    achievement("disco");
  }

  /* ════════════════════ DISPARADORES ════════════════════ */
  const KONAMI = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];
  let kIdx = 0, typed = "";
  const WORDS = { matrix, pollo, barrelroll: barrelRoll };

  document.addEventListener("keydown", e => {
    const k = e.key.toLowerCase();
    kIdx = k === KONAMI[kIdx] ? kIdx + 1 : (k === KONAMI[0] ? 1 : 0);
    if (kIdx === KONAMI.length) { kIdx = 0; konami(); return; }
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
    if (k.length !== 1) return;
    typed = (typed + k).slice(-12);
    for (const [w, fn] of Object.entries(WORDS)) if (typed.endsWith(w)) { typed = ""; fn(); }
  });

  let logoClicks = 0, logoTimer;
  let avatarClicks = 0, avatarTimer;
  document.addEventListener("click", e => {
    if (e.target.closest(".logo")) {
      clearTimeout(logoTimer);
      logoTimer = setTimeout(() => (logoClicks = 0), 1500);
      if (++logoClicks === 7) { logoClicks = 0; cartRace(); }
    }
    if (e.target.closest("#userAvatar")) {
      clearTimeout(avatarTimer);
      avatarTimer = setTimeout(() => (avatarClicks = 0), 600);
      if (++avatarClicks === 3) { avatarClicks = 0; disco(); }
    }
    if (e.target.closest("#eggCounter")) {
      const pending = Object.entries(EGGS).filter(([id]) => !found.has(id));
      if (!pending.length) return legend();
      const [, egg] = pick(pending);
      banner("🥚 Pista secreta", egg.hint, "hint");
    }
  });

  document.addEventListener("DOMContentLoaded", updateCounter);

  /* Para los curiosos que abren la consola 👀 */
  console.log(`%c
   ███╗   ███╗ ██████╗
   ████╗ ████║██╔════╝   MERCADO CENTRAL v5
   ██╔████╔██║██║        Hecho con 🥑, café y MySQL
   ██║╚██╔╝██║██║
   ██║ ╚═╝ ██║╚██████╗   Hay ${Object.keys(EGGS).length} secretos escondidos.
   ╚═╝     ╚═╝ ╚═════╝   Pista: los gamers de los 80 saben uno. 🎮
`, "color:#32d583;font-family:monospace;font-weight:bold");
  window.mercado = { secretos: () => `Llevas ${found.size}/${Object.keys(EGGS).length}. ¿Ya probaste escribir el nombre de cierto animal de granja? 🐔` };
})();
