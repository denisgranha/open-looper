"use strict";

/**
 * Runs the master [v8] script against a minimal fake of Live and Max, to catch
 * errors that only show up at runtime (the script cannot be loaded by Node as
 * a module). It does not check Live's behaviour, only that the script's own
 * code paths run and talk to the devices as expected.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const core = require("../src/ol_core.js");

const SOURCE = fs.readFileSync(path.join(__dirname, "..", "src", "ol_master.js"), "utf8");
const ONE_BAR = core.QUANTIZATIONS.findIndex((q) => q.name === "1 Bar");

/** A Live set with the given track names, each with a few empty clip slots. */
function fakeLive(trackNames) {
  const objects = new Map();
  let nextId = 1;
  const add = (pathText, properties, calls = {}) => {
    const object = { id: nextId++, path: pathText, properties, calls };
    objects.set(`id ${object.id}`, object);
    objects.set(pathText, object);
    return object;
  };

  const tracks = trackNames.map((name, index) => {
    const slots = [0, 1, 2].map((slot) => add(`live_set tracks ${index} clip_slots ${slot}`, { has_clip: 0 }));
    return add(`live_set tracks ${index}`, {
      name,
      can_be_armed: 1,
      arm: 0,
      playing_slot_index: -1,
      clip_slots: slots.flatMap((slot) => ["id", slot.id]),
    });
  });
  const song = add("live_set", {
    signature_numerator: 4,
    signature_denominator: 4,
    clip_trigger_quantization: ONE_BAR,
    midi_recording_quantization: 0,
    is_playing: 0,
    current_song_time: 0,
    tempo: 120,
    tracks: tracks.flatMap((track) => ["id", track.id]),
  });
  const fired = [];

  class LiveAPI {
    constructor(callbackOrPath, maybePath) {
      const pathText = typeof callbackOrPath === "string" ? callbackOrPath : maybePath;
      this.object = objects.get(pathText) || add(pathText, {});
      this.id = this.object.id;
      this.unquotedpath = this.object.path;
    }
    get(property) {
      const value = this.object.properties[property];
      return Array.isArray(value) ? value : [value];
    }
    set(property, value) {
      this.object.properties[property] = value;
    }
    call(name, ...args) {
      if (name === "fire") fired.push(this.object.path);
      return this.object.calls[name] ? this.object.calls[name](...args) : undefined;
    }
  }

  return { LiveAPI, song, tracks, fired };
}

/** Loads the master script in a sandbox; returns its functions and what it sent. */
function loadMaster(live) {
  const sent = { tracks: [], status: [], cells: new Map(), cellUpdates: [], icons: {} };
  const outlets = [sent.tracks, sent.status];
  const posts = [];
  const context = vm.createContext({
    LiveAPI: live.LiveAPI,
    post: (text) => posts.push(text),
    // Copied into this realm, so deepEqual can compare them with arrays written here.
    outlet: (index, ...args) => outlets[index].push(Array.from(args.length === 1 && Array.isArray(args[0]) ? args[0] : args)),
    require: (name) => {
      assert.equal(name, "ol_core");
      return core;
    },
    Date,
  });
  vm.runInContext(SOURCE, context, { filename: "ol_master.js" });
  // Overview cells are comments on the device that the script finds by varname.
  const patcher = {
    getnamed: (name) => {
      if (/^overview_/.test(name)) {
        return {
          message: (selector, text) => {
            sent.cells.set(name, text);
            sent.cellUpdates.push([name, text]);
          },
        };
      }
      if (/_icon_/.test(name)) {
        return (sent.icons[name] = sent.icons[name] || { hidden: 0, colors: [], message: (selector, ...color) => sent.icons[name].colors.push(color) });
      }
      return null;
    },
  };
  context.init.call({ patcher });
  return { master: context, sent, posts };
}

/** Moves Live's clock and runs one tick. */
function tickAt(master, live, songTime) {
  live.song.properties.current_song_time = songTime;
  master.tick();
}

/** The overview's non-blank rows, as shown on the device. */
function overviewRows(sent) {
  const rows = [];
  for (let row = 0; row < core.OVERVIEW_ROWS; row++) {
    const cells = core.OVERVIEW_COLUMNS.map((_, column) => (sent.cells.get(core.overviewCellName(row, column)) || " ").trim());
    if (cells.some(Boolean)) rows.push(cells);
  }
  return rows;
}

/** Waits for the overview's refresh interval to pass. */
const afterOverviewInterval = () => new Promise((resolve) => setTimeout(resolve, 220));

test("the master runs stopped and playing ticks without errors", async () => {
  const live = fakeLive(["Bass", "Keys"]);
  const { master, sent, posts } = loadMaster(live);
  master.register(live.tracks[1].id, "name", "Keys");
  master.register(live.tracks[0].id, "name", "Bass");

  master.tick();
  assert.deepEqual(sent.status.at(-1), ["set", "Transport stopped"]);

  live.song.properties.is_playing = 1;
  for (let beat = 0; beat <= 8; beat += 0.25) tickAt(master, live, beat);
  master.rec(live.tracks[0].id);
  for (let beat = 8.25; beat <= 12.5; beat += 0.25) tickAt(master, live, beat);

  assert.ok(live.fired.includes("live_set tracks 0 clip_slots 0"), "REC fires the first empty slot");
  assert.ok(!posts.some((text) => /error/i.test(text)), posts.join(""));
});

test("the overview lists every track in Live's order with its settings", async () => {
  const live = fakeLive(["Bass", "Keys"]);
  const { master, sent } = loadMaster(live);
  master.register(live.tracks[1].id, "name", "Keys", "recordMode", "planned", "startMode", "bar", "startBar", 5);
  master.register(live.tracks[0].id, "name", "Bass", "playbackMode", "bars");

  master.tick();
  assert.deepEqual(overviewRows(sent), [
    ["Bass", "READY", "Free", "8 bars"],
    ["Keys", "WAIT bar 5", "Bar 5, 4 bars", "Loop"],
  ]);

  // While playing, the state column follows the plan; only changed cells are set again.
  sent.cellUpdates.length = 0;
  live.song.properties.is_playing = 1;
  tickAt(master, live, 0);
  master.rec(live.tracks[0].id);
  await afterOverviewInterval();
  tickAt(master, live, 0.25);
  assert.deepEqual(sent.cellUpdates, [[core.overviewCellName(0, 1), "QUEUED bar 2"]]);

  // A removed track leaves its row blank.
  master.unregister(live.tracks[1].id);
  await afterOverviewInterval();
  tickAt(master, live, 0.5);
  assert.deepEqual(overviewRows(sent), [["Bass", "QUEUED bar 2", "Free", "8 bars"]]);
});

test("PLAY ALL lights up when pressed and goes back to its colour", async () => {
  const live = fakeLive(["Bass"]);
  const { master, sent } = loadMaster(live);
  master.register(live.tracks[0].id, "name", "Bass");
  master.tick();
  const colors = () => sent.icons[core.iconVarname("playall", "play")].colors.map((color) => Array.from(color));
  assert.deepEqual(colors().at(-1), core.iconColor("play", false));

  master.playall();
  master.tick();
  assert.deepEqual(colors().at(-1), core.iconColor("play", true));
  await new Promise((resolve) => setTimeout(resolve, core.ICON_FLASH_MS + 20));
  master.tick();
  assert.deepEqual(colors().at(-1), core.iconColor("play", false));
});
