"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { createApkBundle } = require("../scripts/create-apk-bundle.cjs");

test("APK bundle contains both original application packages", () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "islamic-library-apks-"));
  const expected = new Map([
    ["sakina-launcher.apk", Buffer.from("sakina-apk-payload")],
    ["islamic-library-app.apk", Buffer.from("library-apk-payload")],
  ]);

  try {
    for (const [name, data] of expected) fs.writeFileSync(path.join(directory, name), data);
    const archive = fs.readFileSync(createApkBundle(directory));

    assert.equal(archive.readUInt32LE(0), 0x04034b50);
    assert.equal(archive.readUInt32LE(archive.length - 22), 0x06054b50);
    assert.equal(archive.readUInt16LE(archive.length - 12), expected.size);

    let offset = 0;
    for (const [name, data] of expected) {
      assert.equal(archive.readUInt32LE(offset), 0x04034b50);
      const filenameLength = archive.readUInt16LE(offset + 26);
      const extraLength = archive.readUInt16LE(offset + 28);
      const filenameStart = offset + 30;
      const filename = archive.toString("utf8", filenameStart, filenameStart + filenameLength);
      const payloadStart = filenameStart + filenameLength + extraLength;
      const payloadSize = archive.readUInt32LE(offset + 22);
      assert.equal(filename, name);
      assert.deepEqual(archive.subarray(payloadStart, payloadStart + payloadSize), data);
      offset = payloadStart + payloadSize;
    }
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
