(() => {
  "use strict";
  const root = document.documentElement;
  const DARK = ["#7FB2FF", "#7EE08F", "#FF7B7B", "#C49BFF", "#FFB86B", "#6FE3E9", "#F0F0F0", "#A0A0A0"];
  const LIGHT = ["#2F6FDB", "#2E9E5B", "#E04848", "#6B3FC9", "#B5651D", "#1F9AA5", "#3A3A3A", "#8A8A8A"];
  const NEON = ["#00E5FF", "#39FF88", "#FF3D7F", "#B46BFF", "#FFE14D", "#4DFFF3", "#FFFFFF", "#B0B0C8"];
  const lum = hex => [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16) / 255)
    .map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((s, c, i) => s + c * [.2126, .7152, .0722][i], 0);

  // The game's themes recolour the page. Nothing is remembered between visits.
  const buttons = [...document.querySelectorAll(".themes button")];
  buttons.forEach(b => b.addEventListener("click", () => {
    const [bg, hidden, open, accent] = b.dataset.colors.split(" ");
    const dark = lum(bg) < .4, l = lum(accent);
    const set = (k, v) => root.style.setProperty("--" + k, v);
    set("bg", bg); set("hidden", hidden); set("open", open); set("accent", accent);
    set("on", dark ? "#F2F3F7" : "#1C1D22"); set("lift", dark ? "#fff" : "#000");
    set("on-accent", 1.05 / (l + .05) > (l + .05) / .06 ? "#fff" : "#12141C");
    (b.dataset.id === "neon" ? NEON : dark ? DARK : LIGHT).forEach((c, i) => set("n" + (i + 1), c));
    buttons.forEach(x => x.setAttribute("aria-pressed", x === b));
  }));

  // Contents of the policy: mark the section being read.
  const links = new Map([...document.querySelectorAll(".toc a")].map(a => [a.hash.slice(1), a]));
  if (links.size) {
    const toc = document.querySelector(".toc details");
    const narrow = matchMedia("(max-width: 920px)"), fold = () => { toc.open = !narrow.matches; };
    fold();
    narrow.addEventListener("change", fold);
    let clicked = null, rested = null, rest = 0;
    const settle = () => { clearTimeout(rest); rest = setTimeout(() => { rested = scrollY; }, 300); };
    const mark = () => {
      const h = innerHeight, below = root.scrollHeight - h - scrollY;
      // The reading line is near the top, and slides to the bottom on the last screen, so the short last sections get their turn.
      const line = h * (.2 + .8 * Math.max(0, 1 - below / (h * .8)));
      let now = links.keys().next().value;
      links.forEach((a, id) => { if (document.getElementById(id).getBoundingClientRect().top <= line) now = id; });
      links.forEach((a, id) => id === (clicked ?? now) ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
    };
    // A section picked in the contents stays marked until the reader scrolls on.
    links.forEach((a, id) => a.addEventListener("click", () => { clicked = id; rested = null; settle(); mark(); }));
    addEventListener("scroll", () => {
      if (rested === null) settle();
      else if (Math.abs(scrollY - rested) > 30) clicked = null;
      mark();
    }, { passive: true });
    addEventListener("resize", mark);
    mark();
  }

  // One 8×8 sector to play.
  const game = document.querySelector(".game");
  if (!game) return;
  const T = JSON.parse(document.getElementById("t").textContent);
  const N = 8, MINES = 10, HOLD = 250;
  const board = game.querySelector(".board"), status = game.querySelector(".status"), left = game.querySelector(".count");
  const FLAG = '<svg viewBox="0 0 20 22" aria-hidden="true"><path fill="currentColor" d="M3 1h3v20H3z"/><path fill="var(--accent)" d="M6 1l13 6-13 6z"/></svg>';
  const MINE = '<svg viewBox="0 0 22 22" aria-hidden="true"><path stroke="currentColor" stroke-width="2.6" stroke-linecap="round" d="M11 2v18M2 11h18M4.600 4.600l12.800 12.800M17.400 4.600L4.600 17.400"/><circle cx="11" cy="11" r="6.200" fill="currentColor"/></svg>';
  let mines, open, flags, over;
  const near = i => {
    const x = i % N, y = i / N | 0, r = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++)
      if ((dx || dy) && x + dx >= 0 && x + dx < N && y + dy >= 0 && y + dy < N) r.push((y + dy) * N + x + dx);
    return r;
  };
  const count = i => near(i).filter(j => mines.has(j)).length;
  const cells = Array.from({ length: N * N }, (_, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "cell"; b.tabIndex = i ? -1 : 0;
    board.append(b);
    return b;
  });

  const reveal = start => {
    const todo = [start];
    while (todo.length) {
      const i = todo.pop();
      if (open.has(i) || flags.has(i)) continue;
      open.add(i);
      if (!mines.has(i) && !count(i)) todo.push(...near(i));
    }
  };
  const draw = boom => {
    cells.forEach((b, i) => {
      const x = i % N + 1, y = (i / N | 0) + 1, n = mines.has(i) ? 0 : count(i);
      const mine = over && mines.has(i) && !flags.has(i);
      b.classList.toggle("open", open.has(i) || i === boom);
      b.classList.toggle("boom", i === boom);
      b.style.color = open.has(i) && n ? `var(--n${n})` : "";
      b.innerHTML = flags.has(i) ? FLAG : mine ? MINE : open.has(i) && n ? n : "";
      b.setAttribute("aria-label", `${T.row} ${y}, ${T.col} ${x}: ` + (flags.has(i) ? T.flag : mine ? T.mine : open.has(i) ? n || T.empty : T.closed));
    });
    left.textContent = Math.max(0, MINES - flags.size);
  };
  const finish = boom => {
    if (boom >= 0) { over = true; game.classList.add("lost"); status.textContent = T.lost; }
    else if (open.size === N * N - MINES) {
      over = true; mines.forEach(m => flags.add(m)); game.classList.add("won"); status.textContent = T.won;
    }
    draw(boom);
  };
  const dig = i => {
    if (over || flags.has(i)) return;
    let targets = [i];
    if (open.has(i)) {
      // A number with all its flags opens the cells left around it.
      const around = near(i);
      if (around.filter(j => flags.has(j)).length !== count(i)) return;
      targets = around.filter(j => !flags.has(j) && !open.has(j));
    }
    const boom = targets.find(j => mines.has(j));
    if (boom === undefined) targets.forEach(reveal);
    finish(boom ?? -1);
  };
  const flag = i => {
    if (over || open.has(i)) return;
    flags.has(i) ? flags.delete(i) : flags.add(i);
    draw();
  };
  const fresh = () => {
    const start = 3 * N + 3, safe = new Set([start, ...near(start)]);
    // The sector starts partly open, with enough left to solve.
    do {
      mines = new Set(); open = new Set(); flags = new Set(); over = false;
      while (mines.size < MINES) { const m = Math.random() * N * N | 0; if (!safe.has(m)) mines.add(m); }
      reveal(start);
    } while (open.size < 12 || open.size > 32);
    game.classList.remove("won", "lost");
    status.textContent = T.hint;
    draw();
  };

  let timer, held = false, from = null, touch = false;
  const at = e => cells.indexOf(e.target.closest(".cell"));
  const cancel = () => { clearTimeout(timer); from = null; };
  board.addEventListener("pointerdown", e => {
    const i = at(e);
    held = false; touch = e.pointerType !== "mouse"; cancel();
    if (i < 0 || e.button) return;
    from = [e.clientX, e.clientY];
    timer = setTimeout(() => { held = true; flag(i); navigator.vibrate?.(20); }, HOLD);
  });
  board.addEventListener("pointermove", e => { if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 10) cancel(); });
  ["pointerup", "pointercancel", "pointerleave"].forEach(t => board.addEventListener(t, cancel));
  board.addEventListener("contextmenu", e => { e.preventDefault(); if (!touch && at(e) >= 0) flag(at(e)); });
  board.addEventListener("click", e => { const was = held; held = false; if (!was && at(e) >= 0) dig(at(e)); });
  board.addEventListener("keydown", e => {
    const i = at(e), step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -N, ArrowDown: N }[e.key];
    if (i < 0) return;
    if (e.code === "KeyF") { touch = false; flag(i); }
    if (!step) return;
    e.preventDefault();
    const j = i + step;
    if (j < 0 || j >= N * N || Math.abs(step) === 1 && (j / N | 0) !== (i / N | 0)) return;
    cells[i].tabIndex = -1; cells[j].tabIndex = 0; cells[j].focus();
  });
  game.querySelector(".new").addEventListener("click", fresh);
  fresh();
})();
