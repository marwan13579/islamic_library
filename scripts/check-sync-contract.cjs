"use strict";

const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const contract = JSON.parse(fs.readFileSync(path.join(root, "contracts/islamic-library-sync-v1.json"), "utf8"));

const requiredTopLevel = ["schemaVersion", "deviceId", "updatedAt", "config", "favorites", "progress", "prayerTracker"];
for (const key of contract.topLevelFields) {
  if (!requiredTopLevel.includes(key)) throw new Error(`unexpected top-level contract field: ${key}`);
}
for (const key of requiredTopLevel) {
  if (!contract.topLevelFields.includes(key)) throw new Error(`missing top-level contract field: ${key}`);
}
if (contract.schemaVersion !== 1) throw new Error("sync contract schema must remain 1 in this phase");
if (contract.resolution !== "last-write-wins") throw new Error("conflict resolution mismatch");
if (contract.brand.ar !== "المكتبة الإسلامية" || contract.brand.en !== "Islamic Library") {
  throw new Error("brand mismatch");
}

const appContract = JSON.parse(fs.readFileSync(path.resolve(root, "../islamic-library-app/app/src/main/assets/shared-sync-contract-v1.json"), "utf8"));
const launcherContract = JSON.parse(fs.readFileSync(path.resolve(root, "../sakina-launcher/app/src/main/assets/shared-sync-contract-v1.json"), "utf8"));
for (const copy of [appContract, launcherContract]) {
  if (copy.schemaVersion !== contract.schemaVersion) throw new Error("Android contract schema mismatch");
  if (copy.brandAr !== contract.brand.ar || copy.brandEn !== contract.brand.en) throw new Error("Android contract brand mismatch");
  if (JSON.stringify(copy.itemTypes) !== JSON.stringify(contract.itemTypes)) throw new Error("Android contract item types mismatch");
}

const deepLinkContract = JSON.parse(fs.readFileSync(path.join(root, "contracts/islamic-library-deep-links-v1.json"), "utf8"));
const appDeepLinks = JSON.parse(fs.readFileSync(path.resolve(root, "../islamic-library-app/app/src/main/assets/shared-deep-links-v1.json"), "utf8"));
const launcherDeepLinks = JSON.parse(fs.readFileSync(path.resolve(root, "../sakina-launcher/app/src/main/assets/shared-deep-links-v1.json"), "utf8"));
for (const copy of [appDeepLinks, launcherDeepLinks]) {
  if (copy.schemaVersion !== deepLinkContract.schemaVersion) throw new Error("Android deep-link contract schema mismatch");
  if (copy.websiteHost !== deepLinkContract.websiteHost) throw new Error("Android deep-link host mismatch");
  if (JSON.stringify(copy.routes) !== JSON.stringify(Object.keys(deepLinkContract.routes))) throw new Error("Android deep-link route mismatch");
}

console.log("sync contract v1 valid across website, app, and launcher");
console.log("deep-link contract v1 valid across website, app, and launcher");
