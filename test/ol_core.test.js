"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  Looper,
  TrackState,
  ActionType,
  beatsPerBar,
  quantizationBeats,
  barToBeat,
  beatToBar,
  nextBoundary,
  ceilToGrid,
  normalizeTrackSettings,
} = require("../src/ol_core.js");

const FOUR_FOUR = { numerator: 4, denominator: 4 };
const ONE_BAR = 4; // Live enum for "1 Bar"

/** Ticks the looper from `from` to `to` (inclusive) and collects every action. */
function run(looper, from, to, step = 0.25) {
  const actions = [];
  for (let now = from; now <= to + 1e-9; now += step) {
    for (const action of looper.tick(now)) actions.push(Object.assign({ at: now }, action));
  }
  return actions;
}

test("timing helpers", async (t) => {
  await t.test("beats per bar follows the time signature", () => {
    assert.equal(beatsPerBar(FOUR_FOUR), 4);
    assert.equal(beatsPerBar({ numerator: 3, denominator: 4 }), 3);
    assert.equal(beatsPerBar({ numerator: 7, denominator: 8 }), 3.5);
  });

  await t.test("quantization maps Live enum values to beats", () => {
    assert.equal(quantizationBeats(0, FOUR_FOUR), 0);
    assert.equal(quantizationBeats(1, FOUR_FOUR), 32);
    assert.equal(quantizationBeats(ONE_BAR, FOUR_FOUR), 4);
    assert.equal(quantizationBeats(7, FOUR_FOUR), 1);
    assert.throws(() => quantizationBeats(99, FOUR_FOUR), RangeError);
  });

  await t.test("bars are 1-based", () => {
    assert.equal(barToBeat(1, FOUR_FOUR), 0);
    assert.equal(barToBeat(4, FOUR_FOUR), 12);
    assert.equal(beatToBar(12, FOUR_FOUR), 4);
    assert.equal(beatToBar(15.99, FOUR_FOUR), 4);
  });

  await t.test("nextBoundary is strictly after now", () => {
    assert.equal(nextBoundary(0, 4), 4);
    assert.equal(nextBoundary(3.9, 4), 4);
    assert.equal(nextBoundary(4, 4), 8);
    assert.equal(nextBoundary(5, 0), 5);
  });

  await t.test("ceilToGrid keeps values already on the grid", () => {
    assert.equal(ceilToGrid(12, 4), 12);
    assert.equal(ceilToGrid(12, 16), 16);
    assert.equal(ceilToGrid(13, 0), 13);
  });
});

test("track settings validation", () => {
  assert.equal(normalizeTrackSettings({}).playbackMode, "loop");
  assert.throws(() => normalizeTrackSettings({ startMode: "later" }), RangeError);
  assert.throws(() => normalizeTrackSettings({ lengthBars: 0 }), RangeError);
  assert.throws(() => normalizeTrackSettings({ playbackTimes: 1.5 }), RangeError);
});

test("manual record launches on the next boundary and loops forever", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("gtr", { lengthBars: 2 });

  assert.equal(looper.record("gtr", 1.5), true);
  assert.equal(looper.snapshot("gtr").state, TrackState.RECORD_QUEUED);

  const actions = run(looper, 1.5, 40);
  assert.deepEqual(
    actions.map((a) => [a.type, a.at]),
    [
      [ActionType.RECORD, 1.5],
      [ActionType.RECORD_END, 12],
    ]
  );
  assert.equal(actions[0].lengthBeats, 8);
  assert.equal(looper.snapshot("gtr").state, TrackState.PLAYING);
});

test("states follow the recording timeline", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("gtr", { lengthBars: 1 });
  looper.record("gtr", 0.5);

  looper.tick(3.75);
  assert.equal(looper.snapshot("gtr").state, TrackState.RECORD_QUEUED);
  looper.tick(4);
  assert.equal(looper.snapshot("gtr").state, TrackState.RECORDING);
  looper.tick(8);
  assert.equal(looper.snapshot("gtr").state, TrackState.PLAYING);
});

test("a track cannot be re-queued while a launch is pending", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("gtr");
  assert.equal(looper.record("gtr", 0), true);
  assert.equal(looper.record("gtr", 1), false);
});

test("scheduled tracks launch at their start bar (the example song)", () => {
  // Guitar from bar 4 for 8 bars, keys from bar 12 for 4 bars,
  // bass and vocals from bar 16.
  const looper = new Looper({ quantization: ONE_BAR, signature: FOUR_FOUR });
  looper.upsertTrack("guitar", { startMode: "bar", startBar: 4, lengthBars: 8 });
  looper.upsertTrack("keys", { startMode: "bar", startBar: 12, lengthBars: 4 });
  looper.upsertTrack("bass", { startMode: "bar", startBar: 16, lengthBars: 4 });
  looper.upsertTrack("vocals", { startMode: "bar", startBar: 16, lengthBars: 4 });

  const records = run(looper, 0, 80).filter((a) => a.type === ActionType.RECORD);
  // Each launch is sent during the bar before its start so Live's quantization lands on it.
  assert.deepEqual(
    records.map((a) => [a.trackId, a.at]),
    [
      ["guitar", 8],
      ["keys", 40],
      ["bass", 56],
      ["vocals", 56],
    ]
  );
  for (const id of ["guitar", "keys", "bass", "vocals"]) {
    assert.equal(looper.snapshot(id).state, TrackState.PLAYING);
  }
});

test("scheduled tracks wait when auto start is disabled", () => {
  const looper = new Looper({ quantization: ONE_BAR, autoStart: false });
  looper.upsertTrack("guitar", { startMode: "bar", startBar: 2 });
  assert.deepEqual(run(looper, 0, 20), []);
  assert.equal(looper.snapshot("guitar").state, TrackState.EMPTY);
});

test("a scheduled start that was missed is not launched late", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("guitar", { startMode: "bar", startBar: 2 });
  assert.deepEqual(run(looper, 10, 20), []);
});

test("scheduled starts snap to a coarser quantization grid", () => {
  const looper = new Looper({ quantization: 2 }); // 4 bars
  looper.upsertTrack("guitar", { startMode: "bar", startBar: 4 }); // beat 12 -> 16
  const [record] = run(looper, 0, 20);
  assert.equal(record.type, ActionType.RECORD);
  assert.equal(looper.snapshot("guitar").takeStart, 16);
});

test("without quantization, scheduled launches fire on time", () => {
  const looper = new Looper({ quantization: 0 });
  looper.upsertTrack("guitar", { startMode: "bar", startBar: 2, lengthBars: 1 });
  const [record] = run(looper, 0, 6);
  assert.equal(record.at, 4);
});

test("NEXT records manual tracks in queue order", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("bass", { order: 2 });
  looper.upsertTrack("keys", { order: 1 });
  looper.upsertTrack("vocals", { order: 2 });
  looper.upsertTrack("guitar", { startMode: "bar", startBar: 50 });

  assert.equal(looper.next(0), "keys");
  assert.equal(looper.next(0), "bass");
  assert.equal(looper.next(0), "vocals");
  assert.equal(looper.next(0), null);
});

test("playback policy 'times' stops after N repetitions", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("keys", { lengthBars: 4, playbackMode: "times", playbackTimes: 2 });
  looper.record("keys", 0); // records 4..20, plays 20..52

  const actions = run(looper, 0, 80);
  const stop = actions.find((a) => a.type === ActionType.STOP);
  assert.equal(stop.at, 48); // sent one bar early
  assert.equal(looper.snapshot("keys").state, TrackState.STOPPED);
});

test("playback policy 'untilBar' stops at the start of that bar", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("bass", { lengthBars: 2, playbackMode: "untilBar", playbackUntilBar: 9 });
  looper.record("bass", 0); // records 4..12, stops at beat 32 (bar 9)

  const stop = run(looper, 0, 40).find((a) => a.type === ActionType.STOP);
  assert.equal(stop.at, 28);
  assert.equal(looper.snapshot("bass").state, TrackState.STOPPED);
});

test("playStop cycles record -> stop -> play", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("gtr", { lengthBars: 1 });

  assert.equal(looper.playStop("gtr", 0), true); // record 4..8
  run(looper, 0, 9);
  assert.equal(looper.snapshot("gtr").state, TrackState.PLAYING);

  looper.playStop("gtr", 9); // stop at 12
  assert.equal(looper.snapshot("gtr").state, TrackState.STOP_QUEUED);
  run(looper, 9, 12);
  assert.equal(looper.snapshot("gtr").state, TrackState.STOPPED);

  looper.playStop("gtr", 13); // play at 16
  const actions = run(looper, 13, 16);
  assert.deepEqual(actions.map((a) => a.type), [ActionType.PLAY]);
  assert.equal(looper.snapshot("gtr").state, TrackState.PLAYING);
});

test("stopping a queued recording cancels it immediately", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("gtr");
  looper.record("gtr", 0);
  looper.tick(0);
  assert.equal(looper.stop("gtr", 1), true);
  assert.equal(looper.snapshot("gtr").state, TrackState.EMPTY);
  assert.deepEqual(looper.tick(1).map((a) => a.type), [ActionType.STOP]);
  assert.deepEqual(run(looper, 1, 30), []);
});

test("cancelling a new take keeps the previous one and pending mutes", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("gtr", { lengthBars: 1 });
  looper.record("gtr", 0); // records 4..8
  run(looper, 0, 9);
  looper.stop("gtr", 9);
  run(looper, 9, 12);

  looper.toggleMute("gtr", 13); // mutes at 16
  looper.record("gtr", 13); // new take queued at 16
  looper.stop("gtr", 13.5); // cancelled
  assert.equal(looper.snapshot("gtr").state, TrackState.STOPPED);
  assert.equal(looper.snapshot("gtr").takeLength, 4);
  assert.deepEqual(
    run(looper, 13.5, 16).map((a) => a.type),
    [ActionType.STOP, ActionType.MUTE]
  );

  assert.equal(looper.playStop("gtr", 17), true);
  assert.equal(looper.snapshot("gtr").state, TrackState.PLAY_QUEUED);
});

test("stopping while recording keeps the take and skips the playback policy", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("gtr", { lengthBars: 4 });
  looper.record("gtr", 0); // records 4..20
  run(looper, 0, 5);
  looper.stop("gtr", 5); // stops at 8
  run(looper, 5, 30);
  assert.equal(looper.snapshot("gtr").state, TrackState.STOPPED);
});

test("stopAll stops every sounding track", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("a", { lengthBars: 1 });
  looper.upsertTrack("b", { lengthBars: 1 });
  looper.upsertTrack("c");
  looper.record("a", 0);
  looper.record("b", 0);
  run(looper, 0, 9);
  assert.equal(looper.stopAll(9), 2);
  run(looper, 9, 12);
  assert.equal(looper.snapshot("a").state, TrackState.STOPPED);
  assert.equal(looper.snapshot("b").state, TrackState.STOPPED);
  assert.equal(looper.snapshot("c").state, TrackState.EMPTY);
});

test("mute is quantized by default and can be immediate", () => {
  const quantized = new Looper({ quantization: ONE_BAR });
  quantized.upsertTrack("gtr");
  assert.equal(quantized.toggleMute("gtr", 1), true);
  assert.equal(quantized.snapshot("gtr").muted, true);
  assert.deepEqual(quantized.tick(3), []);
  assert.deepEqual(quantized.tick(4), [{ type: ActionType.MUTE, trackId: "gtr", muted: true }]);

  const immediate = new Looper({ quantization: ONE_BAR, quantizeMute: false });
  immediate.upsertTrack("gtr");
  immediate.toggleMute("gtr", 1);
  assert.deepEqual(immediate.tick(1), [{ type: ActionType.MUTE, trackId: "gtr", muted: true }]);
});

test("toggling mute twice before the boundary cancels out", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("gtr");
  looper.toggleMute("gtr", 1);
  assert.equal(looper.toggleMute("gtr", 2), false);
  assert.deepEqual(looper.tick(4), [{ type: ActionType.MUTE, trackId: "gtr", muted: false }]);
});

test("confirmRecordStart shifts the schedule when Live launched later", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("gtr", { lengthBars: 1 });
  looper.record("gtr", 3.99); // expected start 4
  looper.tick(3.99);
  looper.confirmRecordStart("gtr", 8.02); // Live actually started at 8
  assert.equal(looper.snapshot("gtr").takeStart, 8);

  const actions = run(looper, 8, 13);
  assert.deepEqual(actions.map((a) => [a.type, a.at]), [[ActionType.RECORD_END, 12]]);
});

test("reset empties every track so the plan can run again", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("gtr", { startMode: "bar", startBar: 2, lengthBars: 1 });
  run(looper, 0, 12);
  assert.equal(looper.snapshot("gtr").state, TrackState.PLAYING);
  looper.reset();
  assert.equal(looper.snapshot("gtr").state, TrackState.EMPTY);
  assert.equal(run(looper, 0, 4).length, 1);
});

test("upsertTrack merges settings for known tracks", () => {
  const looper = new Looper();
  looper.upsertTrack("gtr", { lengthBars: 8 });
  looper.upsertTrack("gtr", { order: 3 });
  const settings = looper.tracks.get("gtr").settings;
  assert.equal(settings.lengthBars, 8);
  assert.equal(settings.order, 3);
});
