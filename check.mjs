// Self-check for the game logic in index.html. Run: node check.mjs
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
const src = html.split("/*logic*/")[1].split("/*/logic*/")[0];
const { assignRoles, maxMafia, tally, nightResult, winner, validRoles } =
  new Function(src + ";return {assignRoles,maxMafia,tally,nightResult,winner,validRoles}")();

assert.equal(validRoles(["mafia","villager","villager","doctor"]), true);
assert.equal(validRoles(["villager","villager","villager","doctor"]), false); // no mafia
assert.equal(validRoles(["mafia","mafia","villager","doctor"]), false);       // 2 vs 2
for (let n = 4; n <= 16; n++) assert.ok(validRoles(assignRoles(n, 99, true, true)), `shuffle n=${n} valid`);

const count = (r, x) => r.filter(v => v === x).length;
for (let n = 4; n <= 16; n++) {
  const r = assignRoles(n, 99, true, true);
  assert.equal(r.length, n);
  assert.equal(count(r, "mafia"), maxMafia(n));
  assert.equal(count(r, "doctor"), 1);
  assert.equal(count(r, "detective"), 1);
  assert.ok(count(r, "villager") >= 1, `n=${n} has a villager`);
}
assert.equal(maxMafia(4), 1); assert.equal(maxMafia(6), 2); assert.equal(maxMafia(9), 3);
assert.equal(count(assignRoles(5, 1, false, false), "villager"), 4);

assert.equal(tally([]), null);
assert.equal(tally([3]), 3);
assert.equal(tally([2, 3, 3]), 3);
for (let i = 0; i < 50; i++) assert.ok([1, 2].includes(tally([1, 2])));

assert.equal(nightResult(2, 2), null);   // doctor saved them
assert.equal(nightResult(2, 4), 2);
assert.equal(nightResult(null, 4), null);

const roles = ["mafia", "villager", "doctor", "villager"];
assert.equal(winner(roles, [0, 1, 2, 3]), null);
assert.equal(winner(roles, [1, 2, 3]), "village");
assert.equal(winner(roles, [0, 1]), "mafia");      // 1 vs 1
assert.equal(winner(roles, [0, 1, 2]), null);      // 1 vs 2

console.log("ok — mafia logic");
