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

/** Records the launch quantization Live had at each fire of these slots. */
function watchFires(live, trackIndexes) {
  const fires = [];
  for (const index of trackIndexes) {
    const slots = live.tracks[index].properties.clip_slots.filter((value) => value !== "id");
    for (const slotId of slots) {
      const slot = new live.LiveAPI(`id ${slotId}`).object;
      slot.calls.fire = (...args) => fires.push({ path: slot.path, args, quantization: live.song.properties.clip_trigger_quantization });
    }
  }
  return fires;
}

/** Gives a track a clip in its first slot. */
function addClip(live, trackIndex, lengthBeats) {
  const slotId = live.tracks[trackIndex].properties.clip_slots[1];
  new live.LiveAPI(`id ${slotId}`).object.properties.has_clip = 1;
  new live.LiveAPI(`live_set tracks ${trackIndex} clip_slots 0 clip`).object.properties.length = lengthBeats;
  new live.LiveAPI(`live_set tracks ${trackIndex} clip_slots 0 clip`).object.properties.looping = 1;
}

test("REC with the transport stopped starts the transport and the recording on the bar line", () => {
  const live = fakeLive(["Bass", "Drums"]);
  const { master, sent } = loadMaster(live);
  master.register(live.tracks[0].id, "name", "Bass");
  master.register(live.tracks[1].id, "name", "Drums", "recordMode", "planned", "startMode", "bar", "startBar", 2, "lengthBars", 2);
  const fires = watchFires(live, [0, 1]);
  live.song.properties.current_song_time = 13.5;
  master.tick();

  master.rec(live.tracks[0].id);
  // The transport starts on the bar line; quantization is off while firing, then restored.
  assert.equal(live.song.properties.current_song_time, 12);
  assert.deepEqual(fires.map((fire) => [fire.path, fire.args, fire.quantization]), [["live_set tracks 0 clip_slots 0", [], 0]]);
  assert.equal(live.song.properties.clip_trigger_quantization, ONE_BAR);
  assert.equal(live.tracks[0].properties.arm, 1);

  // Live started the transport: Bass records from bar 1, Drums is launched for bar 2.
  live.song.properties.is_playing = 1;
  tickAt(master, live, 12.02);
  const states = sent.tracks.filter((message) => message[0] === "state").map((message) => [message[1], message[2], message[3]]);
  assert.deepEqual(states[0], [String(live.tracks[0].id), "recording", 0]);
  assert.deepEqual(fires.map((fire) => [fire.path, fire.args, fire.quantization]), [
    ["live_set tracks 0 clip_slots 0", [], 0],
    ["live_set tracks 1 clip_slots 0", [8], ONE_BAR],
  ]);
});

test("pressing Back to Arrangement switches tracks that start at a bar to manual", () => {
  const live = fakeLive(["Bass", "Keys"]);
  const { master, sent } = loadMaster(live);
  master.register(live.tracks[0].id, "name", "Bass", "recordMode", "planned", "startMode", "bar", "startBar", 3);
  master.register(live.tracks[1].id, "name", "Keys", "recordMode", "planned");
  const fires = watchFires(live, [0, 1]);
  live.song.properties.back_to_arranger = 1;
  master.tick();
  live.song.properties.is_playing = 1;
  tickAt(master, live, 0);
  live.song.properties.back_to_arranger = 0;
  for (let beat = 0.25; beat <= 12; beat += 0.25) tickAt(master, live, beat);
  assert.deepEqual(sent.tracks.filter((message) => message[0] === "manualstart"), [["manualstart", String(live.tracks[0].id)]]);
  assert.deepEqual(fires, []);
});

test("Copy takes places what sounded on the Arrangement, one copy per loop", () => {
  const live = fakeLive(["Bass"]);
  const { master, posts } = loadMaster(live);
  master.register(live.tracks[0].id, "name", "Bass", "recordMode", "planned", "lengthBars", 2, "playbackMode", "bars", "playbackBars", 5);
  const copies = [];
  live.tracks[0].calls.duplicate_clip_to_arrangement = (idWord, clipId, at) => {
    copies.push([idWord, at]);
    // The new Arrangement clip, so the last partial loop can be trimmed.
    const clip = new live.LiveAPI(`arrangement clip ${at}`).object;
    Object.assign(clip.properties, { start_time: at, start_marker: 0, end_marker: 8, looping: 1 });
    const ids = live.tracks[0].properties.arrangement_clips || [];
    live.tracks[0].properties.arrangement_clips = ids.concat(["id", clip.id]);
  };
  master.tick();
  live.song.properties.is_playing = 1;
  tickAt(master, live, 0);
  master.rec(live.tracks[0].id); // records bars 2-3 (beats 4..12), plays 5 bars (until 32)
  for (let beat = 0.25; beat <= 40; beat += 0.25) {
    if (beat === 4.25) {
      const slot = new live.LiveAPI("live_set tracks 0 clip_slots 0").object;
      slot.properties.has_clip = 1;
      Object.assign(new live.LiveAPI("live_set tracks 0 clip_slots 0 clip").object.properties, { length: 8, looping: 1, is_recording: 0 });
    }
    tickAt(master, live, beat);
  }
  master.toarrangement();
  // 4..32 is 28 beats of an 8-beat loop: copies at 4, 12, 20 and a 4-beat one at 28.
  assert.deepEqual(copies.map(([, at]) => at), [4, 12, 20, 28]);
  assert.ok(copies.every(([idWord]) => idWord === "id"));
  const last = new live.LiveAPI("arrangement clip 28").object.properties;
  assert.deepEqual([last.looping, last.end_marker], [0, 4]);
  assert.ok(posts.some((text) => /copy to arrangement: 1 of 1 takes/.test(text)), posts.join(""));
});

test("PLAY ALL with the transport stopped fires every clip with quantization off", () => {
  const live = fakeLive(["Bass", "Keys"]);
  const { master } = loadMaster(live);
  master.register(live.tracks[0].id, "name", "Bass");
  master.register(live.tracks[1].id, "name", "Keys");
  addClip(live, 0, 8);
  addClip(live, 1, 16);
  const fires = watchFires(live, [0, 1]);
  master.tick();
  master.playall();
  assert.deepEqual(fires.map((fire) => [fire.path, fire.quantization]), [
    ["live_set tracks 0 clip_slots 0", 0],
    ["live_set tracks 1 clip_slots 0", 0],
  ]);
  assert.equal(live.song.properties.clip_trigger_quantization, ONE_BAR);
});

test("a clip launched in Live before play keeps its track from recording at its bar", () => {
  const live = fakeLive(["Bass"]);
  const { master, posts } = loadMaster(live);
  master.register(live.tracks[0].id, "name", "Bass", "recordMode", "planned", "startMode", "bar", "startBar", 2);
  addClip(live, 0, 8);
  const fires = watchFires(live, [0]);
  master.tick();
  // Launching the clip in Session view starts the transport.
  live.tracks[0].properties.playing_slot_index = 0;
  live.song.properties.is_playing = 1;
  for (let beat = 0; beat <= 12; beat += 0.25) tickAt(master, live, beat);
  assert.deepEqual(fires, []);
  assert.ok(posts.some((text) => /already playing in Live/.test(text)), posts.join(""));
});

test("Disarm after rec is off by default", () => {
  const live = fakeLive(["Bass"]);
  const { master } = loadMaster(live);
  master.register(live.tracks[0].id, "name", "Bass", "lengthBars", 1, "recordMode", "planned");
  master.tick();
  live.song.properties.is_playing = 1;
  tickAt(master, live, 0);
  master.rec(live.tracks[0].id);
  for (let beat = 0.25; beat <= 12; beat += 0.25) tickAt(master, live, beat);
  assert.equal(live.tracks[0].properties.arm, 1);
});
