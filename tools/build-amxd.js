"use strict";

/**
 * Builds the distributable Max for Live devices (build/*.amxd).
 *
 * The .maxpat files in devices/ reference the scripts in src/ by name, which
 * is what development wants (edit a script, [v8] reloads it). A user who
 * downloads a device has no src/ folder, so for distribution every [v8] box
 * gets its script embedded in the patch, with ol_core inlined in place of
 * require(), and the patch is wrapped in the .amxd container Live loads.
 *
 * The .amxd layout is not documented by Ableton or Cycling '74. It follows
 * Ableton's own reader (github.com/Ableton/maxdevtools, maxdiff/amxd_textconv.py)
 * and the writer of js2max (github.com/ktamas77/js2max, MIT), which was checked
 * against devices saved by Live:
 *
 *   "ampf" LE32(4) <device type>        aaaa audio effect, mmmm MIDI effect, iiii instrument
 *   "meta" LE32(4) LE32(7)
 *   "ptch" LE32(n) <container>
 *
 * The container is "mx@c" BE32(16) BE64(<footer offset>), the patch JSON
 * followed by "\n\0", and a "dlst" footer describing that single entry.
 *
 * Usage: node tools/build-amxd.js
 */

const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const { DEVICES } = require("./build-patches.js");

const ROOT = path.join(__dirname, "..");
const SRC_DIR = path.join(ROOT, "src");
const BUILD_DIR = path.join(ROOT, "build");

/** Both devices are audio effects: they work on audio and MIDI tracks alike. */
const DEVICE_TYPE = "aaaa";
const CORE_REQUIRE = 'require("ol_core")';
const BUILD_PLACEHOLDER = 'const BUILD = "development";';

// ---------------------------------------------------------------------------
// Scripts
// ---------------------------------------------------------------------------

/** "0.1.0 (a1b2c3d)", with "-dirty" when the working tree has uncommitted changes. */
function buildLabel() {
  const { version } = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  try {
    const git = (...args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).trim();
    const dirty = git("status", "--porcelain") ? "-dirty" : "";
    return `${version} (${git("rev-parse", "--short", "HEAD")}${dirty})`;
  } catch {
    return `${version} (unknown commit)`;
  }
}

/** An expression that evaluates ol_core.js as a CommonJS module and yields its exports. */
function coreModuleExpression(label = buildLabel()) {
  const source = fs.readFileSync(path.join(SRC_DIR, "ol_core.js"), "utf8");
  if (!source.includes(BUILD_PLACEHOLDER)) throw new Error(`ol_core.js: missing ${BUILD_PLACEHOLDER}`);
  const core = source.replace(BUILD_PLACEHOLDER, () => `const BUILD = ${JSON.stringify(label)};`);
  return `(function () {\nconst module = { exports: {} };\n${core}\nreturn module.exports;\n})()`;
}

/** A [v8] script with ol_core inlined, so it needs no other file. */
function bundleScript(fileName) {
  const source = fs.readFileSync(path.join(SRC_DIR, fileName), "utf8");
  const occurrences = source.split(CORE_REQUIRE).length - 1;
  if (occurrences !== 1) {
    throw new Error(`${fileName}: expected exactly one ${CORE_REQUIRE}, found ${occurrences}`);
  }
  const core = coreModuleExpression();
  return source.replace(CORE_REQUIRE, () => core);
}

/** Returns a copy of the patch whose [v8] boxes carry their script inside. */
function embedScripts(patch) {
  const copy = structuredClone(patch);
  for (const { box } of copy.patcher.boxes) {
    const match = /^v8 (\S+\.js)$/.exec(box.text || "");
    if (!match) continue;
    box.text = "v8";
    box.filename = "none";
    box.textfile = { text: bundleScript(match[1]), filename: "none", flags: 0, embed: 1, autowatch: 0 };
  }
  return copy;
}

// ---------------------------------------------------------------------------
// .amxd container
// ---------------------------------------------------------------------------

const le32 = (value) => {
  const buffer = Buffer.alloc(4);
  buffer.writeUInt32LE(value);
  return buffer;
};

const be32 = (value) => {
  const buffer = Buffer.alloc(4);
  buffer.writeUInt32BE(value);
  return buffer;
};

/** Footer record: tag, BE32 size including the 8-byte header, payload. */
const record = (tag, payload) => Buffer.concat([Buffer.from(tag, "ascii"), be32(8 + payload.length), payload]);
const recordU32 = (tag, value) => record(tag, be32(value));
const recordString = (tag, text) => {
  const bytes = Buffer.from(text, "ascii");
  return record(tag, Buffer.concat([bytes, Buffer.alloc((4 - (bytes.length % 4)) % 4)]));
};

const CONTAINER_HEADER_SIZE = 16;
const JSON_TERMINATOR = Buffer.from([0x0a, 0x00]);

function container(patchJson, fileName) {
  const json = Buffer.from(patchJson, "utf8");
  const entrySize = json.length + JSON_TERMINATOR.length;
  const footer = record(
    "dlst",
    record(
      "dire",
      Buffer.concat([
        recordString("type", "JSON"),
        recordString("fnam", fileName),
        recordU32("sz32", entrySize),
        recordU32("of32", CONTAINER_HEADER_SIZE),
        recordU32("vers", 0),
        recordU32("flag", 0x11),
        recordU32("mdat", 0),
      ])
    )
  );
  const header = Buffer.concat([Buffer.from("mx@c", "ascii"), be32(CONTAINER_HEADER_SIZE), be32(0), be32(CONTAINER_HEADER_SIZE + entrySize)]);
  return Buffer.concat([header, json, JSON_TERMINATOR, footer]);
}

/** The bytes of an .amxd device holding `patch`. */
function buildAmxd(patch, fileName, deviceType = DEVICE_TYPE) {
  const ptch = container(JSON.stringify(patch, null, "\t"), fileName);
  return Buffer.concat([
    Buffer.from("ampf", "ascii"), le32(4), Buffer.from(deviceType, "ascii"),
    Buffer.from("meta", "ascii"), le32(4), le32(7),
    Buffer.from("ptch", "ascii"), le32(ptch.length), ptch,
  ]);
}

/** Reads an .amxd back: device type and patch. Used by the tests. */
function readAmxd(bytes) {
  const chunks = {};
  for (let offset = 0; offset < bytes.length; ) {
    const tag = bytes.toString("ascii", offset, offset + 4);
    const size = bytes.readUInt32LE(offset + 4);
    chunks[tag] = bytes.subarray(offset + 8, offset + 8 + size);
    offset += 8 + size;
  }
  const ptch = chunks.ptch;
  if (ptch.toString("ascii", 0, 4) !== "mx@c") throw new Error("ptch is not an mx@c container");
  const footerOffset = Number(ptch.readBigUInt64BE(8));
  const json = ptch.subarray(CONTAINER_HEADER_SIZE, footerOffset - JSON_TERMINATOR.length).toString("utf8");
  return {
    deviceType: chunks.ampf.toString("ascii"),
    footer: ptch.subarray(footerOffset),
    patch: JSON.parse(json),
  };
}

// ---------------------------------------------------------------------------

function amxdName(maxpatName) {
  return maxpatName.replace(/\.maxpat$/, ".amxd");
}

if (require.main === module) {
  fs.mkdirSync(BUILD_DIR, { recursive: true });
  console.log(`Open Looper ${buildLabel()}`);
  for (const [maxpatName, build] of Object.entries(DEVICES)) {
    const fileName = amxdName(maxpatName);
    fs.writeFileSync(path.join(BUILD_DIR, fileName), buildAmxd(embedScripts(build()), fileName));
    console.log(`Wrote build/${fileName}`);
  }
}

module.exports = { amxdName, buildAmxd, buildLabel, bundleScript, coreModuleExpression, embedScripts, readAmxd };
