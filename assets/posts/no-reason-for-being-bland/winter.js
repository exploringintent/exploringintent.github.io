/*
 * Pixel-art winter scene: a tree with visiting birds, falling snow and a child
 * building snowmen. No dependencies.
 *
 * Everything is drawn in "cells" (one cell = `px` CSS pixels) on two canvases:
 *   back  - whole viewport, behind the page, painted only beside the text
 *   front - opaque strip along the bottom of the screen
 * Both stick to the bottom of the screen until the footer pushes them up.
 * If there is no room beside the text, a small tree stands in the strip instead.
 */
(function () {
  "use strict";

  var article = document.querySelector(".post-content");
  var heading = document.querySelector(".post-header");
  if (!article || !heading) return;

  var root = document.documentElement;
  var footer = document.querySelector(".site-footer");
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");

  var SKY = "#2a2139";
  var SNOW = "#ffffff", SNOW_SHADE = "#b9bfe6";
  var GROUND = "#d5dbf5", GROUND_LIGHT = "#eef1ff", GROUND_DARK = "#aab2dd";
  var SCARVES = ["#e4486b", "#00c9a7", "#fecb71", "#8fcafb", "#b57bff"];
  var GAP = 18; // cells between snowmen in a row

  var CHILD_COLORS = {
    w: "#ffffff", r: "#e4486b", s: "#f6c9a4", e: "#2a2139",
    y: "#fecb71", b: "#3f7fd6", d: "#2d5ca3", k: "#5b3a2e"
  };
  var CHILD_TOP = [
    "...ww....",
    "..rrrr...",
    ".rrrrrr..",
    ".wwwwww..",
    ".sssses..",
    ".ssssss..",
    "..yyyy...",
    ".ybbbbb..",
    ".bbbbbb..",
    ".bbbbbb.."
  ];
  var CHILD_LEGS = [
    ["..dddd...", "..d..d...", "..kk.kk.."],
    ["..dddd...", "..dd.....", "..kkk...."]
  ];
  var BIRD_COLORS = { o: "", b: "#fecb71", e: "#1b1428", l: "#f4eee4" };
  var BIRD_SIT = ["..ooo.", ".oooeb", "oooll.", "..oo.."];
  var BIRD_FLY = [
    ["..o....", "..oo...", "oooooeb", "..lll.."],
    [".......", "oooooeb", "..ool..", "..o...."]
  ];
  var BIRD_TINTS = ["#e4486b", "#8fcafb", "#ff9e5e", "#00c9a7", "#b57bff"];

  function seeded(seed) {
    return function () {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
  }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function makeLayer(name) {
    var box = document.createElement("div");
    box.className = name;
    box.setAttribute("aria-hidden", "true");
    var canvas = document.createElement("canvas");
    box.appendChild(canvas);
    document.body.insertBefore(box, footer);
    return { box: box, canvas: canvas, ctx: canvas.getContext("2d") };
  }
  // The back layer has no height, so both layers end where the footer begins.
  var front = makeLayer("winter-front");
  var back = makeLayer("winter-back");
  root.classList.add("winter-on");

  // Layout in cells. y = 0 is the bottom of the screen and grows upwards.
  var L = null;
  var tree = null;
  var flakes = [];
  var birds = [];
  var built = 0; // finished snowmen
  var child = { x: 6, dir: 1, hop: 0, walking: false };
  var job = null;
  var clock = 0;

  /* ---------- drawing helpers ---------- */

  function sprite(p, rows, colors, x, y, flip) {
    for (var j = 0; j < rows.length; j++) {
      for (var i = 0; i < rows[j].length; i++) {
        var c = colors[rows[j].charAt(i)];
        if (!c) continue;
        p.dot(x + (flip ? rows[j].length - 1 - i : i), y + rows.length - 1 - j, c);
      }
    }
  }

  function ball(p, cx, bottom, r) {
    r = Math.max(1, Math.round(r));
    var limit = (r + 0.3) * (r + 0.3);
    for (var y = -r; y <= r; y++) {
      for (var x = -r; x <= r; x++) {
        if (x * x + y * y > limit) continue;
        p.dot(cx + x, bottom + r + y, x - y > r * 0.8 ? SNOW_SHADE : SNOW);
      }
    }
  }

  function painter(ctx, height) {
    return {
      ctx: ctx,
      height: height,
      dot: function (x, y, color, w, h) {
        h = h || 1;
        ctx.fillStyle = color;
        ctx.fillRect(Math.round(x), height - Math.round(y) - h, w || 1, h);
      }
    };
  }

  /* ---------- tree ---------- */

  function growTree(width, height) {
    var rnd = seeded(77);
    var segments = [];
    var levels = width < 50 ? 2 : width < 85 ? 3 : 4; // small trees need fewer twigs
    (function branch(x, y, angle, length, thick, depth) {
      var parts = 3;
      for (var i = 0; i < parts; i++) {
        var nx = x + Math.cos(angle) * length / parts;
        var ny = y + Math.sin(angle) * length / parts;
        segments.push({ x1: x, y1: y, x2: nx, y2: ny, t: thick, depth: depth });
        x = nx; y = ny;
        angle += (rnd() - 0.5) * 0.25;
        if (depth < levels && (i > 0 || depth > 0)) {
          var side = (i + depth) % 2 ? 1 : -1;
          branch(x, y, angle + side * (0.7 + rnd() * 0.45), length * (0.55 + rnd() * 0.15),
            thick * 0.6, depth + 1);
        }
      }
      if (depth < levels) branch(x, y, angle + (rnd() - 0.5) * 0.7, length * 0.6, thick * 0.65, depth + 1);
    })(0, 0, Math.PI / 2, 1, 1, 0);

    var minX = 0, maxX = 0, maxY = 0;
    segments.forEach(function (s) {
      minX = Math.min(minX, s.x2); maxX = Math.max(maxX, s.x2); maxY = Math.max(maxY, s.y2);
    });
    var canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    var ctx = canvas.getContext("2d");
    var sx = (width - 5) / (maxX - minX), sy = (height - 4) / maxY;
    var trunk = Math.max(3, width / 12);
    var perches = [];

    segments.forEach(function (s) {
      var x1 = (s.x1 - minX) * sx + 2, x2 = (s.x2 - minX) * sx + 2;
      var y1 = s.y1 * sy, y2 = s.y2 * sy;
      var t = Math.max(1, Math.round(trunk * s.t));
      var steps = Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))) || 1;
      for (var i = 0; i <= steps; i++) {
        var x = Math.round(mix(x1, x2, i / steps) - t / 2);
        var y = Math.round(height - mix(y1, y2, i / steps) - t / 2);
        ctx.fillStyle = "#5d4068";
        ctx.fillRect(x, y, t, t);
        if (t > 2) {
          ctx.fillStyle = "#83608c";
          ctx.fillRect(x, y, 1, t);
        }
      }
      if (s.depth > 0 && s.depth <= 3 && Math.abs(y2 - y1) < Math.abs(x2 - x1) * 1.2) {
        perches.push({ x: Math.round(x2), y: Math.round(y2 + t / 2) });
      }
    });

    // Snow settles on whatever has open air above it.
    var img = ctx.getImageData(0, 0, width, height);
    var solid = function (x, y) { return y >= 0 && img.data[(y * width + x) * 4 + 3] > 0; };
    ctx.fillStyle = "#eef1ff";
    for (var y = 0; y < height - 6; y++) {
      for (var x = 0; x < width; x++) {
        if (solid(x, y) && !solid(x, y - 1) && rnd() < 0.72) ctx.fillRect(x, y, 1, 1);
      }
    }

    var chosen = [];
    perches.sort(function (a, b) { return b.y - a.y; }).forEach(function (p) {
      var free = chosen.every(function (q) {
        return Math.abs(p.x - q.x) > 7 || Math.abs(p.y - q.y) > 6;
      });
      if (free && p.x > 4 && p.x < width - 4 && p.y < height - 5) chosen.push(p);
    });
    return { canvas: canvas, w: width, h: height, perches: chosen };
  }

  /* ---------- layout ---------- */

  function layout() {
    var vw = root.clientWidth, vh = window.innerHeight;
    var px = vw < 768 || vh < 560 ? 2 : 3;
    var strip = vh < 480 ? 30 : 42;
    root.style.setProperty("--winter-strip", strip * px + "px");
    var W = Math.ceil(vw / px), H = Math.ceil(vh / px);
    var text = article.getBoundingClientRect();
    var headingBottom = heading.getBoundingClientRect().bottom + window.scrollY;

    var left = Math.floor(text.left / px), right = Math.ceil(text.right / px);
    var gutter = W - right;
    // The tree stays below the title, which can be wider than the text column.
    var ground = vh;
    if (footer) ground = Math.min(vh, footer.getBoundingClientRect().top + window.scrollY);
    var room = Math.floor((ground - headingBottom) / px) - 4;
    var beside = gutter * px >= 150 && room >= 70;

    var tw, th;
    if (beside) {
      tw = Math.min(gutter - 6, 120);
      th = Math.min(room - 6, Math.round(tw * 1.7));
      tw = Math.min(tw, Math.round(th * 1.1));
    } else {
      th = strip - 7;
      tw = Math.round(th * 1.15);
    }

    L = {
      px: px, vw: vw, W: W, H: H, strip: strip, left: left, right: right,
      headingBottom: headingBottom, vh: vh, beside: beside, top: beside ? room : strip - 5
    };
    tree = growTree(tw, th);
    tree.x = beside ? right + Math.round((gutter - tw) / 2) : W - tw - 2;
    tree.y = 5;

    // Snowmen fill the ground up to the tree: a far row first, then a near one.
    L.perRow = Math.max(1, Math.floor((tree.x + tree.w / 2 - 26) / GAP));

    [[back, H], [front, strip]].forEach(function (pair) {
      var c = pair[0].canvas;
      c.width = W;
      c.height = pair[1];
      c.style.width = W * px + "px";
      c.style.height = pair[1] * px + "px";
    });
    back.box.style.display = beside ? "" : "none";
    root.style.setProperty("--winter-left", text.left + "px");
    root.style.setProperty("--winter-width", text.width + "px");

    var snowTop = beside ? H : strip;
    var count = clamp(Math.round(W * snowTop / 420), 24, 260);
    flakes = [];
    for (var i = 0; i < count; i++) {
      flakes.push({
        x: Math.random() * W, y: Math.random() * snowTop, v: rand(3, 8),
        sway: rand(0, 6.28), big: Math.random() < 0.18, dim: Math.random() < 0.4
      });
    }
    L.snowTop = snowTop;

    birds = [];
    var flock = Math.min(beside ? 5 : 3, tree.perches.length);
    for (var b = 0; b < flock; b++) {
      birds.push({ state: "away", wait: 1.5 + b * 2.5 + Math.random(), tint: BIRD_TINTS[b], perch: -1 });
    }

    built = Math.min(built, L.perRow * 2);
    child.x = clamp(child.x, 4, L.W - 8);
    job = null;
  }

  function groundAt(x) {
    return Math.round(8 + Math.sin(x / 23) * 1.4 + Math.sin(x / 9 + 2) * 0.6);
  }

  function slot(i) {
    var near = i >= L.perRow;
    var x = 8 + (i % L.perRow) * GAP + (near ? GAP / 2 : 0);
    return { x: x, near: near, base: near ? 2 : groundAt(x) - 2 };
  }

  /* ---------- birds ---------- */

  function flight(bird, from, to) {
    bird.from = from;
    bird.to = to;
    // Every point stays between the tree and the screen edge, clear of the text.
    bird.bend = {
      x: mix(from.x, to.x, 0.5),
      y: Math.min(L.top - 3, Math.max(from.y, to.y) + rand(2, 12))
    };
    bird.t = 0;
    bird.time = Math.max(1.6, (Math.abs(to.x - from.x) + Math.abs(to.y - from.y)) / 26);
    bird.dir = to.x > from.x ? 1 : -1;
  }

  function offscreen() {
    return { x: L.W + 8, y: rand(tree.y + tree.h * 0.5, L.top - 3) };
  }

  function updateBird(bird, dt) {
    if (bird.state === "away") {
      bird.wait -= dt;
      if (bird.wait > 0) return;
      var open = tree.perches.map(function (_, i) { return i; }).filter(function (i) {
        return birds.every(function (o) { return o.perch !== i; });
      });
      if (!open.length) { bird.wait = 2; return; }
      bird.perch = open[Math.floor(Math.random() * open.length)];
      var p = tree.perches[bird.perch];
      flight(bird, offscreen(), { x: tree.x + p.x, y: tree.y + p.y });
      bird.state = "arriving";
    } else if (bird.state === "sitting") {
      bird.wait -= dt;
      if (Math.random() < dt * 0.35) bird.dir = -bird.dir;
      if (bird.wait <= 0) {
        bird.perch = -1;
        flight(bird, { x: bird.x, y: bird.y }, offscreen());
        bird.state = "leaving";
      }
    } else {
      bird.t = Math.min(1, bird.t + dt / bird.time);
      var t = bird.state === "arriving" ? 1 - Math.pow(1 - bird.t, 1.7) : Math.pow(bird.t, 1.4);
      var u = 1 - t;
      bird.x = u * u * bird.from.x + 2 * u * t * bird.bend.x + t * t * bird.to.x;
      bird.y = u * u * bird.from.y + 2 * u * t * bird.bend.y + t * t * bird.to.y;
      if (bird.t === 1) {
        var landed = bird.state === "arriving";
        bird.state = landed ? "sitting" : "away";
        bird.wait = landed ? rand(8, 20) : rand(4, 12);
      }
    }
  }

  function drawBird(p, bird) {
    if (bird.state === "away") return;
    BIRD_COLORS.o = bird.tint;
    var sitting = bird.state === "sitting";
    var art = sitting ? BIRD_SIT : BIRD_FLY[Math.floor(clock * 7 + bird.time) % 2];
    sprite(p, art, BIRD_COLORS, Math.round(bird.x) - 3, Math.round(bird.y), bird.dir < 0);
  }

  /* ---------- child and snowmen ---------- */

  // Snowballs are always rolled in from the right, where the row is still empty.
  function startJob() {
    if (built >= L.perRow * 2) { job = null; return; }
    var s = slot(built);
    var far = Math.min(s.x + 34, L.W - 10), mid = Math.min(s.x + 24, L.W - 10);
    job = {
      slot: s, balls: 0, step: 0, t: 0, roll: null,
      steps: [
        { walk: far + 5 }, { roll: 4, from: far, to: s.x, time: 5 },
        { walk: mid + 5 }, { roll: 3, from: mid, to: s.x + 8, time: 3 }, { lift: 3, time: 0.7 },
        { walk: mid + 5 }, { roll: 2, from: mid, to: s.x + 8, time: 2.5 }, { lift: 2, time: 0.7 },
        { wait: true, time: 1 }, { cheer: true, time: 1.6 }
      ]
    };
  }

  var BALL_BASE = [0, 7, 12]; // height of each ball above the snowman's feet

  function updateChild(dt) {
    child.walking = false;
    child.hop = 0;
    if (!job) {
      startJob();
      if (!job) { // field is full: admire the work
        child.hop = clock % 6 < 1.2 ? Math.abs(Math.sin(clock * 8)) * 3 : 0;
        return;
      }
    }
    var step = job.steps[job.step], done = false;
    if (step.walk !== undefined) {
      var d = step.walk - child.x, move = 13 * dt;
      child.walking = true;
      child.dir = d >= 0 ? 1 : -1;
      if (Math.abs(d) <= move) { child.x = step.walk; done = true; } else child.x += child.dir * move;
    } else {
      job.t = Math.min(1, job.t + dt / step.time);
      done = job.t === 1;
      child.dir = -1;
      if (step.roll) {
        var r = mix(1, step.roll, job.t), x = mix(step.from, step.to, job.t);
        child.x = x + r + 4;
        child.walking = true;
        job.roll = { x: x, y: 0, r: r };
        if (done && job.balls === 0) { job.balls = 1; job.roll = null; }
      } else if (step.lift) {
        job.roll = {
          x: mix(job.slot.x + 8, job.slot.x, job.t),
          y: BALL_BASE[job.balls] * Math.min(1, job.t * 1.6) + Math.sin(job.t * Math.PI) * 2,
          r: step.lift
        };
        if (done) { job.balls++; job.roll = null; }
      } else if (step.cheer) {
        child.hop = Math.abs(Math.sin(job.t * Math.PI * 3)) * 4;
      }
    }
    if (!done) return;
    job.t = 0;
    job.step++;
    if (job.steps[job.step] && job.steps[job.step].cheer) job.dressed = true;
    if (job.step === job.steps.length) { built++; job = null; }
  }

  function drawSnowman(p, i, balls, dressed) {
    var s = slot(i), b = s.base;
    if (balls > 0) ball(p, s.x, b + BALL_BASE[0], 4);
    if (balls > 1) ball(p, s.x, b + BALL_BASE[1], 3);
    if (balls > 2) ball(p, s.x, b + BALL_BASE[2], 2);
    if (!dressed) return;
    var scarf = SCARVES[(i * 3) % SCARVES.length];
    p.dot(s.x - 2, b + 12, scarf, 5, 1);
    p.dot(s.x + 1, b + 10, scarf, 1, 2);
    p.dot(s.x - 1, b + 15, SKY);
    p.dot(s.x + 1, b + 15, SKY);
    p.dot(s.x, b + 14, "#ff9e5e", 2, 1);
    p.dot(s.x, b + 9, SKY);
    p.dot(s.x, b + 5, SKY);
    p.dot(s.x - 5, b + 10, "#83608c", 2, 1);
    p.dot(s.x - 6, b + 11, "#83608c");
    p.dot(s.x + 4, b + 10, "#83608c", 2, 1);
    p.dot(s.x + 6, b + 11, "#83608c");
    if (i % 3 !== 1) {
      p.dot(s.x - 3, b + 17, "#6c20b2", 7, 1);
      p.dot(s.x - 1, b + 18, "#6c20b2", 3, 2);
    }
  }

  function drawChild(p, base) {
    var x = Math.round(child.x) - 4, y = base + Math.round(child.hop);
    var legs = CHILD_LEGS[child.walking ? Math.floor(clock * 6) % 2 : 0];
    sprite(p, CHILD_TOP.concat(legs), CHILD_COLORS, x, y, child.dir < 0);
    // Arms: up when cheering, otherwise reaching forward.
    if (child.hop > 0) {
      p.dot(x, y + 6, "#3f7fd6", 1, 2);
      p.dot(x + 8, y + 6, "#3f7fd6", 1, 2);
      p.dot(x, y + 8, "#e4486b");
      p.dot(x + 8, y + 8, "#e4486b");
    } else {
      p.dot(child.dir > 0 ? x + 7 : x, y + 4, "#3f7fd6", 1, 1);
      p.dot(child.dir > 0 ? x + 8 : x - 1, y + 4, "#e4486b", 1, 1);
    }
  }

  function drawPeople(p) {
    var i, near = built >= L.perRow;
    function current() {
      if (job) {
        drawSnowman(p, built, job.balls, job.dressed);
        if (job.roll) ball(p, Math.round(job.roll.x), job.slot.base + Math.round(job.roll.y), job.roll.r);
      }
      drawChild(p, near ? 2 : groundAt(child.x) - 2);
    }
    for (i = 0; i < Math.min(built, L.perRow); i++) drawSnowman(p, i, 3, true);
    for (i = L.perRow; i < built; i++) drawSnowman(p, i, 3, true);
    current();
  }

  /* ---------- frame ---------- */

  function drawTreeAndBirds(p) {
    p.ctx.drawImage(tree.canvas, tree.x, p.height - tree.y - tree.h);
    birds.forEach(function (b) { drawBird(p, b); });
  }

  function drawSnow(p, visible) {
    flakes.forEach(function (f) {
      var x = f.x + Math.sin(clock * 0.7 + f.sway) * 2.5;
      if (f.y > p.height || !visible(x, f.y)) return;
      p.dot(x, f.y, f.dim ? "#8d86b5" : "#e6e9ff", f.big ? 2 : 1, f.big ? 2 : 1);
    });
  }

  function draw() {
    var p;
    if (L.beside) {
      p = painter(back.ctx, L.H);
      p.ctx.clearRect(0, 0, L.W, L.H);
      drawTreeAndBirds(p);
      // Snow keeps clear of the text column and of the title.
      var ground = front.box.getBoundingClientRect().bottom;
      var ceiling = (ground - (L.headingBottom - window.scrollY)) / L.px - 2;
      drawSnow(p, function (x, y) {
        return y < ceiling && (x < L.left - 3 || x > L.right + 1);
      });
    }
    p = painter(front.ctx, L.strip);
    p.ctx.fillStyle = SKY;
    p.ctx.fillRect(0, 0, L.W, L.strip);
    for (var x = 0; x < L.W; x++) {
      var g = groundAt(x);
      p.dot(x, 0, GROUND, 1, g);
      p.dot(x, g - 1, GROUND_LIGHT);
      if ((x * 7919) % 13 === 0) p.dot(x, (x * 31) % 5, GROUND_DARK, 2, 1);
    }
    drawTreeAndBirds(p);
    drawPeople(p);
    drawSnow(p, function () { return true; });
  }

  function update(dt) {
    clock += dt;
    flakes.forEach(function (f) {
      f.y -= f.v * dt;
      if (f.y < 3) { f.y = L.snowTop + 2; f.x = Math.random() * L.W; }
    });
    birds.forEach(function (b) { updateBird(b, dt); });
    updateChild(dt);
  }

  // Reduced motion: one still picture instead of an animation.
  function pose() {
    built = Math.min(3, L.perRow);
    job = null;
    child.x = Math.min(slot(built - 1).x + 14, L.W - 8);
    child.dir = -1;
    child.walking = false;
    child.hop = 0;
    birds.forEach(function (b, i) {
      var q = tree.perches[Math.floor(i * tree.perches.length / birds.length)];
      b.state = "sitting";
      b.x = tree.x + q.x;
      b.y = tree.y + q.y;
      b.dir = i % 2 ? 1 : -1;
    });
    draw();
  }

  var last = 0, request = 0;
  function frame(now) {
    request = requestAnimationFrame(frame);
    if (now - last < 30) return; // about 30 fps is plenty for pixel art
    var dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    // Catch width changes that come without a resize event, such as a scrollbar.
    if (root.clientWidth !== L.vw) { resized(); return; }
    update(dt);
    draw();
  }

  function start() {
    cancelAnimationFrame(request);
    layout();
    if (still.matches) pose();
    else request = requestAnimationFrame(frame);
  }

  // Mobile browsers fire resize when the address bar slides; ignore those.
  var size = "";
  function resized() {
    var vh = window.innerHeight, vw = root.clientWidth;
    if (L && !L.beside && size === vw + "" && (vh < 480) === (L.vh < 480) && (vh < 560) === (L.vh < 560)) return;
    size = vw + "";
    start();
  }

  window.addEventListener("resize", resized);
  if (still.addEventListener) still.addEventListener("change", start);
  // The web font changes the title's height, so measure again once it is in.
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(start);
  resized();
})();
