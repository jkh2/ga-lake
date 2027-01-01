import assert from "node:assert/strict";
import { existsSync } from "node:fs";
let seed = 258031;
Math.random = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const base = existsSync(new URL("./lake.js", import.meta.url))
  ? "./"
  : "./dist/";
const { S } = await import(base + "species.js");
const { create, step, active, feed, water, stage, phase, stages } =
  await import(base + "lake.js");
let world = create();
assert.equal(S.length, 22);
for (const s of S) {
  assert.ok(
    existsSync(new URL(base + "art/" + s.i + ".webp", import.meta.url)),
  );
  assert.ok(world.all.some((a) => a.i === s.i));
  for (const p of s.food) assert.ok(S[p]);
}
assert.ok(water(190.4, active(world)).temp > water(10.4, active(world)).temp);
assert.ok(
  water(150.25, active(world)).current * water(150.5, active(world)).current <
    0,
);
let bass = active(world),
  x = bass.x;
for (let j = 0; j < 30; j++) step(world, 1 / 30, 1, { manual: true, x: 1 });
assert.ok(bass.x > x + 1);
const food = create();
const links = [19, 16, 6, 0].map((i) => food.all.find((b) => b.i === i));
food.all = links;
for (const a of links)
  Object.assign(a, {
    age: S[a.i].mature * 1.5,
    len: S[a.i].len,
    x: 1,
    y: 0.4,
    z: 0.3,
    gut: 0,
  });
for (let j = 1; j < links.length; j++) {
  food.focus = links[j - 1].id;
  feed(food, links[j]);
  assert.equal(links[j - 1].killer, links[j].id);
  assert.equal(food.grave.id, links[j - 1].id);
}
assert.deepEqual(
  food.best.map((n) => n[0]),
  [19, 16, 6, 0],
);
assert.equal(food.kills, 3);
food.focus = links.at(-1).id;
food.grave = null;
assert.deepEqual(
  active(JSON.parse(JSON.stringify(food))).chain,
  links[3].chain,
);
let frog = world.all.find((a) => a.i === 9);
for (const [age, name] of [
  [0, "Egg"],
  [45, "Tadpole"],
  [215, "Hind limbs"],
  [260, "Metamorph"],
  [300, "Froglet"],
  [410, "Subadult"],
  [940, "Adult"],
]) {
  frog.age = age;
  assert.equal(stage(frog), name);
}
let air = create();
let turtle = air.all.find((a) => a.i === 8);
air.focus = turtle.id;
air.all = [turtle];
Object.assign(turtle, { y: 0.8, oxy: 60 });
step(air, 0.05, 60, { manual: true });
assert.ok(turtle.oxy < 60);
turtle.y = 0.02;
step(air, 0.05, 60, { manual: true });
assert.equal(turtle.oxy, 100);
let annual = create(),
  start = annual.t,
  initial = annual.all.length;
let observed = new Set();
for (let m = 0; m < 12; m++) {
  for (let j = 0; j < 160; j++) step(annual, 1 / 16, 360);
  assert.ok(Math.abs(annual.t - start - (m + 1) * 30) < 1e-7);
  assert.equal(
    initial + annual.births + annual.immigrants - annual.deaths,
    annual.all.length,
  );
  assert.equal(annual.all.length, new Set(annual.all.map((a) => a.id)).size);
  for (const a of annual.all) {
    for (const key of [
      "flow",
      "waste",
      "stress",
      "oxy",
      "hp",
      "energy",
      "gut",
      "store",
    ])
      assert.ok(a[key] >= 0 && a[key] <= 100, key);
    assert.ok(a.x >= 0 && a.x <= 120 && a.y >= 0 && a.y <= 1);
    assert.ok(stages(a.i)[phase(a)]);
    observed.add(a.i);
  }
}
assert.ok(
  annual.kills > 0 && annual.births > 0 && annual.deaths > annual.kills,
);
assert.equal(observed.size, 22);
assert.ok(annual.best.length >= 3);
// A warm-water death from waste must not appear as cold stress in the history.
for (const [t, waste, cause] of [
  [202.5, 99, "Metabolic waste"],
  [22, 4, "Cold stress"],
]) {
  const lake = create();
  const shad = lake.all.find((a) => a.i === 6);
  Object.assign(shad, {
    age: S[6].mature,
    hp: 0.001,
    waste,
    oxy: 100,
    energy: 80,
  });
  lake.t = lake.lastCensus = t;
  lake.all = [shad];
  lake.focus = shad.id;
  step(lake, 1 / 30, 1, { manual: true });
  assert.equal(lake.grave.dead, cause);
}
console.log("Passed. One year at 360×", {
  living: annual.all.length,
  births: annual.births,
  deaths: annual.deaths,
  arrivals: annual.immigrants,
  longest: annual.best.map((n) => S[n[0]].name),
});
