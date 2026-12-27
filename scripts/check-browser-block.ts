// Chạy: npx tsx scripts/check-browser-block.ts
import assert from "node:assert/strict";
import { blockScript, parseEmails } from "../src/lib/browserBlock";

assert.deepEqual(parseEmails("be@gmail.com, bo.me+1@gmail.com"), ["be@gmail.com", "bo.me+1@gmail.com"]);
for (const bad of ["", "  ", "be", "be@gmail.com, x'; calc #@a.com", "$(calc)@a.com"]) assert.equal(parseEmails(bad), null);
assert.ok(blockScript(["be@gmail.com", "bo.me+1@gmail.com"]).includes("'(be@gmail\\.com|bo\\.me\\+1@gmail\\.com)'"));
console.log("browser-block OK");
