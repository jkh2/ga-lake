import { clamp, zone, depth, isEgg, tad, water } from "./lake.js";
import { S } from "./species.js";
const $ = (id) => document.getElementById(id),
  pi = Math.PI;
// Wildlife plate 8–15 contains a translucent matte. Remove it at texture
// load, before filtering or distance fades. Plankton have a different,
// naturally translucent silhouette and must keep their own alpha.
function clearMatte(rgba) {
  for (let j = 3; j < rgba.length; j += 4) {
    const a = rgba[j];
    if (a >= 100) continue;
    const t = Math.max(0, (a - 48) / 52);
    rgba[j] = Math.round(a * t * t * (3 - 2 * t));
  }
}

async function loadSprite({ i }) {
  const im = new Image();
  im.src = "art/" + i + ".webp";
  if (i < 8 || i > 15) return im;
  try {
    await im.decode();
    const mask = document.createElement("canvas");
    mask.width = im.naturalWidth;
    mask.height = im.naturalHeight;
    const g = mask.getContext("2d");
    g.drawImage(im, 0, 0);
    const pixels = g.getImageData(0, 0, mask.width, mask.height);
    clearMatte(pixels.data);
    g.putImageData(pixels, 0, 0);
    const blob = await new Promise((done) => mask.toBlob(done, "image/png"));
    if (!blob) return im;
    // Each URL lives for this document. WebGPU, Canvas and the field guide
    // reuse the same prefiltered texture throughout the session.
    const cutout = new Image();
    cutout.src = URL.createObjectURL(blob);
    await cutout.decode();
    return cutout;
  } catch (error) {
    console.warn("Could not prepare the wildlife texture", i, error);
    return im;
  }
}
const images = await Promise.all(S.map(loadSprite));
export const spriteURL = (i) => images[i].src;
const fx = $("effects"),
  ctx = fx.getContext("2d"),
  map = $("map").getContext("2d");
let engine = null,
  items = [],
  clock = 0,
  W,
  H,
  ratio,
  lastId = -1,
  camera = 60,
  focusY = 0.46,
  front = 1;
const dust = Array.from({ length: 380 }, () => [
  Math.random(),
  Math.random(),
  Math.random(),
  Math.random(),
]);
const fallback = $("fallback"),
  flat = fallback.getContext("2d");
export let graphics = "Canvas";
async function start() {
  try {
    if (
      !navigator.gpu &&
      !document.createElement("canvas").getContext("webgl2")
    )
      return;
    const T = await import("./vendor/three.webgpu.min.js");
    const renderer = new T.WebGPURenderer({
      alpha: true,
      antialias: true,
      canvas: $("world"),
    });
    await renderer.init();
    const scene = new T.Scene(),
      cam = new T.PerspectiveCamera(45, 1, 0.1, 5000),
      pool = [];
    const maps = images.map((im) => {
      let t = new T.Texture(im);
      t.colorSpace = T.SRGBColorSpace;
      if (im.complete) t.needsUpdate = true;
      else im.onload = () => (t.needsUpdate = true);
      return t;
    });
    engine = (list) => {
      if (
        renderer.domElement.width !== Math.round(W * ratio) ||
        renderer.domElement.height !== Math.round(H * ratio)
      ) {
        renderer.setSize(Math.round(W * ratio), Math.round(H * ratio), false);
        cam.aspect = W / H;
        cam.updateProjectionMatrix();
      }
      let count = 0;
      for (const o of list) {
        if (!images[o.i].naturalWidth || o.egg || o.tadpole) continue;
        let m = pool[count];
        if (!m) {
          const geo = new T.PlaneGeometry(1, 1, 28, 6);
          m = new T.Mesh(
            geo,
            new T.MeshBasicMaterial({
              map: maps[o.i],
              transparent: true,
              side: T.DoubleSide,
              depthWrite: false,
              forceSinglePass: true,
              vertexColors: true,
            }),
          );
          const colors = new Float32Array(
            geo.attributes.position.count * 3,
          ).fill(1);
          geo.setAttribute("color", new T.BufferAttribute(colors, 3));
          m.frustumCulled = false;
          scene.add(m);
          pool.push(m);
        }
        m.visible = true;
        m.renderOrder = count++;
        m.material.map = maps[o.i];
        m.material.opacity = o.alpha;
        // Project a flexible midline, then orient cross sections around the body.
        let distance = ((0.5 * H) / Math.tan(pi / 8)) * (1 + o.z * 0.9),
          scale = 1 + o.z * 0.9;
        m.position.set((o.x - W / 2) * scale, (H / 2 - o.y) * scale, -distance);
        m.rotation.set(0, 0, -o.angle);
        m.scale.set(o.w * o.face * scale, o.h * scale, o.w * scale);
        const pos = m.geometry.attributes.position,
          colors = m.geometry.attributes.color,
          s = S[o.i];
        for (let u = 0; u <= 28; u++) {
          let q = u / 28,
            tail = 1 - q,
            wave = o.phase - tail * 4.7;
          let flex = s.fish
            ? Math.sin(wave) * (0.165 + 0.055 * o.effort) * tail ** 2.5
            : 0;
          let gill =
            Math.exp(-(((q - 0.72) * 14) ** 2)) *
            0.018 *
            Math.sin(o.phase * 1.3);
          let light =
            1 +
            0.082 * Math.sin(17 * q + clock * 2 + o.y * 0.019) +
            0.18 * Math.sin(wave) * tail * tail;
          for (let v = 0; v <= 6; v++) {
            let j = v * 29 + u,
              up = 0.5 - v / 6,
              fin = s.fish
                ? Math.abs(up) ** 3 * 0.12 * Math.sin(wave * 1.5)
                : 0;
            let section = s.fish
              ? Math.sin(pi * q) * Math.cos(pi * up) * 0.083
              : 0;
            pos.setXYZ(
              j,
              q - 0.5 + Math.abs(flex) * 0.29,
              up * (1 + gill) + fin,
              flex + section,
            );
            const lux = light * (0.85 + up * 0.6);
            colors.setXYZ(
              j,
              lux * (s.micro ? 1 : 0.76),
              lux * (s.micro ? 1 : 1.03),
              lux * (s.micro ? 1 : 0.96),
            );
          }
        }
        pos.needsUpdate = colors.needsUpdate = true;
      }
      for (let j = count; j < pool.length; j++) pool[j].visible = false;
      renderer.render(scene, cam);
    };
    graphics = renderer.backend.isWebGPUBackend ? "WebGPU" : "WebGL 2";
  } catch (e) {
    console.info("Using the lightweight renderer.", e);
  }
}
start();
function resize() {
  W = innerWidth;
  H = innerHeight;
  ratio = Math.min(devicePixelRatio, 1.65);
  for (let [c, g] of [
    [fx, ctx],
    [fallback, flat],
  ]) {
    c.width = W * ratio;
    c.height = H * ratio;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
}
resize();
window.addEventListener("resize", resize);
export function hit(x, y) {
  return items
    .slice()
    .reverse()
    .find(
      (o) =>
        Math.abs(x - o.x) < Math.max(o.w * 0.47, 13) &&
        Math.abs(y - o.y) < Math.max(o.h * 0.43, 12),
    )?.a;
}
function drawFlat(o) {
  const g = flat;
  g.save();
  g.globalAlpha = o.alpha;
  g.translate(o.x, o.y);
  g.rotate(o.angle);
  g.scale(o.face, 1);
  if (o.egg || o.tadpole) {
    const r = o.h * 0.3;
    if (o.tadpole) {
      g.fillStyle = "#142722";
      g.beginPath();
      g.moveTo(0, -r * 0.6);
      g.quadraticCurveTo(
        -o.w * 0.22,
        r * 0.5,
        -o.w * 0.48,
        r * Math.sin(o.phase),
      );
      g.lineTo(0, r * 0.8);
      g.fill();
    }
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fillStyle = o.egg ? "#d2c28b77" : "#2d3323";
    g.fill();
    g.strokeStyle = "#fff7";
    g.stroke();
    g.beginPath();
    g.arc(0.16 * r, 0, r * 0.47, 0, Math.PI * 2);
    g.fillStyle = "#534220";
    g.fill();
  } else if (images[o.i].naturalWidth)
    g.drawImage(images[o.i], -o.w / 2, -o.h / 2, o.w, o.h);
  g.restore();
}
let trails = new Map();
export function render(l, a, dt, opts) {
  clock += dt;
  if (lastId !== a.id) {
    camera = a.x;
    focusY = a.y;
    lastId = a.id;
    front = a.face;
  }
  camera += (a.x - camera) * clamp(dt * 4);
  focusY += (a.y - focusY) * clamp(dt * 3);
  const micro = S[a.i].micro,
    env = water(l.t, a),
    band = zone(a.x),
    k = W < 720 ? 0.66 : 1;
  document.body.classList.toggle("micro", micro);
  const px = Math.min(W / 19, H / 11) * opts.zoom * (micro ? 1.7 : 1);
  const cy = H * (W < 720 ? 0.415 : 0.47),
    cx = W / 2 + (a.x - camera) * px;
  const day = env.light;
  for (const [i, id] of ["shallows", "cove", "channel"].entries()) {
    const el = $(id);
    el.style.opacity =
      i === 0
        ? clamp((44 - camera) / 8)
        : i === 2
          ? clamp((camera - 76) / 8)
          : 1;
    el.style.transform =
      "translate(" +
      -Math.tanh((camera - (i * 40 + 20)) * 0.067) * 6 +
      "%, " +
      ((0.47 - focusY) * 14 + Math.sin(clock * 0.37) * 0.3) +
      "%) scale(" +
      (1.085 + opts.zoom * 0.067) +
      ")";
  }
  $("habitat").style.filter = micro
    ? "blur(12px) brightness(.39) saturate(.76)"
    : "brightness(" + (day * 0.49 + 0.49) + ") saturate(.86)";
  $("night").style.opacity = 0.64 * (1 - day);
  let next = [];
  const seen = new Set();
  for (const b of l.all) {
    const s = S[b.i],
      main = b === a;
    if (
      (micro !== s.micro && a.target !== b.id && b.target !== a.id) ||
      Math.abs(b.x - camera) * px > W * 0.8
    )
      continue;
    let z = main ? 0 : b.z,
      effort = clamp(Math.hypot(b.vx, b.vy) / 2),
      d = trails.get(b.id) || { face: b.face, phase: b.id, alpha: 0 };
    d.face += (b.face - d.face) * clamp(dt * 8);
    d.phase += dt * (s.micro ? 1.8 : 3.3 + effort * 7);
    let face = (d.face >= 0 ? 1 : -1) * (0.44 + 0.56 * Math.abs(d.face));
    let x = W * 0.5 + (b.x - camera) * px * (main ? 1 : 1 - 0.26 * z),
      y =
        cy +
        (b.y - focusY) * H * 0.74 +
        Math.sin(clock * (s.micro ? 1.9 : 1.22) + b.id) * H * 0.006;
    if (!main) y += (0.5 - b.y) * z * 0.08 * H;
    let w = main
      ? Math.min(W * 0.34, H * 0.59, 540) * opts.zoom
      : Math.min(W * 0.19, H * 0.34, px * (0.82 + b.len * 0.066)) *
        (1 - 0.5 * z);
    if (W < 720 && main) w = W * 0.66 * opts.zoom;
    if (micro)
      w = main
        ? Math.min(H * 0.32, W * 0.47) * opts.zoom
        : Math.min(W * 0.12, H * 0.17) *
          (0.38 + 0.65 * Math.pow(b.len / 0.19, 0.26)) *
          (1 - z * 0.51);
    if (!main && !micro && b.i === 11) w *= 0.49;
    let h =
      w * (images[b.i].naturalHeight / (images[b.i].naturalWidth || 1) || 0.5);
    if (micro !== s.micro) w = micro ? Math.min(W * 0.25, 238) : 48;
    if (isEgg(b)) {
      w = main ? Math.min(W * 0.26, H * 0.24) : 16;
      h = w;
    }
    if (tad(b)) h = 0.5 * w;
    if (y < -h || y > H + h || x < -w || x > W + w) continue;
    let a0 = main ? 1 : clamp(0.89 - z * 0.53, 0.32, 0.87);
    if (!main && b.id !== a.target && b.target !== a.id) {
      let dist = Math.hypot(
        (x - cx) / (Math.min(W * 0.34, H * 0.59) * opts.zoom * 0.66 + w * 0.35),
        (y - cy) / (Math.min(W * 0.34, H * 0.59) * opts.zoom * 0.32 + h * 0.32),
      );
      if (dist < 1) a0 *= clamp((dist - 0.57) * 2.45, 0, 1);
      if (
        a0 > 0.1 &&
        next.some(
          (n) =>
            Math.abs(n.x - x) < (n.w + w) * 0.36 &&
            Math.abs(n.y - y) < (n.h + h) * 0.32 &&
            !n.main &&
            n.alpha > 0.25,
        )
      )
        a0 *= 0.12;
    }
    d.alpha = main ? 1 : d.alpha + (a0 - d.alpha) * clamp(dt * 6 + 0.035);
    trails.set(b.id, d);
    seen.add(b.id);
    if (d.alpha < 0.06) continue;
    next.push({
      a: b,
      i: b.i,
      phase: d.phase,
      angle: micro
        ? 0.08 * Math.sin(d.phase)
        : clamp(b.vy * 0.15, -0.39, 0.39) + Math.sin(d.phase * 0.52) * 0.025,
      x,
      y,
      w,
      h,
      z,
      face,
      alpha: d.alpha * (0.76 + 0.24 * day),
      effort,
      main,
      egg: isEgg(b),
      tadpole: tad(b),
    });
  }
  for (let id of trails.keys()) if (!seen.has(id)) trails.delete(id);
  items = next.sort((a, b) => b.z - a.z);
  flat.clearRect(0, 0, W, H);
  if (engine) {
    try {
      engine(items);
    } catch (e) {
      console.warn(e);
      engine = null;
      graphics = "Canvas";
      $("world").hidden = true;
    }
  }
  for (let o of items) if (!engine || o.egg || o.tadpole) drawFlat(o);
  ctx.clearRect(0, 0, W, H);
  ctx.globalCompositeOperation = "screen";
  for (let [u, v, r, p] of dust) {
    let x =
      (((u * W +
        Math.sin(clock * 0.21 + v * 60) * 18 +
        (clock * 2 - camera * px) * (0.15 + 0.7 * r)) %
        W) +
        W) %
      W;
    let y =
      (((v * H + focusY * (0.25 + r) * -H - clock * (2 + 6 * p)) % H) + H) % H;
    ctx.fillStyle = "rgba(212,250,220," + (0.13 + 0.28 * p) + ")";
    ctx.beginPath();
    ctx.arc(x, y, 0.38 + r * r * (micro ? 2.8 : 1.5), 0, pi * 2);
    ctx.fill();
  }
  if (!micro && day > 0.08) {
    for (let j = 0; j < 11; j++) {
      let x = W * (0.29 + 0.02 * j + 0.023 * Math.sin(clock * 0.31 + j)),
        g = ctx.createLinearGradient(0, 0, 0, H * 0.85);
      g.addColorStop(0, "rgba(221,255,225," + 0.046 * day + ")");
      g.addColorStop(1, "rgba(149,240,225,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + W * 0.025, 0);
      ctx.lineTo(x + W * (0.22 + 0.03 * j), H);
      ctx.lineTo(x + W * (0.09 + 0.03 * j), H);
      ctx.fill();
    }
  }
  ctx.globalCompositeOperation = "source-over";
  if (!a.dead) {
    const target = items.find(
      (o) => o.a.id === a.target || o.a.target === a.id,
    );
    if (target) {
      const hunt = target.a.id === a.target;
      const color = hunt ? "#ffdb8e" : "#ffaf88";
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(target.x, target.y, Math.max(12, target.w * 0.56), 0, pi * 2);
      ctx.stroke();
      ctx.fillStyle = "#032328df";
      ctx.font = "650 13px Manrope";
      ctx.textAlign = "center";
      let label =
        (micro !== S[target.i].micro ? "Lens · " : "") +
        (hunt ? "Hunting " : "Threat · ") +
        S[target.i].name;
      let wid = ctx.measureText(label).width + 18;
      const tx = clamp(target.x, wid / 2 + 6, W - wid / 2 - 6),
        ty = clamp(target.y - target.w * 0.56 - 20, 136, H - 85);
      ctx.beginPath();
      ctx.roundRect(tx - wid / 2, ty - 13, wid, 26, 9);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.fillText(label, tx, ty + 5);
    }
  }
  if (opts.labels) {
    ctx.font = "600 13px Manrope";
    ctx.textAlign = "center";
    let placed = [];
    for (let o of items.slice().reverse()) {
      if (o.alpha < 0.33 || o.a.id === a.target || o.a.target === a.id)
        continue;
      let text = S[o.i].name,
        w = ctx.measureText(text).width + 18,
        x = o.x,
        y = o.y - o.h * 0.54 - 20;
      if (
        placed.some(
          (p) => Math.abs(p.x - x) < (p.w + w) / 2 && Math.abs(p.y - y) < 29,
        )
      )
        continue;
      placed.push({ x, y, w });
      ctx.fillStyle = "#042023c9";
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y - 13, w, 26, 9);
      ctx.fill();
      ctx.fillStyle = o.main ? "#fbd593" : "white";
      ctx.fillText(text, x, y + 5);
    }
  }
  return items;
}
export function minimap(l, a) {
  const g = map,
    c = 150;
  g.clearRect(0, 0, 300, 300);
  g.save();
  g.translate(c, c);
  g.beginPath();
  g.arc(0, 0, 150, 0, 2 * pi);
  g.clip();
  g.fillStyle = "#07363d";
  g.fillRect(-150, -150, 300, 300);
  for (let i = 0; i < 16; i++) {
    g.beginPath();
    for (let j = -160; j < 170; j += 3) {
      let x = j + a.x * 5;
      let y =
        26 * Math.sin(x * 0.025 + i * 0.08) +
        14 * Math.cos(x * 0.06) +
        9 * Math.sin(x * 0.107 + i * 0.27) -
        164 +
        i * 25;
      g.lineTo(j, y);
    }
    g.strokeStyle = "#80d1c83d";
    g.lineWidth = 1.6;
    g.stroke();
  }
  for (let side of [-1, 1]) {
    g.beginPath();
    g.moveTo(-165, 170 * side);
    for (let x = -165; x <= 165; x += 2) {
      let u = x + side * a.x * 6.6;
      let y =
        (123 +
          27 * Math.sin(u * 0.022) +
          11 * Math.sin(u * 0.053) +
          7 * Math.sin(0.19 * u) +
          3 * Math.cos(u * 0.48) +
          1.4 * Math.sin(u * 1.3)) *
        side;
      g.lineTo(x, y);
    }
    g.lineTo(165, 175 * side);
    g.fillStyle = "#486247";
    g.fill();
    g.strokeStyle = "#abb883";
    g.lineWidth = 2;
    g.stroke();
  }
  for (let b of l.all) {
    if (b === a || S[b.i].micro !== S[a.i].micro) continue;
    let x = (b.x - a.x) * 7,
      y = (b.y - a.y) * 165;
    if (Math.hypot(x, y) > 139) continue;
    g.fillStyle = dietColor(a, b);
    g.beginPath();
    g.arc(x, y, 3.1, 0, 2 * pi);
    g.fill();
  }
  g.strokeStyle = "#d8ede361";
  g.lineWidth = 1.4;
  g.setLineDash([5, 7]);
  g.beginPath();
  g.arc(0, 0, 77, 0, pi * 2);
  g.stroke();
  g.setLineDash([]);
  g.fillStyle = "#ffcf80";
  g.rotate(Math.atan2(a.vy, a.vx || a.face));
  g.beginPath();
  g.moveTo(18, 0);
  g.lineTo(-11, -10);
  g.lineTo(-5, 0);
  g.lineTo(-11, 10);
  g.closePath();
  g.fill();
  g.restore();
}
function dietColor(a, b) {
  return S[a.i].food.includes(b.i) ? "#f3cc88" : "#bee5d9aa";
}
