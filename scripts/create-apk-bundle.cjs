"use strict";

const fs = require("node:fs");
const path = require("node:path");

const APK_FILES = ["sakina-launcher.apk", "islamic-library-app.apk"];

const CRC_TABLE = new Uint32Array(256);
for (let index = 0; index < CRC_TABLE.length; index += 1) {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  CRC_TABLE[index] = value >>> 0;
}

function crc32(data) {
  let crc = 0xffffffff;
  for (const byte of data) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function localHeader(name, data, checksum) {
  const filename = Buffer.from(name);
  const header = Buffer.alloc(30 + filename.length);
  header.writeUInt32LE(0x04034b50, 0);
  header.writeUInt16LE(20, 4);
  header.writeUInt16LE(0x0800, 6);
  header.writeUInt32LE(checksum, 14);
  header.writeUInt32LE(data.length, 18);
  header.writeUInt32LE(data.length, 22);
  header.writeUInt16LE(filename.length, 26);
  filename.copy(header, 30);
  return header;
}

function centralHeader(name, data, checksum, offset) {
  const filename = Buffer.from(name);
  const header = Buffer.alloc(46 + filename.length);
  header.writeUInt32LE(0x02014b50, 0);
  header.writeUInt16LE(0x0314, 4);
  header.writeUInt16LE(20, 6);
  header.writeUInt16LE(0x0800, 8);
  header.writeUInt32LE(checksum, 16);
  header.writeUInt32LE(data.length, 20);
  header.writeUInt32LE(data.length, 24);
  header.writeUInt16LE(filename.length, 28);
  header.writeUInt32LE((0o100644 << 16) >>> 0, 38);
  header.writeUInt32LE(offset, 42);
  filename.copy(header, 46);
  return header;
}

function createApkBundle(directory) {
  const entries = APK_FILES.map((name) => {
    const data = fs.readFileSync(path.join(directory, name));
    if (data.length > 0xffffffff) throw new Error(`${name} is too large for a ZIP32 archive.`);
    return { name, data, checksum: crc32(data) };
  });

  const localParts = [];
  const centralParts = [];
  let localOffset = 0;

  for (const entry of entries) {
    const header = localHeader(entry.name, entry.data, entry.checksum);
    localParts.push(header, entry.data);
    centralParts.push(centralHeader(entry.name, entry.data, entry.checksum, localOffset));
    localOffset += header.length + entry.data.length;
  }

  const centralDirectory = Buffer.concat(centralParts);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralDirectory.length, 12);
  end.writeUInt32LE(localOffset, 16);

  const archive = path.join(directory, "android-apps.zip");
  fs.writeFileSync(archive, Buffer.concat([...localParts, centralDirectory, end]));
  return archive;
}

module.exports = { createApkBundle };
