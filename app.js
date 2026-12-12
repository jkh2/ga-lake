import { S, zones, sources } from "./species.js";
import {
  create,
  stateOf,
  step,
  active,
  feed,
  nearest,
  diet,
  phase,
  stages,
  stage,
  clamp,
  zone,
  water,
  depth,
  ageText,
  sizeText,
  month,
  isEgg,
  reach,
} from "./lake.js";
import { render, minimap, hit, graphics, spriteURL } from "./render.js";
import { icon } from "./icons.js";
const $ = (id) => document.getElementById(id),
  set = (id, t) => {
    if ($(id).textContent !== t) $(id).textContent = t;
  };
const panel = $("panel"),
  content = $("content"),
  key = "oconee-lake-v1";
document
  .querySelectorAll("[data-icon]")
  .forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
let lake,
  opts = { labels: false, zoom: 1 },
  paused = false,
  speed = 1,
  manual = false,
  held = new Set(),
  timer,
  selection,
  oldMacro,
  buffer = 0,
  audio = null,
  vol = null,
  failed = false;
try {
  let save = JSON.parse(localStorage.getItem(key));
  if (save?.lake && active(save.lake)) {
    lake = save.lake;
    opts = save.opts;
  }
} catch {}
lake ??= create();
let a = active(lake);
const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const date = (t) =>
  months[month(t) - 1] +
  " " +
  ((Math.floor(t) % 30) + 1) +
  ", Year " +
  (1 + Math.floor(t / 360));
const time = (t) => {
  let m = Math.floor((t % 1) * 1440);
  return (
    (Math.floor(m / 60) % 12 || 12) +
    ":" +
    String(m % 60).padStart(2, "0") +
    (m < 720 ? " AM" : " PM")
  );
};
const picture = (i) => '<img alt="" src="' + spriteURL(i) + '">';
const btn = (txt, act, cls = "secondary") =>
  '<button class="' + cls + '" data-action="' + act + '">' + txt + "</button>";
const row = (txt, val) =>
  '<div class="row"><span>' + txt + "</span><strong>" + val + "</strong></div>";
const tabs = (items, act, current) =>
  '<div class="tabs">' +
  items.map((s, j) => btn(s, act + j, current === j ? "active" : "")).join("") +
  "</div>";
const fmt = (a) => stage(a) + " · " + ageText(a) + " · " + sizeText(a);
function toast(msg) {
  set("toast", msg);
  $("toast").hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => ($("toast").hidden = true), 2900);
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify({ lake, opts }));
    failed = false;
  } catch {
    if (!failed)
      toast("Browser storage unavailable. This session will not persist.");
    failed = true;
  }
}
function show(title, html, live = false) {
  held.clear();
  pointer = null;
  $("rates").hidden = true;
  set("ptitle", title);
  content.innerHTML = html;
  content.scrollTop = 0;
  panel.dataset.live = live ? "yes" : "no";
  $("marker").hidden = true;
  if (!panel.open) panel.showModal();
}
function close() {
  panel.close();
  held.clear();
  save();
}
function focus(b) {
  if (!b || b.dead) {
    toast("This individual is no longer alive");
    return;
  }
  if (!S[a.i].micro) oldMacro = a.id;
  a = b;
  lake.focus = b.id;
  buffer = 0;
  lake.grave = null;
  manual = false;
  $("end").hidden = true;
  close();
  sync();
}
function pick(i, x = a.x) {
  return lake.all
    .filter((b) => b.i === i)
    .sort(
      (b, c) =>
        Number(isEgg(b)) - Number(isEgg(c)) ||
        Math.abs(b.x - x) - Math.abs(c.x - x),
    )[0];
}
function toggleLens() {
  if (S[a.i].micro)
    focus(lake.all.find((b) => b.id === oldMacro) || pick(6) || pick(0));
  else {
    focus(pick(16) || pick(17) || pick(19));
    toast("Plankton lens · sizes magnified independently");
  }
}
function switchTo(delta) {
  for (let n = 1; n <= S.length; n++) {
    let b = pick((a.i + delta * n + S.length) % S.length);
    if (b) return focus(b);
  }
}
function sync() {
  const s = S[a.i],
    env = water(lake.t, a);
  set("clock", time(lake.t));
  set("date", date(lake.t));
  set("depth", depth(a).toFixed(1) + " m");
  set("temp", env.temp.toFixed(1) + " °C");
  set("oxygen", env.oxygen.toFixed(1) + " mg/L");
  let sun = env.light > 0.4 ? "sun" : env.light > 0 ? "sunrise" : "moon";
  if ($("sun").dataset.name !== sun) {
    $("sun").innerHTML = icon(sun);
    $("sun").dataset.name = sun;
  }
  set("name", s.name);
  set("latin", s.latin);
  set("zone", zones[zone(a.x)]);
  $("detail").innerHTML =
    "<b>" +
    stage(a) +
    "</b><span></span>" +
    ageText(a) +
    "<span></span>" +
    sizeText(a);
  for (const k of ["hp", "energy", "oxy"]) {
    $(k).value = a[k];
    set(k + "Val", Math.round(a[k]) + "%");
  }
  $("mode").querySelector("span").textContent = paused
    ? "Paused"
    : (manual ? "Control" : "Observe") + " · " + a.mode;
  $("mode").querySelector("i").innerHTML = icon(
    paused ? "pause" : manual ? "move" : "eye",
  );
  $("mode").title = paused
    ? "Resume"
    : manual
      ? "Return to observation"
      : "Take control";
  set("autotext", manual ? "Observe" : "Control");
  $("labels").classList.toggle("active", opts.labels);
  $("lens").classList.toggle("active", s.micro);
  $("lens").title = s.micro ? "Return to lake (M)" : "Plankton lens (M)";
  minimap(lake, a);
  if (a.dead && $("end").hidden) {
    $("end").hidden = false;
    save();
    $("end").innerHTML =
      "<h2>" +
      s.name +
      " #" +
      a.id +
      "</h2><p>" +
      a.dead +
      " · " +
      ageText(a) +
      "</p>" +
      (a.killer
        ? btn("Follow predator", "follow:" + a.killer, "primary")
        : "") +
      btn("Choose an organism", "guide") +
      btn("Life history", "history");
  }
}
function pause() {
  if (a.dead) return;
  paused = !paused;
  $("pause").innerHTML = icon(paused ? "play" : "pause");
  $("pause").title = paused ? "Resume (Space)" : "Pause (Space)";
  sync();
}
function rate(n) {
  speed = n;
  $("rate").innerHTML = n + "×" + icon("chevron-down");
  $("rates").hidden = true;
  if (n > 1 && manual) manual = false;
  if (paused) pause();
}
function rates() {
  $("rates").hidden = !$("rates").hidden;
  $("rates").innerHTML = [1, 10, 60, 360]
    .map((n, i) =>
      btn(
        n +
          "× <small>" +
          ["1 hour", "6 minutes", "1 minute", "10 seconds"][i] +
          " / month</small>",
        "rate:" + n,
        n === speed ? "active" : "",
      ),
    )
    .join("");
}
function control() {
  if (!paused && isEgg(a)) {
    toast("Incubating · movement starts after hatching");
    return;
  }
  if (paused) {
    pause();
    return;
  }
  manual = !manual;
  if (manual && speed > 1) {
    rate(1);
    toast("Control restored at 1×");
  }
  sync();
}
function feeding() {
  if (paused || a.dead) return;
  if (speed > 1) rate(1);
  let prev = lake.kills;
  toast(feed(lake, a));
  lastMeal = lake.strike?.t;
  if (prev !== lake.kills) {
    lake.all = lake.all.filter((b) => !b.dead);
    save();
  }
  sync();
}
function guide(filter = 0) {
  const counts = S.map(() => 0);
  for (const b of lake.all) counts[b.i]++;
  show(
    "Field guide",
    tabs(["All 22", "Fish", "Other animals", "Plankton"], "guide:", filter) +
      '<input class="search" id="search" aria-label="Search species" placeholder="Find an organism"><div id="roster"></div>' +
      btn("Research & model notes", "research"),
  );
  function fill() {
    const val = $("search").value.trim().toLowerCase();
    $("roster").innerHTML =
      S.filter(
        (s) =>
          (s.name + " " + s.latin + " " + s.role).toLowerCase().includes(val) &&
          [true, s.fish, !s.fish && !s.micro, s.micro][filter],
      )
        .map((s) =>
          btn(
            picture(s.i) +
              "<span><strong>" +
              s.name +
              "</strong><small>" +
              s.role +
              "</small></span><small>" +
              counts[s.i] +
              " living</small>" +
              icon("chevron-right"),
            "species:" + s.i,
            "row",
          ),
        )
        .join("") || "<p>No matches in this community.</p>";
  }
  fill();
  $("search").oninput = fill;
}
function hero(s, sub) {
  return (
    '<div class="hero">' +
    picture(s.i) +
    "<div><h2>" +
    s.name +
    "</h2><em>" +
    s.latin +
    "</em><small>" +
    sub +
    "</small></div></div>"
  );
}
const tags = (ids) =>
  '<div class="tags">' +
  ids.map((i) => btn(S[i].name, "species:" + i, "")).join("") +
  "</div>";
function species(i) {
  const s = S[i],
    b = pick(i),
    list = lake.all.filter((o) => o.i === i);
  show(
    "Species profile",
    hero(s, s.role) +
      "<p>" +
      s.note +
      "</p>" +
      (b
        ? btn("Follow " + s.name, "follow:" + b.id, "primary")
        : "<p>Currently absent from the cove.</p>") +
      btn("Field guide", "guide") +
      "<h3>Food in this model</h3>" +
      (s.producer
        ? "<p>Sunlight, dissolved nutrients and carbon dioxide support growth.</p>"
        : tags(s.food)) +
      "<h3>Life cycle</h3><p>" +
      stages(i).join(" · ") +
      "</p>" +
      row(
        "Reproductive season",
        s.micro
          ? "Year-round"
          : months[s.start - 1] + " – " + months[s.end - 1],
      ) +
      row("Maturity in this scenario", ageText({ age: s.mature })) +
      row("Reference size", sizeText(s)) +
      "<h3>Living individuals · " +
      list.length +
      "</h3><small>Select one to observe it. Move to take control.</small>" +
      list
        .map((o) =>
          btn(
            "<span>#" +
              o.id +
              " · " +
              fmt(o) +
              "<small>" +
              zones[zone(o.x)] +
              " · " +
              o.mode +
              "</small></span>" +
              icon("eye"),
            "follow:" + o.id,
            "row",
          ),
        )
        .join(""),
  );
}
function inspect(tab = 0) {
  selection = tab;
  const s = S[a.i];
  show(
    "Organism #" + a.id,
    hero(s, fmt(a)) +
      tabs(["Anatomy", "Life cycle", "Memory"], "inspect:", tab) +
      '<section id="vbody"></section>' +
      btn("Species profile", "species:" + a.i) +
      btn("Food web", "web"),
    true,
  );
  updateBody();
}
function updateBody() {
  const s = S[a.i],
    env = water(lake.t, a);
  const meter = (label, v) =>
    '<div class="row"><span>' +
    label +
    '</span><meter min="0" max="100" value="' +
    v +
    '"></meter> ' +
    Math.round(v) +
    "%</div>";
  const breathing = s.producer
    ? "Cell respiration"
    : s.air
      ? a.i === 9
        ? "Skin & lungs"
        : "Lungs"
      : a.i === 4
        ? "Gills & air bladder"
        : a.i === 11
          ? "Mantle cavity"
          : s.micro
            ? "Diffusion"
            : "Gills";
  let out = "";
  if (selection === 0)
    out =
      "<p>" +
      s.note +
      "</p>" +
      meter(breathing + " · oxygen", a.oxy) +
      meter(
        s.producer
          ? "Stored sugars"
          : a.i === 18
            ? "Mastax & gut"
            : "Digestive tract",
        a.gut,
      ) +
      meter(
        s.fish || s.air || [10, 11, 16].includes(a.i)
          ? "Circulation · delivery"
          : "Oxygen delivery",
        a.flow ?? 76,
      ) +
      meter("Metabolic waste", a.waste ?? 4) +
      meter("Available energy", a.energy) +
      meter(s.producer ? "Starch reserve" : "Energy reserve", a.store) +
      meter("Stress", a.stress) +
      meter("Tissue health", a.hp) +
      "<p>" +
      (s.producer
        ? "Light replenishes sugars. Respiration continues after dark."
        : s.air
          ? "Return to the surface to replenish oxygen."
          : "Low oxygen slows digestion and movement. Bursts raise oxygen demand.") +
      " These linked values approximate physiology.</p>" +
      row("Current activity", a.mode) +
      row(
        "Water current",
        Math.abs(env.current).toFixed(2) +
          " · " +
          (env.current > 0 ? "east" : "west"),
      );
  if (selection === 1)
    out =
      '<div class="tags">' +
      stages(a.i)
        .map((n, j) =>
          j === phase(a) ? "<b>" + n + "</b>" : "<span>" + n + "</span>",
        )
        .join("") +
      "</div>" +
      row("Age", ageText(a)) +
      row("Length", sizeText(a)) +
      (a.sex ? row("Sex", a.sex) : "") +
      row(
        "Parents",
        a.parent
          ? "#" + a.parent + (a.father ? " and #" + a.father : "")
          : "Not observed",
      ) +
      row("Offspring", a.born) +
      row("Meals", a.feed) +
      row("Current state", stateOf(a)) +
      "<h3>Surviving offspring</h3>" +
      (lake.all
        .filter((b) => b.parent === a.id || b.father === a.id)
        .map((b) => btn("#" + b.id + " · " + stage(b), "follow:" + b.id))
        .join("") || "<p>None recorded in this area.</p>") +
      "<h3>Observed transitions</h3>" +
      (a.history || []).map((e) => row(e.state, time(e.t))).join("");
  if (selection === 2)
    out =
      "<p>" +
      (s.producer
        ? "This is a record of cell history."
        : "Recent food and threat locations influence where this animal goes next.") +
      "</p>" +
      a.log
        .map(
          (e) =>
            '<div class="row"><span>' +
            e.msg +
            "</span><small>" +
            date(e.t) +
            "<br>" +
            time(e.t) +
            "</small></div>",
        )
        .join("");
  if ($("vbody")) $("vbody").innerHTML = out;
}
function chain(nodes) {
  return (
    '<div class="chain">' +
    nodes
      .map(([i, id]) =>
        btn(
          picture(i) + S[i].name + (id ? " #" + id : ""),
          id && lake.all.some((b) => b.id === id)
            ? "follow:" + id
            : "species:" + i,
          "",
        ),
      )
      .join(icon("chevron-right")) +
    "</div>"
  );
}
function huntOptions() {
  const hunts = lake.all.filter(
    (b) => b.target && lake.all.some((p) => p.id === b.target),
  );
  const rows = hunts
    .sort((x, y) => y.len - x.len)
    .slice(0, 12)
    .map((b) => {
      const p = lake.all.find((p) => p.id === b.target);
      return btn(
        picture(b.i) +
          "<span><strong>" +
          S[b.i].name +
          " #" +
          b.id +
          "</strong><small>Chasing " +
          S[p.i].name +
          " #" +
          p.id +
          "</small></span>" +
          icon("eye"),
        "hunt:" + b.id,
        "row",
      );
    })
    .join("");
  return (
    "<h3>Live pursuits</h3>" +
    (rows
      ? "<small>Follow a hunter at 1×. The ring marks its target.</small>" +
        rows
      : "<p>No active pursuits. Let the lake run and check again.</p>")
  );
}
function web() {
  const meals = lake.news.filter((e) => e.kind === "meal"),
    s = S[a.i],
    enemies = S.filter((t) => t.food.includes(a.i));
  show(
    "Food web",
    "<small>EXAMPLE PATH · FOOD TO CONSUMER</small>" +
      chain([[19], [16], [6], [0]]) +
      "<p>Choose a link to see who eats whom. A meal passes the prey’s most recent feeding history to its predator.</p><h3>" +
      s.name +
      " #" +
      a.id +
      "</h3>" +
      (a.chain.length
        ? chain([...a.chain, [a.i, a.id]])
        : "<p>No prey recorded yet.</p>") +
      (diet(a).length ? "<h3>Potential prey</h3>" + tags(diet(a)) : "") +
      (enemies.length
        ? "<h3>Potential predators</h3>" + tags(enemies.map((t) => t.i))
        : "") +
      huntOptions() +
      "<h3>Longest recorded feeding path</h3>" +
      (lake.best ? chain(lake.best) : "<p>Waiting for the first meal.</p>") +
      row("Living individuals", lake.all.length) +
      row("Births including cell divisions", lake.births) +
      row("Predation events", lake.kills) +
      row("Other deaths", lake.deaths - lake.kills) +
      row("Arrivals from open water", lake.immigrants) +
      "<h3>Recent meals</h3><small>Select a living predator to follow it. This view pauses time.</small>" +
      meals
        .slice(0, 30)
        .map((e) =>
          btn(
            "<span>" +
              e.msg +
              "<small>" +
              date(e.t) +
              " · " +
              time(e.t) +
              "</small></span>" +
              icon("eye"),
            lake.all.some((b) => b.id === e.id)
              ? "follow:" + e.id
              : "species:" + e.i,
            "row",
          ),
        )
        .join(""),
  );
}
function habitat() {
  show(
    "Lake habitats",
    "<p>Swim horizontally between three connected habitats. Select one to follow a local resident.</p>" +
      zones
        .map((z, i) => {
          const list = lake.all.filter(
            (b) =>
              zone(b.x) === i && !isEgg(b) && S[b.i].micro === S[a.i].micro,
          );
          const b = list.find((b) => b.i === a.i) || list[0];
          return btn(
            '<div class="preview" style="background-image:url(art/' +
              ["shallows", "cove", "channel"][i] +
              '.webp)"></div><span><strong>' +
              z +
              "</strong><small>" +
              [
                "Plant cover and shallow water",
                "Submerged wood and gravel",
                "Deep water and stronger currents",
              ][i] +
              "</small><small>" +
              (b ? S[b.i].name + " #" + b.id : "No residents") +
              "</small></span>" +
              icon("eye"),
            b ? "follow:" + b.id : "guide",
            "row",
          );
        })
        .join("") +
      "<p>The locator shows nearby organisms across position and depth. Gold dots indicate possible food. The shoreline is illustrative.</p>" +
      row("Current habitat", zones[zone(a.x)]) +
      row("Local water depth", depth(a).toFixed(1) + " m") +
      row("Location along transect", a.x.toFixed(1) + " m"),
  );
}
function research() {
  show(
    "Research & model notes",
    "<p>This Georgia reservoir scene represents a 120 m transect inspired by Lake Oconee. The three habitat names, underwater visibility, terrain, current, temperature and oxygen profiles are illustrative.</p><h3>Evidence and assumptions</h3><p>Local surveys and Georgia DNR descriptions inform the fish roster and food preferences. Fish names follow regional reference usage. Other animals and the six plankton groups are representative examples. Their inclusion does not confirm a particular sighting.</p><p>One hour at 1× advances a 30-day month. All months have 30 days. Swimming is slowed for observation. Body sizes and encounters are magnified. The microscope shows a mixed sample of the same simulated water.</p><p>Each individual has age, condition, physiology and history. Stage and activity combine to form life states. Cells have event records, not cognition. Feeding represents a sample of much larger populations. The model tracks nutrient pools, biofilm, insect food, movement, reproduction and arrivals from outside the scene.</p><p>Organ functions, prey sizes, developmental timing, spawning windows and survival rates are simplified teaching assumptions. Early stages share illustrations where dedicated art is unavailable. This is an experiment, not a forecast of real abundance.</p><h3>Sources</h3>" +
      sources
        .map(
          ([name, url]) =>
            '<a class="row" target="_blank" rel="noopener" href="' +
            url +
            '"><span>' +
            name +
            "</span>" +
            icon("external-link") +
            "</a>",
        )
        .join("") +
      btn("Field guide", "guide"),
  );
}
function settings() {
  show(
    "Lake settings",
    "<h3>View</h3>" +
      row("Renderer", graphics) +
      row(
        "Camera zoom",
        btn(icon("minus"), "zoom:-1") +
          " " +
          Math.round(opts.zoom * 100) +
          "% " +
          btn(icon("plus"), "zoom:1"),
      ) +
      row("Species labels", btn(opts.labels ? "On" : "Off", "toggle")) +
      row("Automatic save", failed ? "Unavailable" : "This browser") +
      "<h3>Controls</h3><p>Click a living organism to follow it. Drag in the water to steer. Double-click the water to feed.</p>" +
      [
        ["W A S D / arrows", "Move and take control"],
        ["Q", "Observe or control"],
        ["Shift", "Burst while moving"],
        ["E", "Feed within reach"],
        ["Tab / Shift + Tab", "Cycle species"],
        ["I / G", "Inspect / field guide"],
        ["M / F / L", "Lens / food web / labels"],
        ["Space", "Pause or resume"],
        ["H", "Hide or show controls"],
        ["Esc", "Close a panel"],
      ]
        .map(([k, t]) => row(t, k))
        .join("") +
      "<p>The clock stops in a hidden tab. Time continues during inspection. Other panels pause the lake.</p>" +
      btn("Research & model notes", "research") +
      btn("Start a new lake", "reset", "secondary bad"),
  );
}
function dispatch(action) {
  const [act, id] = action.split(":"),
    n = Number(id) || 0;
  switch (act) {
    case "guide":
      guide(n);
      break;
    case "species":
      species(n);
      break;
    case "hunt":
      rate(1);
      focus(lake.all.find((b) => b.id === n));
      break;
    case "follow":
      focus(lake.all.find((b) => b.id === n));
      break;
    case "rate":
      rate(n);
      break;
    case "inspect":
      inspect(n);
      break;
    case "history":
      inspect(2);
      break;
    case "web":
      web();
      break;
    case "research":
      research();
      break;
    case "toggle":
      opts.labels = !opts.labels;
      settings();
      sync();
      break;
    case "zoom":
      opts.zoom = clamp(Math.round(opts.zoom * 10 + n) / 10, 0.7, 1.5);
      settings();
      break;
    case "reset":
      show(
        "Start over?",
        "<p>This will replace the lake and all its individual histories in this browser.</p>" +
          btn("Keep this lake", "cancel", "primary") +
          btn("Replace lake", "replace", "secondary bad"),
      );
      break;
    case "cancel":
      settings();
      break;
    case "replace":
      lake = create();
      a = active(lake);
      rate(1);
      focus(a);
      break;
  }
}
function sound() {
  if (!audio) {
    audio = new AudioContext();
    let buf = audio.createBuffer(1, audio.sampleRate * 5, audio.sampleRate),
      v = 0,
      data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      v = 0.985 * v + 0.07 * (Math.random() - 0.5);
      data[i] = v;
    }
    const src = audio.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    vol = audio.createGain();
    vol.gain.value = 0;
    const filter = audio.createBiquadFilter();
    filter.frequency.value = 530;
    src.connect(filter).connect(vol).connect(audio.destination);
    src.start();
  }
  let on = $("sound").dataset.on !== "yes";
  $("sound").dataset.on = on ? "yes" : "no";
  audio.resume();
  vol.gain.setTargetAtTime(on ? 0.66 : 0, audio.currentTime, 0.25);
  $("sound").innerHTML = icon(on ? "volume-2" : "volume-x");
  $("sound").title = on ? "Mute lake sounds" : "Enable lake sounds";
}
for (const [id, fn] of Object.entries({
  guide: () => guide(),
  switch: () => switchTo(1),
  inspect: () => inspect(),
  mapButton: habitat,
  settings,
  close,
  pause,
  sound,
  web,
  lens: toggleLens,
  labels: () => {
    opts.labels = !opts.labels;
    sync();
  },
  mode: control,
  eat: feeding,
  auto: control,
  rate: rates,
}))
  $(id).onclick = fn;
document.addEventListener("click", (e) => {
  if (!e.target.closest(".time")) $("rates").hidden = true;
  const action = e.target.closest("[data-action]")?.dataset.action;
  if (action) dispatch(action);
  if (e.target === panel) {
    let r = panel.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      close();
  }
});
let pointer = null;
const isWater = (e) => !e.target.closest("button,.glass,#water,dialog");
$("lake").onpointerdown = (e) => {
  if (!isWater(e) || panel.open) return;
  pointer = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
  $("lake").setPointerCapture(e.pointerId);
};
$("lake").onpointermove = (e) => {
  let m = $("marker"),
    b = hit(e.clientX, e.clientY);
  if (pointer) {
    pointer.dx = (e.clientX - pointer.x) / 55;
    pointer.dy = (e.clientY - pointer.y) / 55;
    if (Math.hypot(pointer.dx, pointer.dy) > 0.12 && !manual && !paused)
      control();
  }
  m.hidden =
    !!pointer || !isWater(e) || !b || b === a || opts.labels || panel.open;
  if (!m.hidden) {
    m.style.left = clamp(e.clientX, 100, innerWidth - 100) + "px";
    m.style.top = e.clientY - 45 + "px";
    m.textContent = S[b.i].name + " · " + stage(b);
  }
};
$("lake").onpointerup = (e) => {
  if (pointer && Math.hypot(pointer.dx, pointer.dy) < 0.12) {
    let b = hit(e.clientX, e.clientY);
    if (b && b !== a) focus(b);
    else if (b === a) inspect();
    else if ($("hud").hidden) $("hud").hidden = false;
  }
  pointer = null;
};
$("lake").onpointercancel = () => (pointer = null);
$("lake").ondblclick = (e) => {
  if (isWater(e) && !panel.open) feeding();
};
const movement = [
  "w",
  "a",
  "s",
  "d",
  "arrowup",
  "arrowleft",
  "arrowdown",
  "arrowright",
];
window.onkeydown = (e) => {
  if (panel.open || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();

  if (movement.includes(k) || k === "shift") {
    e.preventDefault();
    held.add(k);
    if (k !== "shift" && !manual && !paused) control();
    return;
  }
  const fn = {
    " ": pause,
    q: control,
    i: () => inspect(),
    g: () => guide(),
    e: feeding,
    m: toggleLens,
    f: web,
    l: () => $("labels").click(),
    h: () => ($("hud").hidden = !$("hud").hidden),
    tab: () => switchTo(e.shiftKey ? -1 : 1),
    escape: () => {
      $("hud").hidden = false;
      $("rates").hidden = true;
    },
  }[k];
  if (fn) {
    e.preventDefault();
    if (!e.repeat) fn();
  }
};
window.onkeyup = (e) => held.delete(e.key.toLowerCase());
window.onblur = () => {
  held.clear();
  pointer = null;
  save();
};
let last = performance.now(),
  refresh = 0,
  lastMeal = lake.strike?.t;
document.onvisibilitychange = () => {
  last = performance.now();
  save();
};
window.onpagehide = save;
setInterval(save, 7000);
function tick(now) {
  let elapsed = Math.min((now - last) / 1000, 2);
  last = now;
  const running =
    !paused &&
    !a.dead &&
    (!panel.open || panel.dataset.live === "yes") &&
    !document.hidden;
  const has = (k, v) => Number(held.has(k) || held.has(v));
  let input = {
    manual,
    x: pointer?.dx || has("d", "arrowright") - has("a", "arrowleft"),
    y: pointer?.dy || has("s", "arrowdown") - has("w", "arrowup"),
    fast: held.has("shift"),
  };
  if (running) {
    buffer += elapsed;
    const interval = speed >= 60 ? 1 / 16 : 1 / 30;
    while (buffer >= interval && !a.dead) {
      step(lake, interval, speed, input);
      buffer -= interval;
    }
  }
  render(lake, a, running ? Math.min(elapsed, 0.12) : 0, opts);
  if (lake.strike?.t !== lastMeal) {
    lastMeal = lake.strike?.t;
    if (lake.strike?.who === a.id && !manual)
      toast(
        "Ate " +
          S[lake.strike.i].name +
          " #" +
          lake.strike.prey +
          " · F for food web",
      );
  }
  if (now - refresh > 190 || (a.dead && $("end").hidden)) {
    refresh = now;
    sync();
    if (panel.open && panel.dataset.live === "yes") updateBody();
  }
  requestAnimationFrame(tick);
}
rate(1);
sync();
requestAnimationFrame(tick);
