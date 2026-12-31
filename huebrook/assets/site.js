(() => {
  "use strict";
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // The street: wherever it is touched, paint spreads and the coloured picture shows through.
  const scene = document.querySelector(".scene");
  if (scene) {
    const canvas = scene.querySelector("canvas"), white = scene.querySelector("img"), button = scene.querySelector("button");
    const c = canvas.getContext("2d"), mask = document.createElement("canvas"), m = mask.getContext("2d");
    const colour = new Image();
    let drops = [], running = false, full = false;
    const W = canvas.width = mask.width = 860, H = canvas.height = mask.height = 1290;

    /** A drop has an uneven edge that stays the same while it grows. */
    const drop = (x, y, size, time) => ({ x, y, size, time, born: performance.now(), edge: Array.from({ length: 14 }, () => .78 + Math.random() * .34) });
    const shape = (d, r) => {
      const p = d.edge.map((e, i) => { const a = i / d.edge.length * 2 * Math.PI; return [d.x + Math.cos(a) * r * e, d.y + Math.sin(a) * r * e]; });
      const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      m.beginPath(); m.moveTo(...mid(p.at(-1), p[0]));
      p.forEach((q, i) => m.quadraticCurveTo(...q, ...mid(q, p[(i + 1) % p.length])));
      m.fill();
    };
    const draw = now => {
      m.fillStyle = "#000";
      drops = drops.filter(d => {
        const t = Math.min(1, Math.max(0, (now - d.born) / d.time));
        m.globalAlpha = .5; shape(d, d.size * (1 - (1 - t) ** 3) * 1.08); m.globalAlpha = 1; shape(d, d.size * (1 - (1 - t) ** 3));
        return t < 1;
      });
      c.globalCompositeOperation = "copy"; c.drawImage(mask, 0, 0);
      c.globalCompositeOperation = "source-in"; c.drawImage(colour, 0, 0, W, H);
      running = drops.length > 0;
      if (running) requestAnimationFrame(draw);
    };
    const add = (...list) => { drops.push(...list); if (!running) { running = true; requestAnimationFrame(draw); } };
    const at = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
    const say = () => { button.textContent = full ? button.dataset.rain : button.dataset.paint; };

    colour.onload = () => {
      // Somebody has already begun, so that it is clear what to do.
      add(drop(W * .47, H * .42, calm ? 190 : 200, calm ? 1 : 1800));
      let last = null;
      canvas.addEventListener("pointerdown", e => { last = at(e); add(drop(...last, 130, calm ? 1 : 900)); });
      canvas.addEventListener("pointermove", e => {
        if (e.pointerType !== "mouse" && !last) return;
        const p = at(e);
        if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < 34) return;
        // A mouse paints by moving, wider with the button held.
        add(drop(...p, e.buttons ? 105 : 62, calm ? 1 : 650));
        last = p;
      });
      ["pointerup", "pointercancel", "pointerleave"].forEach(t => canvas.addEventListener(t, () => { last = null; }));
      button.addEventListener("click", () => {
        full = !full; say();
        if (full) add(drop(W / 2, H * .55, 1150, calm ? 1 : 2200));
        else { drops = []; m.clearRect(0, 0, W, H); c.clearRect(0, 0, W, H); }
      });
    };
    colour.src = scene.dataset.color;
  }

  // Three cards and three paints.
  const puzzle = document.querySelector(".try");
  if (puzzle) {
    const pots = [...puzzle.querySelectorAll(".pot")], say = puzzle.querySelector(".say");
    pots.forEach(p => p.addEventListener("click", () => {
      pots.forEach(q => q.setAttribute("aria-pressed", q === p));
      puzzle.classList.toggle("done", "right" in p.dataset);
      say.textContent = p.dataset.say;
    }));
  }

  // A district is painted when it comes into view.
  const places = document.querySelectorAll(".places li");
  if (places.length) {
    const eye = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { e.target.classList.add("seen"); eye.unobserve(e.target); } }), { threshold: .6 });
    places.forEach(p => eye.observe(p));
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
