// Nytka site: a hoop to sew in, the parlour and the contents of the policy.
(() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SIDE = 44, TAU = 2 * Math.PI, RAD = Math.PI / 180;

  const mix = (hex, to, k) => "#" + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + to * k).toString(16).padStart(2, "0")).join("");
  /** One cross: a dark thread below, a light one with a shine above. */
  const stitch = (c, x, y, s, color) => {
    const m = s * .2, line = (x1, y1, x2, y2, w, ink) => { c.lineWidth = w; c.strokeStyle = ink; c.beginPath(); c.moveTo(x + x1, y + y1); c.lineTo(x + x2, y + y2); c.stroke(); };
    c.lineCap = "round";
    line(m, m, s - m, s - m, s * .36, mix(color, 0, .3));
    line(s - m, m, m, s - m, s * .36, color);
    line(s * .7, m, m, s * .7, s * .09, mix(color, 255, .35));
  };

  const box = document.querySelector(".sew");
  if (box && window.PATTERNS) {
    const say = JSON.parse(box.dataset.say), button = box.querySelector("button"), canvas = box.querySelector("canvas"), c = canvas.getContext("2d");
    const rule = box.querySelector(".rule"), status = box.querySelector(".say");
    // Units of the canvas: the hoop holds 21 stitches from its middle to the edge.
    const X = 520, Y = 500, CELL = 15, R = 21.5 * CELL, WOOD = 26, TIP = R - 14, BALL = R + 118, REST = 1140;
    const GAP = 8.4, FLIGHT = .085;
    // How the hoop turns: the angle for a moment, as in the three regions.
    const TURN = [t => 64 * t, t => 150 * Math.sin(t * .62), t => 62 * t + 48 * Math.sin(1.5 * t)], NEEDLES = [9, 10, 11];
    let at = 0, look, rings, sewn, needles, flying, time = 0, last = 0, broken = 0, won = false, settled = 0, running = false, seen = true, awake = !calm;

    const thread = (x, y) => +look.cells[((y % SIDE + SIDE) % SIDE) * SIDE + (x % SIDE + SIDE) % SIDE];
    const load = n => {
      at = n; look = window.PATTERNS[n];
      const all = [];
      for (let y = -21; y <= 21; y++) for (let x = -21; x <= 21; x++) if (thread(x, y) && Math.hypot(x, y) <= 20.6) all.push([x, y, Math.hypot(x, y)]);
      all.sort((a, b) => a[2] - b[2]);
      rings = Array.from({ length: NEEDLES[n] }, (_, i) => all.slice(Math.round(i * all.length / NEEDLES[n]), Math.round((i + 1) * all.length / NEEDLES[n])));
      const [name, text] = say.names[n];
      rule.replaceChildren(Object.assign(document.createElement("strong"), { textContent: name + ". " }), text);
      again(); status.textContent = say.start[matchMedia("(pointer: coarse)").matches ? 0 : 1];
    };
    const again = () => { needles = []; flying = -1; sewn = 0; broken = 0; won = false; settled = 0; time = 0; };
    const ease = k => k * k * (3 - 2 * k);
    /** A finished hoop comes to the nearest quarter of a turn: the pattern is the same there, and meets the one on the window. */
    const angle = () => { const a = TURN[at](time); return a + (Math.round(a / 90) * 90 - a) * ease(Math.min(1, settled)); };
    /** The needle comes from below; on the hoop it is where the bottom is now. */
    const tap = () => {
      if (broken || won || flying >= 0) return;
      awake = true; flying = 0; wake();
    };
    const land = () => {
      const a = ((90 - angle()) % 360 + 360) % 360;
      const hit = needles.find(n => Math.abs((n - a + 540) % 360 - 180) < GAP);
      flying = -1; needles.push(a);
      if (hit !== undefined) { broken = .001; status.textContent = say.snap; return; }
      const left = NEEDLES[at] - needles.length;
      status.textContent = left ? say.left + left : say.won;
      if (!left) won = true;
    };

    const ball = (x, y, color) => {
      c.fillStyle = color; c.beginPath(); c.arc(x, y, 22, 0, TAU); c.fill();
      c.lineWidth = 2.5; c.strokeStyle = mix(color, 255, .3);
      for (const k of [-9, 0, 9]) { c.beginPath(); c.arc(x + k, y - 30, 32, .3 * Math.PI, .7 * Math.PI); c.stroke(); }
    };
    /** A needle standing at the bottom, [d] further from the hoop than when it is in. */
    const needle = (d, color, up = 1) => {
      c.globalAlpha = up; c.lineCap = "round"; c.lineWidth = 7; c.strokeStyle = "#8C8780";
      c.beginPath(); c.moveTo(0, TIP + d); c.lineTo(0, BALL + d); c.stroke();
      c.lineWidth = 2.5; c.strokeStyle = "#E9E5DC"; c.beginPath(); c.moveTo(-1.5, TIP + d + 4); c.lineTo(-1.5, BALL + d); c.stroke();
      ball(0, BALL + d, color); c.globalAlpha = 1;
    };
    const draw = () => {
      const main = look.threads[0], a = angle() * RAD;
      c.clearRect(0, 0, canvas.width, canvas.height);
      c.save(); c.translate(X + (broken && !calm ? Math.sin(broken * 60) * 14 * Math.max(0, 1 - broken * 3) : 0), Y);
      needles.forEach((n, i) => {
        const wrong = broken && i === needles.length - 1;
        c.save(); c.rotate(a + (n - 90) * RAD);
        needle(wrong ? 40 + Math.min(1, broken * 2) * 120 : 0, wrong ? "#6E625A" : main, wrong ? Math.max(0, 1 - broken) : 1);
        c.restore();
      });
      // The hoop over the points of the needles.
      c.save(); c.shadowColor = "#2a222455"; c.shadowBlur = 26; c.shadowOffsetY = 12; c.fillStyle = "#A87643"; c.beginPath(); c.arc(0, 0, R + WOOD, 0, TAU); c.fill(); c.restore();
      for (const [r, w, ink] of [[R + WOOD / 2, WOOD - 4, "#D9AF76"], [R + WOOD * .7, 3, "#F0D3A4"], [R + 2, 4, "#8F6235"]]) { c.lineWidth = w; c.strokeStyle = ink; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); }
      c.fillStyle = mix(look.cloth, 255, .35); c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
      c.rotate(a);
      // The screw turns with the hoop, so an empty one is seen to turn as well.
      c.fillStyle = "#B08D4A"; c.fillRect(-15, -R - WOOD - 12, 30, 22);
      sewn = calm ? needles.length - (broken ? 1 : 0) : Math.min(needles.length - (broken ? 1 : 0), sewn);
      rings.forEach((ring, i) => {
        const part = Math.max(0, Math.min(1, sewn - i)), n = Math.round(part * ring.length);
        ring.forEach(([x, y], k) => {
          if (k < n) stitch(c, (x - .5) * CELL, (y - .5) * CELL, CELL, look.threads[thread(x, y) - 1]);
          else { c.fillStyle = "#8a6a3a30"; c.fillRect(x * CELL - 2, y * CELL - 2, 4, 4); }
        });
      });
      c.restore();
      if (!broken && !won && needles.length < NEEDLES[at]) {
        const left = NEEDLES[at] - needles.length;
        c.save(); c.translate(X, Y);
        const wait = REST - Y - BALL;
        needle(flying < 0 ? wait : wait * (1 - Math.min(1, flying / FLIGHT)), main);
        c.restore();
        c.fillStyle = "#2A2224"; c.font = '700 44px Book, "Noto Serif", Georgia, serif'; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(left, X + 42, REST);
      }
    };
    const frame = now => {
      const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
      if (awake && !broken && !won) time += dt;
      if (flying >= 0 && (flying += dt) >= FLIGHT) land();
      if (won) settled += dt * 1.8;
      sewn += dt * 3.2;
      if (broken && (broken += dt) > 1.3) again();
      draw();
      if (won && settled >= 1 && sewn >= NEEDLES[at]) { running = false; cover(); return; }
      running = seen && (awake || flying >= 0);
      if (running) requestAnimationFrame(frame);
    };
    const wake = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };

    /** The pattern spreads from the hoop over the whole window, cross by cross. */
    const cover = () => {
      const all = document.createElement("dialog"), sheet = document.createElement("canvas"), panel = document.createElement("div"), next = document.createElement("button");
      all.className = "cloth"; all.setAttribute("aria-label", say.won);
      next.type = "button"; next.className = "patch red"; next.textContent = say.next; panel.append(say.won, next); all.append(sheet, panel); document.body.append(all);
      const px = Math.min(2, devicePixelRatio || 1), r = canvas.getBoundingClientRect(), k = r.width / canvas.width * px;
      const w = sheet.width = Math.round(innerWidth * px), h = sheet.height = Math.round(innerHeight * px), s = Math.max(6, Math.round(CELL * k));
      const mx = Math.round((r.left * px) + X * k - s / 2), my = Math.round((r.top * px) + Y * k - s / 2);
      const tile = document.createElement("canvas"), t = tile.getContext("2d"), g = sheet.getContext("2d");
      tile.width = tile.height = SIDE * s; t.fillStyle = look.cloth; t.fillRect(0, 0, tile.width, tile.height);
      for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) if (thread(x, y)) stitch(t, x * s, y * s, s, look.threads[thread(x, y) - 1]);
      const cells = [];
      for (let y = -Math.ceil(my / s); my + y * s < h; y++) for (let x = -Math.ceil(mx / s); mx + x * s < w; x++) cells.push([x, y, Math.hypot(x, y) + Math.random() * 5]);
      cells.sort((a, b) => a[2] - b[2]);
      const far = cells.at(-1)[2], begin = performance.now(), time = calm ? 1 : 2600;
      let done = 0;
      const spread = now => {
        const part = Math.min(1, Math.max(0, now - begin) / time), front = far * part ** 1.5;
        for (; done < cells.length && (cells[done][2] <= front || part === 1); done++) {
          const [x, y] = cells[done];
          g.drawImage(tile, (x % SIDE + SIDE) % SIDE * s, (y % SIDE + SIDE) % SIDE * s, s, s, mx + x * s, my + y * s, s, s);
        }
        if (part < 1) requestAnimationFrame(spread); else { all.classList.add("done"); next.focus({ preventScroll: true }); }
      };
      all.addEventListener("close", () => { all.remove(); load((at + 1) % window.PATTERNS.length); draw(); if (awake) wake(); button.focus({ preventScroll: true }); });
      next.addEventListener("click", () => all.close());
      all.showModal(); requestAnimationFrame(spread);
    };

    button.addEventListener("pointerdown", e => { if (e.button === 0) tap(); });
    button.addEventListener("keydown", e => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); tap(); } });
    // Screen readers send a click without a pointer.
    button.addEventListener("click", e => { if (e.detail === 0) tap(); });
    new IntersectionObserver(list => { seen = list[0].isIntersecting; if (seen && awake && !won) wake(); }).observe(canvas);
    load(0); draw();
    document.fonts?.ready.then(draw);
  }

  // The parlour: another season or another light comes over the picture that is there.
  const room = document.querySelector(".room");
  if (room) {
    const view = room.querySelector(".view"), seasons = [...room.querySelectorAll("[data-season]")], candle = room.querySelector("[data-light]");
    let season = "winter", night = false, turn = 0;
    const show = () => {
      const old = view.lastElementChild, next = new Image(720, 1267), mine = ++turn;
      next.alt = old.alt; next.src = `${room.dataset.room}${season}_${night ? "night" : "day"}.webp`;
      next.decode().then(() => {
        if (mine !== turn) return;
        view.append(next);
        setTimeout(() => { while (view.firstElementChild !== next && next.parentNode) view.firstElementChild.remove(); }, 750);
      }, () => {});
    };
    seasons.forEach(b => b.addEventListener("click", () => { season = b.dataset.season; seasons.forEach(o => o.setAttribute("aria-pressed", o === b)); show(); }));
    candle.addEventListener("click", () => { night = !night; candle.textContent = night ? candle.dataset.out : candle.dataset.light; show(); });
  }

  // Contents of the policy: mark the section being read.
  const links = new Map([...document.querySelectorAll(".toc a")].map(a => [a.hash.slice(1), a]));
  if (links.size) {
    const toc = document.querySelector(".toc details"), narrow = matchMedia("(max-width: 920px)"), fold = () => { toc.open = !narrow.matches; };
    fold(); narrow.addEventListener("change", fold);
    const mark = () => {
      const h = innerHeight, below = document.documentElement.scrollHeight - h - scrollY;
      // The reading line is near the top, and slides down on the last screen, so the short last sections get their turn.
      const line = h * (.2 + .8 * Math.max(0, 1 - below / (h * .8)));
      let now = links.keys().next().value;
      links.forEach((a, id) => { if (document.getElementById(id).getBoundingClientRect().top <= line) now = id; });
      links.forEach((a, id) => id === now ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
    };
    addEventListener("scroll", mark, { passive: true }); addEventListener("resize", mark); mark();
  }
})();
