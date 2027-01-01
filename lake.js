import { S, zones } from "./species.js";
export const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));
const TAU = Math.PI * 2,
  rnd = Math.random,
  sin = Math.sin;
export const zone = (x) => clamp(Math.floor(x / 40), 0, 2);
export const depth = (a) =>
  a.y *
  (4.8 + 2.6 * Math.tanh((a.x - 40) / 7) + 4 * Math.tanh((a.x - 80) / 7) + 4);
export const month = (t) => 1 + (Math.floor(t / 30) % 12);
export function water(t, a) {
  const hour = (t % 1) * 24,
    light = clamp(sin((TAU * (hour - 6)) / 24) * 1.35),
    d = depth(a);
  const summer = 0.5 + 0.5 * Math.cos((TAU * (t - 202)) / 360);
  const temp = 9 + 20 * summer + light * 1.2 - summer * 0.51 * d;
  const oxygen = clamp(
    11.5 - temp * 0.17 + light * 1.2 - summer * Math.max(0, d - 4) * 0.55,
    1,
    13,
  );
  return {
    hour,
    light,
    temp,
    oxygen,
    current: sin((TAU * (hour - 4)) / 12) * (0.35 + 0.33 * zone(a.x)),
  };
}
export const ageText = (a) =>
  a.age >= 360
    ? (a.age / 360).toFixed(1) + " yr"
    : a.age >= 60
      ? Math.floor(a.age / 30) + " mo"
      : a.age >= 1
        ? Math.floor(a.age) + " d"
        : Math.floor(a.age * 24) + " h";
export const sizeText = (a) =>
  a.len >= 1
    ? a.len.toFixed(1) + " cm"
    : a.len > 0.09
      ? (a.len * 10).toFixed(1) + " mm"
      : Math.round(a.len * 10000) + " µm";
export function stages(i) {
  const s = S[i];
  if (s.producer)
    return [
      "New cell",
      "Expanding",
      "Light capture",
      "Mature cell",
      "Division ready",
      "Senescent",
    ];
  if (i === 9)
    return [
      "Egg",
      "Tadpole",
      "Hind limbs",
      "Metamorph",
      "Froglet",
      "Subadult",
      "Adult",
      "Senior",
    ];
  if (i === 17)
    return [
      "Egg",
      "Nauplius",
      "Copepodite I",
      "Copepodite III",
      "Copepodite V",
      "Young adult",
      "Adult",
      "Senior",
    ];
  if (!s.fish)
    return [
      "Egg",
      "Hatchling",
      "Early juvenile",
      "Juvenile",
      "Late juvenile",
      "Subadult",
      "Adult",
      "Senior",
    ];
  return [
    "Egg",
    "Yolk-sac larva",
    "Free-swimming fry",
    "Fry",
    "Fingerling",
    "Subadult",
    "Adult",
    "Senior",
  ];
}
export function phase(a) {
  const s = S[a.i],
    r = a.age / s.mature;
  if (s.producer)
    return a.age > a.life * 0.86
      ? 5
      : r < 0.15
        ? 0
        : r < 0.55
          ? 1
          : r < 1
            ? 2
            : a.energy < 65
              ? 3
              : 4;
  if (a.age < s.hatch) return 0;
  if (a.age > a.life * 0.81) return 7;
  if (r >= 1) return 6;
  if (a.i === 9)
    return r < 0.27 ? 1 : r < 0.32 ? 2 : r < 0.36 ? 3 : r < 0.52 ? 4 : 5;
  if (s.fish)
    return a.age < s.hatch + 3
      ? 1
      : a.age < 17
        ? 2
        : r < 0.15
          ? 3
          : r < 0.64
            ? 4
            : 5;
  return r < 0.23 ? 1 : r < 0.42 ? 2 : r < 0.63 ? 3 : r < 0.81 ? 4 : 5;
}
export const stage = (a) => stages(a.i)[phase(a)];
export const isEgg = (a) => a.age < S[a.i].hatch;
export const tad = (a) => a.i === 9 && !isEgg(a) && phase(a) < 4;
export const diet = (a) =>
  isEgg(a)
    ? []
    : tad(a)
      ? [19, 20, 21]
      : S[a.i].fish && a.len < 4
        ? [16, 17, 18]
        : S[a.i].food;
export const distance = (a, b) =>
  Math.hypot(a.x - b.x, (a.y - b.y) * 8, (a.z - b.z) * 2);
export const reach = (a) => (S[a.i].micro ? 1.5 : 1.25 + a.len * 0.025);
function edible(a, b, food) {
  return (
    a !== b &&
    !b.dead &&
    food.includes(b.i) &&
    (S[b.i].micro || b.len < a.len * (a.i === 5 ? 0.65 : 0.49))
  );
}
export function nearest(l, a) {
  let d = Infinity,
    prey = null,
    food = diet(a);
  for (const b of l.all)
    if (edible(a, b, food)) {
      let n = distance(a, b);
      if (n < d) {
        d = n;
        prey = b;
      }
    }
  return { prey, d };
}
const log = (a, t, msg) => {
  if (a.log[0]?.msg !== msg) {
    a.log.unshift({ t, msg });
    a.log.length = Math.min(12, a.log.length);
  }
};
function event(l, msg, actor, kind = "life", chain = []) {
  l.news.unshift({ t: l.t, msg, id: actor.id, i: actor.i, kind, chain });
  if (l.news.length > 120) l.news.pop();
}
function make(l, i, x, y, age, parent) {
  const s = S[i],
    id = ++l.serial;
  let a = {
    id,
    i,
    x,
    y: clamp(y, 0.02, 0.98),
    z: rnd(),
    vx: 0,
    vy: 0,
    face: rnd() > 0.5 ? 1 : -1,
    age,
    life: s.life * (0.76 + 0.44 * rnd()),
    sex: i >= 16 || i === 11 ? "" : id % 2 ? "Female" : "Male",
    len: 0,
    energy: 56 + rnd() * 42,
    hp: 100,
    oxy: 96,
    gut: 10 + rnd() * 48,
    stress: 0,
    flow: 76,
    waste: 4,
    store: 0,
    mode: "Resting",
    log: [],
    parent: parent?.id,
    feed: 0,
    chain: [],
    born: 0,
    lastSpawn: s.micro ? l.t - rnd() * s.mature : -999,
    goal: null,
    home: x,
    avoid: null,
    meal: null,
    drift: rnd() * TAU,
    guard: 0,
  };
  a.len = length(a);
  a.phase = phase(a);
  log(
    a,
    l.t,
    parent ? "Offspring of #" + parent.id : "First seen in " + zones[zone(x)],
  );
  l.all.push(a);
  return a;
}
function length(a) {
  const s = S[a.i];
  return (
    s.len *
    (s.producer
      ? 0.62 + 0.38 * clamp(a.age / s.mature)
      : clamp(0.012 + 1 - Math.exp((-0.89 * a.age) / s.mature), 0.012, 1.05))
  );
}
export function create() {
  const l = {
    t: 132.39,
    all: [],
    serial: 0,
    news: [],
    focus: 1,
    kills: 0,
    births: 0,
    deaths: 0,
    immigrants: 0,
    patch: Array.from({ length: 12 }, () => ({
      detritus: 50,
      nutrients: 75,
      insects: 60,
    })),
    lastCensus: 132.39,
    grave: null,
  };
  for (const s of S)
    for (let j = 0; j < s.count; j++) {
      let x = rnd() * 120;
      if (s.i === 6)
        x = clamp(9 + Math.floor(j / 6) * 12 + (rnd() - 0.5) * 6, 0, 120);
      if (s.bed || s.air) x *= 0.72;
      const a = make(
        l,
        s.i,
        x,
        s.depth + (rnd() - 0.5) * (s.bed ? 0.08 : s.micro ? 0.8 : 0.5),
        s.mature * (0.28 + 2.2 * rnd()),
      );
      if (a.age > a.life * 0.75) a.age = a.life * 0.5;
      if (s.i === 6) a.y = 0.22 + 0.14 * rnd();
    }
  Object.assign(l.all[0], {
    x: 60,
    home: 60,
    y: 0.465,
    z: 0,
    age: 1280,
    face: 1,
    energy: 88,
    gut: 56,
    mode: "Cruising",
    log: [{ t: l.t, msg: "First seen in Timber Cove" }],
  });
  for (const [i, x, y, z] of [
    [1, 54, 0.33, 0.5],
    [5, 66, 0.65, 0.46],
    [3, 67, 0.34, 0.64],
    [6, 63.8, 0.41, 0.23],
    [6, 65, 0.37, 0.44],
    [6, 64.4, 0.31, 0.5],
    [10, 57, 0.96, 0.25],
    [19, 60, 0.42, 0.25],
    [16, 61, 0.45, 0.4],
  ])
    Object.assign(
      l.all.find((a) => a.i === i && !a.placed),
      { x, y, z, home: x, placed: true },
    );
  for (const a of l.all) {
    a.len = length(a);
    a.phase = phase(a);
    a.lastSpawn = S[a.i].micro
      ? l.t - rnd() * S[a.i].mature
      : l.t - rnd() * 460;
    if (a.placed) a.log[0].msg = "First seen in Timber Cove";
  }
  return l;
}
export const active = (l) =>
  l.all.find((a) => a.id === l.focus && !a.dead) || l.grave;
const patch = (l, a) => l.patch[Math.min(11, Math.floor(a.x / 10))];
function death(l, a, cause, killer) {
  a.dead = cause;
  a.killer = killer?.id;
  a.mode = "Dead";
  a.hp = 0;
  l.deaths++;
  log(a, l.t, cause);
  if (!killer) {
    patch(l, a).detritus += S[a.i].micro ? 1 : 9;
    event(l, S[a.i].name + " #" + a.id + " died · " + cause, a);
  }
  if (l.focus === a.id) l.grave = a;
}
function eat(l, a, b) {
  const text = S[a.i].name + " #" + a.id + " ate " + S[b.i].name + " #" + b.id;
  a.target = null;
  a.gut = clamp(a.gut + (S[b.i].micro && !S[a.i].micro ? 22 : 51), 0, 100);
  a.meal = { x: b.x, y: b.y, t: l.t };
  a.feed++;
  a.mode = "Feeding";
  a.chain = [...b.chain.slice(-5), [b.i, b.id]];
  const path = [...a.chain, [a.i, a.id]];
  if (path.length >= (l.best?.length || 0)) l.best = path;
  if (a.id === l.focus || b.id === l.focus)
    l.strike = { who: a.id, prey: b.id, i: b.i, t: l.t };
  death(l, b, "Eaten by " + S[a.i].name + " #" + a.id, a);
  l.kills++;
  log(a, l.t, "Ate " + S[b.i].name + " #" + b.id);
  event(l, text, a, "meal", [...a.chain, [a.i, a.id]]);
  a.goal = null;
}
function graze(l, a) {
  let p = patch(l, a),
    i = a.i;
  const resource =
    [7, 10, 11, 8].includes(i) || tad(a) || i >= 16 ? "detritus" : "insects";
  if ([4, 12, 14, 0].includes(i) && a.len > 4) return false;
  if (resource === "detritus" && i < 16 && a.y < 0.6 && !tad(a)) return false;
  if (p[resource] < 2) return false;
  p[resource] -= S[i].micro ? 0.2 : 2;
  a.gut = Math.min(100, a.gut + 22);
  a.chain = [];
  a.feed++;
  a.meal = { x: a.x, y: a.y, t: l.t };
  log(
    a,
    l.t,
    resource === "insects"
      ? "Fed on insect larvae"
      : "Grazed biofilm and organic particles",
  );
  return true;
}
export function feed(l, a) {
  if (a.dead || isEgg(a)) return "No feeding at this stage";
  if (S[a.i].producer)
    return water(l.t, a).light > 0.1
      ? "Capturing light automatically"
      : "Photosynthesis resumes at sunrise";
  if (a.gut > 88) return "Digesting a full meal";
  let { prey, d } = nearest(l, a);
  if (prey && d <= reach(a) * 1.48) {
    eat(l, a, prey);
    return "Ate " + S[prey.i].name + " #" + prey.id;
  }
  if (graze(l, a)) return a.log[0].msg;
  return prey
    ? "Move " +
        (prey.x > a.x ? "right" : "left") +
        (Math.abs(prey.y - a.y) > 0.16
          ? prey.y < a.y
            ? " and up"
            : " and down"
          : "") +
        " toward " +
        S[prey.i].name
    : "No suitable prey nearby";
}
function spawn(l, a, counts) {
  const s = S[a.i],
    i = a.i,
    t = l.t;
  if (
    a.age < s.mature ||
    a.energy < 53 ||
    a.oxy < 36 ||
    a.sex === "Male" ||
    month(t) < s.start ||
    month(t) > s.end ||
    counts[i] >= s.count * 1.55
  )
    return;
  const cooldown = s.producer
    ? s.mature
    : i === 18
      ? 1
      : s.micro
        ? 5
        : i === 10 || i === 11
          ? 45
          : [1, 6, 15].includes(i)
            ? 38
            : 240;
  if (t - a.lastSpawn < cooldown) return;
  let mate;
  if (!s.micro && i !== 11) {
    mate = l.all.find(
      (b) =>
        !b.dead &&
        b.i === i &&
        b.sex === "Male" &&
        b.age >= s.mature &&
        Math.abs(a.x - b.x) < 32,
    );
    if (!mate) return;
  }
  if (s.producer && water(t, a).light < 0.2) return;
  let n = s.producer ? 1 : s.micro ? 2 : i === 6 ? 6 : 3;
  for (let j = 0; j < n; j++) {
    let child = make(
      l,
      i,
      clamp(a.x + (rnd() - 0.5) * 2, 0, 120),
      s.micro ? a.y : s.air ? 0.03 : 0.91,
      0,
      a,
    );
    child.gut = 65;
    child.energy = 83;
    child.father = mate?.id;
    counts[i]++;
    l.births++;
    a.born++;
  }
  if (mate) mate.born += n;
  if (mate && [0, 1, 2, 3, 5, 14, 15].includes(i)) {
    mate.guard = t + s.hatch + 3;
    mate.nest = a.x;
    log(mate, t, "Guarding a nest near " + zones[zone(a.x)]);
  }
  a.lastSpawn = t;
  a.energy -= s.micro ? 8 : 14;
  const msg = s.producer
    ? "Produced a daughter cell"
    : "Produced " + n + " modeled offspring";
  log(a, t, msg);
  if (!s.micro) event(l, s.name + " #" + a.id + " · " + msg, a);
}
function choose(l, a, near, env) {
  const s = S[a.i],
    i = a.i,
    hungry = a.gut < 29 && a.energy < 91,
    food = diet(a);
  let risk,
    prey,
    rd = 3.1,
    pd = 9,
    peer,
    cd = 6;
  if (!s.producer)
    for (const b of near) {
      if (a === b || b.dead) continue;
      let dx = Math.abs(b.x - a.x);
      if (dx > 9) continue;
      if (hungry && dx < pd && edible(a, b, food)) {
        let d = distance(a, b);
        if (d < pd) {
          prey = b;
          pd = d;
        }
      }
      if (
        dx < rd &&
        b.gut < 35 &&
        S[b.i].food.includes(i) &&
        !s.producer &&
        edible(b, a, diet(b))
      ) {
        let d = distance(a, b);
        if (d < rd) {
          risk = b;
          rd = d;
        }
      }
      if (s.school && b.i === i && dx < cd) {
        let d = distance(a, b);
        if (d < cd) {
          cd = d;
          peer = b;
        }
      }
    }
  a.target = null;
  const go = (x, y, mode) => {
    a.goal = { x, y };
    a.mode = mode;
  };
  if ((s.air && !tad(a) && a.oxy < 54) || (i === 4 && a.oxy < 60))
    return go(a.x, 0.015, "Surfacing");
  if (a.oxy < 32) return go(a.x, 0.08, "Seeking oxygen");
  if (risk && !s.bed) {
    if (!a.avoid || l.t - a.avoid.t > 0.12)
      log(a, l.t, "Fled " + S[risk.i].name + " near " + zones[zone(a.x)]);
    a.avoid = { x: risk.x, y: risk.y, t: l.t };
    a.stress = Math.min(100, a.stress + 6);
    return go(
      a.x + (a.x > risk.x ? 4 : -4),
      clamp(a.y + (a.y > risk.y ? 0.16 : -0.16)),
      "Escaping",
    );
  }
  if (i === 10 && a.age % 29 < 0.6) return go(a.x, 0.96, "Molting");
  if (i === 8 && env.light > 0.5 && a.oxy < 81)
    return go(a.x, 0.018, "Basking");
  if (a.guard > l.t) return go(a.nest, 0.86, "Guarding nest");
  if (s.producer)
    return go(
      a.x + env.current * 3,
      clamp(
        (i === 19 ? 0.24 : i === 20 ? 0.77 : 0.39) +
          0.17 * sin(a.drift + l.t * 4) +
          0.085 * sin(4 * a.drift),
        0.025,
        0.97,
      ),
      env.light > 0.15 ? "Photosynthesizing" : "Respiring",
    );
  if (prey && l.t >= (a.retry ?? 0)) {
    a.target = prey.id;
    if (pd < reach(a)) {
      // An attack is a chance event. Vegetation and nearby schoolmates provide refuge.
      let cover = zone(prey.x) === 0 ? 0.28 : zone(prey.x) === 1 ? 0.16 : 0.05;
      const grouped =
        S[prey.i].school &&
        near.some(
          (b) =>
            !b.dead && b !== prey && b.i === prey.i && distance(b, prey) < 3.5,
        );
      if (
        !S[prey.i].micro &&
        !isEgg(prey) &&
        rnd() < cover + (grouped ? 0.29 : 0) + (S[prey.i].bed ? 0.38 : 0)
      ) {
        a.retry = l.t + 0.29;
        a.energy = Math.max(0, a.energy - 1);
        a.target = null;
        prey.avoid = { x: a.x, y: a.y, t: l.t };
        log(prey, l.t, "Escaped " + s.name + " #" + a.id);
        log(a, l.t, "Lost " + S[prey.i].name + " in cover");
        return go(a.x, a.y, "Recovering");
      }
      eat(l, a, prey);
      return;
    }
    return go(prey.x, prey.y, s.micro ? "Filtering" : "Hunting");
  }
  if (hungry && a.gut < 15 && graze(l, a)) return go(a.x, a.y, "Foraging");
  if (hungry && a.meal && l.t - a.meal.t < 3 && Math.abs(a.meal.x - a.x) > 1)
    return go(a.meal.x, a.meal.y, "Returning to food");
  if (a.avoid && l.t - a.avoid.t < 0.08 && Math.abs(a.avoid.x - a.x) < 3)
    return go(a.x + (a.x > a.avoid.x ? 3 : -3), s.depth, "Seeking cover");
  if (peer && cd > 1.2 && cd < 5)
    return go(
      peer.x + peer.face * 1.3,
      peer.y + ((a.id % 3) - 1) * 0.08,
      "Schooling",
    );
  const u = l.t * 12 + a.drift;
  let preferred = s.depth + (s.micro ? 0.22 * (env.light - 0.5) : 0);
  if (hungry && [7, 8, 10, 11].includes(i)) preferred = 0.92;
  go(
    clamp(a.home + sin(u) * 7, 1, 119),
    clamp(preferred + sin(u * 1.4) * 0.13, 0.03, 0.97),
    hungry
      ? "Searching"
      : env.temp < 12
        ? "Winter rest"
        : a.gut > 68
          ? "Digesting"
          : env.light < 0.1 && ![2, 14].includes(i)
            ? "Resting"
            : "Cruising",
  );
}
// Ecology is integrated in model days. Steering uses visible seconds at normal speed.
export function step(l, seconds, speed = 1, input = {}) {
  const dt = (seconds * speed) / 120,
    motion = seconds * Math.pow(speed, 0.55);
  l.t += dt;
  const census = l.t - l.lastCensus >= 0.2;
  let counts = S.map(() => 0),
    bins = Array.from({ length: 12 }, () => []);
  for (const a of l.all)
    if (!a.dead) {
      counts[a.i]++;
      bins[Math.min(11, (a.x / 10) | 0)].push(a);
    }
  const around = bins.map((b, i) => [
    ...(bins[i - 1] || []),
    ...b,
    ...(bins[i + 1] || []),
  ]);
  for (const p of l.patch) {
    const decay = Math.min(p.detritus, dt * p.detritus * 0.14);
    p.detritus = clamp(p.detritus - decay + dt * 6, 0, 180);
    p.nutrients = clamp(p.nutrients + decay * 0.46 + dt * 1.8, 0, 100);
    p.insects = Math.min(100, p.insects + dt * 7);
  }
  const n = l.all.length;
  for (let j = 0; j < n; j++) {
    const a = l.all[j];
    if (a.dead) continue;
    const s = S[a.i],
      env = water(l.t, a),
      i = a.i,
      p = patch(l, a),
      controlled = input.manual && l.focus === a.id;
    a.age += dt;
    a.len = length(a);
    if (l.focus === a.id) {
      const now = stateOf(a);
      if (now !== a.history?.[0]?.state) {
        a.history ??= [];
        a.history.unshift({ t: l.t, state: now });
        if (a.history.length > 36) a.history.pop();
      }
    }
    if (a.age >= a.life) {
      death(l, a, s.producer ? "Cell turnover" : "Old age");
      continue;
    }
    let ph = phase(a);
    if (a.phase !== ph) {
      log(a, l.t, "Entered " + stage(a) + " stage");
      a.phase = ph;
    }
    if (isEgg(a)) {
      a.mode = i === 8 ? "Incubating ashore" : "Incubating";
      a.energy = Math.max(30, a.energy - (16 * dt) / s.hatch);
      a.oxy = clamp(
        a.oxy +
          dt * ((i === 8 ? 100 : Math.min(100, env.oxygen * 15)) - a.oxy) * 3,
        0,
        100,
      );
      continue;
    }
    if (controlled) {
      a.goal = null;
      a.target = null;
      a.mode =
        input.x || input.y
          ? input.fast && a.energy > 12
            ? "Bursting"
            : s.bed
              ? "Crawling"
              : "Moving"
          : "Holding position";
    } else if (!a.goal || l.t >= (a.next || 0)) {
      choose(l, a, around[Math.min(11, (a.x / 10) | 0)], env);
      a.next = l.t + 0.004 + rnd() * 0.007;
    }
    const burst =
      controlled && input.fast && a.energy > 12 && (input.x || input.y);
    const speedLimit =
      (s.micro ? 0.65 : s.bed ? 0.32 : 1.35) *
      (0.42 + (0.58 * a.oxy) / 100) *
      (0.55 + (0.45 * a.hp) / 100);
    let dx = controlled ? input.x || 0 : a.goal ? a.goal.x - a.x : 0,
      dy = controlled ? input.y || 0 : a.goal ? (a.goal.y - a.y) * 8 : 0;
    const force = controlled
      ? burst
        ? 3.5
        : 1.7
      : a.mode === "Escaping"
        ? 1.12
        : a.mode === "Hunting"
          ? 0.83
          : a.mode === "Surfacing"
            ? 1.5
            : a.mode === "Resting"
              ? 0.09
              : 0.27;
    let f = (force * speedLimit) / Math.max(1, Math.hypot(dx, dy)),
      k = 1 - Math.exp(-motion * (controlled ? 5 : 1.6));
    a.vx += (dx * f - a.vx) * k;
    a.vy += (dy * f - a.vy) * k;
    if (Math.abs(a.vx) > 0.05) a.face = Math.sign(a.vx);
    let old = zone(a.x);
    a.x = clamp(
      a.x + (a.vx + env.current * (s.micro ? 0.22 : 0.045)) * motion,
      0,
      120,
    );
    a.y = clamp(a.y + (a.vy * motion) / 8, s.bed ? 0.76 : 0.015, 0.985);
    if (old !== zone(a.x)) log(a, l.t, "Entered " + zones[zone(a.x)]);
    if (controlled) a.home = a.x;
    let effort = Math.hypot(a.vx, a.vy),
      cost =
        (s.micro ? 18 : 5.8) * (0.6 + env.temp / 44) +
        effort * 2.6 +
        (burst ? 96 : 0);
    const air = s.air && !tad(a);
    if (air) a.oxy += dt * (a.y < 0.09 ? 2200 : i === 9 ? -76 : -135);
    else
      a.oxy +=
        dt * (clamp(env.oxygen / 6.3) * 100 - a.oxy) * 9 -
        dt * effort * (burst ? 95 : 12);
    if (i === 4 && a.y < 0.08) a.oxy += dt * 500;
    a.oxy = clamp(a.oxy, 0, 100);
    a.stress = clamp(
      a.stress + dt * ((a.oxy < 40 ? 65 : 0) + (burst ? 35 : -23)),
      0,
      100,
    );
    if (s.producer) {
      const gain =
        env.light *
        clamp(1 - depth(a) * 0.065, 0.18, 1) *
        clamp(p.nutrients / 20) *
        126 *
        dt;
      a.gut = clamp(a.gut + gain, 0, 100);
      p.nutrients = Math.max(0, p.nutrients - gain * 0.012);
    }
    // Relative oxygen delivery and clearance. These are dimensionless indices.
    const cardiac = s.fish || s.air || [10, 11, 16].includes(i);
    const delivery = cardiac
      ? clamp((a.oxy * 0.85 + effort * 12) * (0.45 + 0.0055 * a.hp), 0, 100)
      : a.oxy;
    a.flow = clamp(
      (a.flow ?? 76) + (delivery - (a.flow ?? 76)) * clamp(dt * 22),
      0,
      100,
    );
    const absorbed = Math.min(
      a.gut,
      dt * (s.micro ? 44 : 13) * (0.18 + (0.82 * a.flow) / 100),
    );
    a.waste = clamp(
      (a.waste ?? 4) +
        dt * (cost * 0.55 + effort * 9 - (a.waste ?? 4) * a.flow * 0.018) +
        absorbed * 0.25,
      0,
      100,
    );
    if (a.waste > 45) a.stress = clamp(a.stress + dt * (a.waste - 45), 0, 100);
    a.gut -= absorbed;
    p.detritus += absorbed * 0.018;
    a.energy = clamp(
      a.energy + absorbed * 0.84 - dt * (cost + a.stress * 0.018),
      0,
      100,
    );
    a.store = clamp(a.store + dt * (a.energy > 70 ? 4 : -3), 0, 100);
    if (a.energy < 15 && a.store > 0) {
      let v = Math.min(a.store, dt * 4);
      a.energy += v;
      a.store -= v;
    }
    const coldStress = i === 6 && env.temp < 10;
    let damage =
      (a.waste > 85 ? 15 : 0) +
      (a.oxy < 15 ? 88 : 0) +
      (a.energy < 1 ? 24 : 0) +
      (coldStress ? 8 : 0);
    a.hp = clamp(
      a.hp + dt * (damage ? -damage : a.energy > 40 ? 4 : 0),
      0,
      100,
    );
    if (!a.hp) {
      death(
        l,
        a,
        a.oxy < 15
          ? "Oxygen depletion"
          : a.energy < 1
            ? "Starvation"
            : coldStress
              ? "Cold stress"
              : "Metabolic waste",
      );
      continue;
    }
    if (census) spawn(l, a, counts);
  }
  l.all = l.all.filter((a) => !a.dead);
  if (census) {
    l.lastCensus = l.t;
    // The cove exchanges organisms with the rest of the reservoir.
    for (const s of S)
      if (counts[s.i] < s.count * 0.67 && rnd() < (s.micro ? 0.94 : 0.26)) {
        let x = rnd() * 120;
        const arrivals =
          s.i === 6 ? 4 : s.i === 10 || s.i === 11 || s.i === 16 ? 2 : 1;
        for (let k = 0; k < arrivals; k++) {
          const a = make(
            l,
            s.i,
            clamp(x + k * 0.75, 0, 120),
            clamp(s.depth + (rnd() - 0.5) * 0.13, 0.02, 0.98),
            s.mature * (0.45 + rnd() * 1.5),
          );
          l.immigrants++;
          log(a, l.t, "Arrived from open water");
        }
      }
  }
}

export function stateOf(a) {
  if (a.dead) return "Dead";
  const s = S[a.i];
  const condition = isEgg(a)
    ? a.age / s.hatch < 0.4
      ? "Embryogenesis"
      : a.age / s.hatch < 0.85
        ? "Organ development"
        : "Hatching"
    : a.hp < 40
      ? "Injured"
      : a.oxy < 30
        ? "Oxygen debt"
        : a.energy < 15
          ? "Starving"
          : a.stress > 55
            ? "Acute stress"
            : a.waste > 48
              ? "Metabolic strain"
              : a.energy < 38
                ? "Drawing reserves"
                : s.producer
                  ? a.gut > 70
                    ? "Sugar storage"
                    : "Cell metabolism"
                  : a.gut > 85
                    ? "Satiated"
                    : a.gut < 12
                      ? "Hungry"
                      : a.age < s.mature
                        ? "Growing"
                        : a.energy > 80
                          ? "Well nourished"
                          : "Maintaining condition";
  return stage(a) + " · " + condition + " · " + a.mode;
}
