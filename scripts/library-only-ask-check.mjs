"use strict";

/**
 * Contract checks for the library-only "Ask the Site" policy.
 * Run with: node scripts/library-only-ask-check.mjs
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");

const askSearch = read("src/lib/ask-search.js");
const answerEngine = read("src/lib/answer-engine.js");
const page = read("ask.html");

assert.match(askSearch, /searchAll\(query, \{ limit, category \}\)/);
assert.match(askSearch, /externalResults:\s*0/);
assert.match(askSearch, /sourcePolicy:\s*"library-only"/);
assert.doesNotMatch(askSearch, /from\s+["']\.\/external-sources\.js["']/);
assert.doesNotMatch(askSearch, /loadExternalIndex|searchExternalIndex|getExternalIndexCache/);

assert.match(answerEngine, /filter\(\(result\) => result && !result\.externalSource\)/);

assert.match(page, /البحث محصور في محتوى المكتبة الإسلامية المنشور/);
assert.doesNotMatch(page, /data-mode=["']external["']/);
assert.doesNotMatch(page, /data-filter=["']external["']/);
assert.doesNotMatch(page, /answer\.external\?\.sections/);
assert.match(page, /مصدر الإجابات:<\/span><strong>محتوى المكتبة الإسلامية فقط/);

console.log("✔ سياسة البحث من المكتبة فقط: اجتازت جميع فحوص العقد.");
