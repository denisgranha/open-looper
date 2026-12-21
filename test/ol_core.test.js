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
  describePlan,
  describeTrack,
  settingApplies,
  PLAYBACK_SETTINGS,
  DEFAULT_TRACK_SETTINGS,
  describePlayback,
  describeRecording,
  overviewRow,
  overviewCells,
  OVERVIEW_COLUMNS,
  OVERVIEW_ROWS,
  iconLit,
  iconColor,
  playStopIcon,
  trackPendingButtons,
  ButtonIcons,
} = require("../src/ol_core.js");

const FOUR_FOUR = { numerator: 4, denominator: 4 };
const ONE_BAR = 4; // Live enum for "1 Bar"

/** Settings of a planned track (fixed length, part of the plan), the mode most scenarios use. */
function planned(settings = {}) {
  return Object.assign({ recordMode: "planned" }, settings);
}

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
  assert.throws(() => normalizeTrackSettings({ playbackBars: 1.5 }), RangeError);
});

test("manual record launches on the next boundary and loops forever", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("gtr", planned({ lengthBars: 2 }));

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
  looper.upsertTrack("gtr", planned({ lengthBars: 1 }));
  looper.record("gtr", 0.5);

  run(looper, 0.5, 3.75);
  assert.equal(looper.snapshot("gtr").state, TrackState.RECORD_QUEUED);
  looper.tick(4);
  assert.equal(looper.snapshot("gtr").state, TrackState.RECORDING);
  run(looper, 4, 8);
  assert.equal(looper.snapshot("gtr").state, TrackState.PLAYING);
});

test("a track cannot be re-queued while a launch is pending", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("gtr", planned());
  assert.equal(looper.record("gtr", 0), true);
  assert.equal(looper.record("gtr", 1), false);
});

test("scheduled tracks launch at their start bar (the example song)", () => {
  // Guitar from bar 4 for 8 bars, keys from bar 12 for 4 bars,
  // bass and vocals from bar 16.
  const looper = new Looper({ quantization: ONE_BAR, signature: FOUR_FOUR });
  looper.upsertTrack("guitar", planned({ startMode: "bar", startBar: 4, lengthBars: 8 }));
  looper.upsertTrack("keys", planned({ startMode: "bar", startBar: 12, lengthBars: 4 }));
  looper.upsertTrack("bass", planned({ startMode: "bar", startBar: 16, lengthBars: 4 }));
  looper.upsertTrack("vocals", planned({ startMode: "bar", startBar: 16, lengthBars: 4 }));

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

test("a scheduled start that was missed is not launched late", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("guitar", planned({ startMode: "bar", startBar: 2 }));
  assert.deepEqual(run(looper, 10, 20), []);
});

test("scheduled starts snap to a coarser quantization grid", () => {
  const looper = new Looper({ quantization: 2 }); // 4 bars
  looper.upsertTrack("guitar", planned({ startMode: "bar", startBar: 4 })); // beat 12 -> 16
  const [record] = run(looper, 0, 20);
  assert.equal(record.type, ActionType.RECORD);
  assert.equal(looper.snapshot("guitar").takeStart, 16);
});

test("without quantization, scheduled launches fire on time", () => {
  const looper = new Looper({ quantization: 0 });
  looper.upsertTrack("guitar", planned({ startMode: "bar", startBar: 2, lengthBars: 1 }));
  const [record] = run(looper, 0, 6);
  assert.equal(record.at, 4);
});

test("playback policy 'bars' stops after N bars of playback", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("keys", planned({ lengthBars: 4, playbackMode: "bars", playbackBars: 8 }));
  looper.record("keys", 0); // records 4..20, plays 20..52

  const actions = run(looper, 0, 80);
  const stop = actions.find((a) => a.type === ActionType.STOP);
  assert.equal(stop.at, 48); // sent one bar early
  assert.equal(looper.snapshot("keys").state, TrackState.STOPPED);
});

test("playback policy 'untilBar' stops at the start of that bar", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("bass", planned({ lengthBars: 2, playbackMode: "untilBar", playbackUntilBar: 9 }));
  looper.record("bass", 0); // records 4..12, stops at beat 32 (bar 9)

  const stop = run(looper, 0, 40).find((a) => a.type === ActionType.STOP);
  assert.equal(stop.at, 28);
  assert.equal(looper.snapshot("bass").state, TrackState.STOPPED);
});

test("playStop stops a sounding track and plays it again", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("gtr", planned({ lengthBars: 1 }));

  assert.equal(looper.record("gtr", 0), true); // record 4..8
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
  looper.upsertTrack("gtr", planned());
  looper.record("gtr", 0);
  looper.tick(0);
  assert.equal(looper.stop("gtr", 1), true);
  assert.equal(looper.snapshot("gtr").state, TrackState.EMPTY);
  assert.deepEqual(looper.tick(1).map((a) => a.type), [ActionType.STOP]);
  assert.deepEqual(run(looper, 1, 30), []);
});

test("cancelling a new take keeps the previous one", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("gtr", planned({ lengthBars: 1 }));
  looper.record("gtr", 0); // records 4..8
  run(looper, 0, 9);
  looper.stop("gtr", 9);
  run(looper, 9, 12);

  looper.record("gtr", 13); // new take queued at 16
  looper.stop("gtr", 13.5); // cancelled
  assert.equal(looper.snapshot("gtr").state, TrackState.STOPPED);
  assert.equal(looper.snapshot("gtr").takeLength, 4);
  assert.deepEqual(
    run(looper, 13.5, 16).map((a) => a.type),
    [ActionType.STOP]
  );

  assert.equal(looper.playStop("gtr", 17), true);
  assert.equal(looper.snapshot("gtr").state, TrackState.PLAY_QUEUED);
});

test("stopping while recording keeps the take and skips the playback policy", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("gtr", planned({ lengthBars: 4 }));
  looper.record("gtr", 0); // records 4..20
  run(looper, 0, 5);
  looper.stop("gtr", 5); // stops at 8
  run(looper, 5, 30);
  assert.equal(looper.snapshot("gtr").state, TrackState.STOPPED);
});

test("stopAll stops every sounding track", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("a", planned({ lengthBars: 1 }));
  looper.upsertTrack("b", planned({ lengthBars: 1 }));
  looper.upsertTrack("c", planned());
  looper.record("a", 0);
  looper.record("b", 0);
  run(looper, 0, 9);
  assert.equal(looper.stopAll(9), 2);
  run(looper, 9, 12);
  assert.equal(looper.snapshot("a").state, TrackState.STOPPED);
  assert.equal(looper.snapshot("b").state, TrackState.STOPPED);
  assert.equal(looper.snapshot("c").state, TrackState.EMPTY);
});

test("confirmRecordStart shifts the schedule when Live launched later", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("gtr", planned({ lengthBars: 1 }));
  looper.record("gtr", 3.99); // expected start 4
  run(looper, 3.99, 7.99); // the looper believes it is recording since 4
  looper.confirmRecordStart("gtr", 8.02); // Live actually started at 8
  assert.equal(looper.snapshot("gtr").takeStart, 8);
  assert.equal(looper.snapshot("gtr").state, TrackState.RECORDING);

  const actions = run(looper, 8.02, 13);
  assert.deepEqual(actions.map((a) => a.type), [ActionType.RECORD_END]);
  assert.ok(actions[0].at >= 12);
});

test("confirmRecordStart only applies once per take", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("gtr", planned({ lengthBars: 1 }));
  looper.record("gtr", 0);
  run(looper, 0, 4);
  looper.confirmRecordStart("gtr", 4);
  looper.confirmRecordStart("gtr", 6);
  assert.equal(looper.snapshot("gtr").takeStart, 4);
});

test("start restarts the plan so scheduled tracks record again", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("gtr", planned({ startMode: "bar", startBar: 2, lengthBars: 1 }));
  looper.start(0);
  run(looper, 0, 12);
  assert.equal(looper.snapshot("gtr").state, TrackState.PLAYING);
  looper.start(0);
  assert.equal(looper.snapshot("gtr").state, TrackState.EMPTY);
  assert.equal(run(looper, 0, 4).length, 1);
});

test("plan bars are relative to where the plan started", async (t) => {
  await t.test("starting on a bar line makes it bar 1", () => {
    const looper = new Looper({ quantization: ONE_BAR });
    looper.upsertTrack("gtr", planned({ startMode: "bar", startBar: 2, lengthBars: 1 }));
    looper.start(64.02); // transport started at song bar 17
    const [record] = run(looper, 64.02, 70);
    assert.equal(record.type, ActionType.RECORD);
    assert.equal(looper.snapshot("gtr").takeStart, 68);
  });

  await t.test("starting mid-bar makes the next bar line bar 1", () => {
    const looper = new Looper({ quantization: ONE_BAR });
    looper.start(65.5);
    assert.equal(looper.origin, 68);
  });

  await t.test("a count-in (negative song time) starts the plan at 0", () => {
    const looper = new Looper({ quantization: ONE_BAR });
    looper.start(-8);
    assert.equal(looper.origin, 0);
  });

  await t.test("'untilBar' playback is relative too", () => {
    const looper = new Looper({ quantization: ONE_BAR });
    looper.upsertTrack("bass", planned({ lengthBars: 1, playbackMode: "untilBar", playbackUntilBar: 5 }));
    looper.start(32);
    looper.record("bass", 32); // records 36..40, stops at 48 (plan bar 5)
    const stop = run(looper, 32, 50).find((a) => a.type === ActionType.STOP);
    assert.equal(stop.at, 44);
  });
});

test("a forward jump is told apart from a stalled clock", () => {
  const stalled = new Looper({ quantization: ONE_BAR });
  stalled.start(0);
  stalled.tick(1);
  stalled.tick(9, 8); // 8 beats passed in real time: no jump
  assert.equal(stalled.origin, 0);

  const jumped = new Looper({ quantization: ONE_BAR });
  jumped.start(0);
  jumped.tick(5);
  jumped.tick(13, 0.05); // 8 beats in one 20 ms tick: the user jumped forward
  assert.equal(jumped.origin, 7.95);
});

test("relocating the transport moves the schedule with it", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("gtr", planned({ lengthBars: 2, playbackMode: "bars", playbackBars: 2 }));
  looper.upsertTrack("keys", planned({ startMode: "bar", startBar: 9, lengthBars: 1 }));
  looper.start(0);
  looper.record("gtr", 0); // records 4..12, stops at 20
  run(looper, 0, 6);

  // Jump back 4 bars while recording: everything pending moves 16 beats earlier.
  const actions = run(looper, -10, 40).map((a) => [a.type, a.trackId, a.at]);
  assert.equal(looper.origin, -16);
  assert.equal(looper.snapshot("gtr").takeStart, -12);
  assert.deepEqual(actions, [
    [ActionType.RECORD_END, "gtr", -4],
    [ActionType.STOP, "gtr", 0],
    [ActionType.RECORD, "keys", 12],
    [ActionType.RECORD_END, "keys", 20],
  ]);
});

test("upsertTrack merges settings for known tracks", () => {
  const looper = new Looper();
  looper.upsertTrack("gtr", planned({ lengthBars: 8 }));
  looper.upsertTrack("gtr", planned({ playbackMode: "bars" }));
  const settings = looper.tracks.get("gtr").settings;
  assert.equal(settings.lengthBars, 8);
  assert.equal(settings.playbackMode, "bars");
});

test("describeTrack labels", async (t) => {
  const settings = normalizeTrackSettings(planned());
  const snapshot = (fields) => Object.assign({ takeStart: null, takeLength: null, nextEventAt: null }, fields);

  await t.test("empty tracks show how they start", () => {
    assert.equal(describeTrack(snapshot({ state: TrackState.EMPTY }), settings, 0, 4), "READY");
    const scheduled = normalizeTrackSettings(planned({ startMode: "bar", startBar: 5 }));
    assert.equal(describeTrack(snapshot({ state: TrackState.EMPTY }), scheduled, 0, 4), "WAIT bar 5");
  });

  await t.test("recording and playing show the bar within the loop", () => {
    const take = { takeStart: 4, takeLength: 8 };
    assert.equal(describeTrack(snapshot(Object.assign({ state: TrackState.RECORDING }, take)), settings, 4, 4), "REC 1/2");
    assert.equal(describeTrack(snapshot(Object.assign({ state: TrackState.PLAYING }, take)), settings, 17, 4), "PLAY 2/2");
  });

  await t.test("the loop position never goes negative after a jump back", () => {
    const take = { state: TrackState.PLAYING, takeStart: 16, takeLength: 8 };
    assert.equal(describeTrack(snapshot(take), settings, 4, 4), "PLAY 2/2");
  });

  await t.test("queued states show the target bar", () => {
    const queued = snapshot({ state: TrackState.RECORD_QUEUED, takeStart: 12, takeLength: 4 });
    assert.equal(describeTrack(queued, settings, 10, 4), "QUEUED bar 4");
  });

  await t.test("a free recording counts bars until it is closed", () => {
    const free = snapshot({ state: TrackState.RECORDING, takeStart: 4, takeLength: null });
    assert.equal(describeTrack(free, normalizeTrackSettings({}), 13, 4), "REC 3");
  });

  await t.test("a closed free recording shows the bar its loop starts", () => {
    const closing = snapshot({ state: TrackState.RECORDING, takeStart: 4, takeLength: 12 });
    assert.equal(describeTrack(closing, normalizeTrackSettings({}), 13, 4), "REC 3 > LOOP bar 5");
  });
});

test("describePlan shows what a track does when the plan starts", () => {
  assert.equal(describePlan(normalizeTrackSettings({})), "READY");
  assert.equal(describePlan(normalizeTrackSettings(planned())), "READY");
  assert.equal(describePlan(normalizeTrackSettings(planned({ startMode: "bar", startBar: 5 }))), "WAIT bar 5");
});

test("free recording: REC starts, REC again closes the loop on the next boundary", () => {
  const looper = new Looper({ signature: FOUR_FOUR, quantization: ONE_BAR });
  looper.upsertTrack("gtr"); // free is the default
  looper.start(0);
  assert.equal(looper.record("gtr", 1), true); // records from 4
  let actions = run(looper, 0, 13);
  assert.deepEqual(actions.map((a) => [a.type, a.lengthBeats]), [[ActionType.RECORD, null]]);
  assert.equal(looper.snapshot("gtr").state, TrackState.RECORDING);
  assert.equal(looper.snapshot("gtr").takeLength, null, "no length until closed");

  assert.equal(looper.record("gtr", 13.5), true); // closes at 16
  actions = run(looper, 13.75, 20);
  assert.deepEqual(actions.map((a) => [a.type, a.at]), [
    [ActionType.CLOSE_RECORD, 12 + 0.25 * 7], // inside the launch window before 16
    [ActionType.RECORD_END, 16],
  ]);
  assert.equal(looper.snapshot("gtr").state, TrackState.PLAYING);
  assert.equal(looper.snapshot("gtr").takeLength, 12, "three bars");
});

test("REC while recording a planned take ends it early instead of starting another", () => {
  const looper = new Looper({ signature: FOUR_FOUR, quantization: ONE_BAR });
  looper.upsertTrack("gtr", planned({ lengthBars: 8 }));
  looper.start(0);
  looper.record("gtr", 1); // 4..36
  run(looper, 0, 9);
  assert.equal(looper.record("gtr", 9), true); // closes at 12
  const actions = run(looper, 9.25, 13);
  assert.deepEqual(actions.map((a) => a.type), [ActionType.CLOSE_RECORD, ActionType.RECORD_END]);
  assert.equal(looper.snapshot("gtr").takeLength, 8);
  assert.equal(looper.snapshot("gtr").state, TrackState.PLAYING);
});

test("REC near the end of a planned take changes nothing", () => {
  const looper = new Looper({ signature: FOUR_FOUR, quantization: ONE_BAR });
  looper.upsertTrack("gtr", planned({ lengthBars: 1 }));
  looper.start(0);
  looper.record("gtr", 1); // 4..8
  run(looper, 0, 5);
  assert.equal(looper.record("gtr", 5), false, "the take already ends at 8");
});

test("PLAY/STOP during a free recording keeps the take and stops", () => {
  const looper = new Looper({ signature: FOUR_FOUR, quantization: ONE_BAR });
  looper.upsertTrack("gtr");
  looper.start(0);
  looper.record("gtr", 1); // records from 4
  run(looper, 0, 9);
  assert.equal(looper.playStop("gtr", 9), true); // stops at 12
  const actions = run(looper, 9.25, 13);
  assert.deepEqual(actions.map((a) => a.type), [ActionType.STOP, ActionType.RECORD_END]);
  assert.equal(looper.snapshot("gtr").state, TrackState.STOPPED);
  assert.equal(looper.snapshot("gtr").takeLength, 8);
  looper.playStop("gtr", 13); // relaunches the take at 16
  assert.deepEqual(run(looper, 13.25, 16).map((a) => a.type), [ActionType.PLAY]);
});

test("free tracks are left out of the plan", () => {
  const looper = new Looper({ signature: FOUR_FOUR, quantization: ONE_BAR });
  looper.upsertTrack("free");
  looper.upsertTrack("freeAtBar", { startMode: "bar", startBar: 2 });
  looper.start(0);
  assert.deepEqual(run(looper, 0, 8), [], "free tracks never start at a bar");
});

test("a jump right after play moves the start of the plan instead of shifting it", () => {
  const looper = new Looper({ signature: FOUR_FOUR, quantization: ONE_BAR });
  looper.upsertTrack("gtr", planned({ startMode: "bar", startBar: 2 }));
  looper.start(37.2); // Live still reports where the transport stopped last time
  looper.tick(37.2, 0);
  const actions = looper.tick(0.02, 0.02); // ...and then where playback really started
  assert.equal(looper.origin, 0, "bar 1 of the plan is the bar line where playback started");
  assert.deepEqual(actions.map((a) => a.type), [ActionType.RECORD], "bar 2 launches on time");
  assert.equal(looper.snapshot("gtr").takeStart, 4);
});

test("a jump once something is scheduled still shifts the schedule", () => {
  const looper = new Looper({ signature: FOUR_FOUR, quantization: ONE_BAR });
  looper.upsertTrack("gtr", planned());
  looper.start(0);
  looper.tick(1, 1);
  looper.record("gtr", 1); // records at 4
  looper.tick(9.02, 0.02); // the transport jumps 8 beats ahead
  assert.equal(looper.snapshot("gtr").takeStart, 4 + 8);
});

test("PLAY/STOP on a track with no take in this run asks Live for its latest clip", async (t) => {
  const setup = (settings) => {
    const looper = new Looper({ signature: FOUR_FOUR, quantization: ONE_BAR });
    looper.upsertTrack("gtr", settings);
    looper.start(0);
    return looper;
  };

  await t.test("it never records", () => {
    const looper = setup();
    assert.equal(looper.playStop("gtr", 1), true);
    assert.deepEqual(run(looper, 0, 4).map((a) => a.type), [ActionType.PLAY]);
  });

  await t.test("the playback policy counts from the play", () => {
    const looper = setup({ playbackMode: "bars", playbackBars: 4 });
    looper.playStop("gtr", 1); // plays at 4
    looper.tick(1);
    looper.setTakeLength("gtr", 8); // the adapter found a 2-bar clip
    assert.equal(looper.snapshot("gtr").takeLength, 8);
    const actions = run(looper, 1.25, 21);
    assert.deepEqual(actions.map((a) => [a.type, a.at]), [[ActionType.STOP, 16]]); // 4 + 4 bars, launched one bar ahead
    assert.equal(looper.snapshot("gtr").state, TrackState.STOPPED);
  });

  await t.test("without a clip the play is dropped", () => {
    const looper = setup();
    looper.playStop("gtr", 1);
    looper.tick(1);
    looper.cancelPlay("gtr");
    assert.equal(looper.snapshot("gtr").state, TrackState.EMPTY);
    assert.deepEqual(run(looper, 1.25, 8), []);
  });
});

test("playAll plays every silent track and leaves sounding ones alone", () => {
  const looper = new Looper({ signature: FOUR_FOUR, quantization: ONE_BAR });
  looper.upsertTrack("gtr", planned({ lengthBars: 1 }));
  looper.upsertTrack("keys");
  looper.start(0);
  looper.record("gtr", 0); // 4..8, then plays
  run(looper, 0, 9);
  assert.deepEqual(looper.playAll(9), ["keys"]);
  assert.equal(looper.snapshot("keys").state, TrackState.PLAY_QUEUED);
});

test("settings only apply in the modes that use them", () => {
  const settings = (fields) => normalizeTrackSettings(fields);
  assert.equal(settingApplies("lengthBars", settings({})), false, "free recording has no length");
  assert.equal(settingApplies("lengthBars", settings(planned())), true);
  assert.equal(settingApplies("startBar", settings(planned())), false);
  assert.equal(settingApplies("startBar", settings(planned({ startMode: "bar" }))), true);
  assert.equal(settingApplies("playbackBars", settings({})), false, "loop plays until stopped");
  assert.equal(settingApplies("playbackBars", settings({ playbackMode: "bars" })), true);
  assert.equal(settingApplies("playbackUntilBar", settings({ playbackMode: "untilBar" })), true);
  assert.equal(settingApplies("playbackMode", settings({})), true, "unconditional settings always apply");
});

test("a clip launched with the transport stopped plays under the playback policy", () => {
  const looper = new Looper({ signature: FOUR_FOUR, quantization: ONE_BAR });
  looper.upsertTrack("gtr", { playbackMode: "untilBar", playbackUntilBar: 3 });
  looper.start(0);
  looper.markPlaying("gtr", 0, 8);
  assert.equal(looper.snapshot("gtr").state, TrackState.PLAYING);
  const actions = run(looper, 0, 9);
  assert.deepEqual(actions.map((a) => [a.type, a.at]), [[ActionType.STOP, 4]]); // bar 3 starts at 8
  assert.equal(looper.snapshot("gtr").state, TrackState.STOPPED);
});

test("the locked playback settings are real settings", () => {
  for (const key of PLAYBACK_SETTINGS) assert.ok(key in DEFAULT_TRACK_SETTINGS, key);
});

test("describePlayback summarises the playback policy", () => {
  assert.equal(describePlayback(normalizeTrackSettings({})), "Loop");
  assert.equal(describePlayback(normalizeTrackSettings({ playbackMode: "bars", playbackBars: 8 })), "8 bars");
  assert.equal(describePlayback(normalizeTrackSettings({ playbackMode: "untilBar", playbackUntilBar: 17 })), "Until bar 17");
});

test("clips launched and stopped in Live are followed", () => {
  const looper = new Looper({ signature: FOUR_FOUR, quantization: ONE_BAR });
  looper.upsertTrack("gtr", { playbackMode: "bars", playbackBars: 2 });
  looper.start(0);
  looper.followLaunch("gtr", 4.03, 16); // a 4-bar clip launched on the bar at 4
  let snapshot = looper.snapshot("gtr");
  assert.equal(snapshot.state, TrackState.PLAYING);
  assert.equal(snapshot.takeStart, 4);
  assert.deepEqual(run(looper, 4.25, 13).map((a) => [a.type, a.at]), [[ActionType.STOP, 8]], "2 bars from its launch");

  looper.followLaunch("gtr", 16.01, 16);
  looper.followStop("gtr"); // stopped from Live's Session view
  snapshot = looper.snapshot("gtr");
  assert.equal(snapshot.state, TrackState.STOPPED);
  assert.deepEqual(run(looper, 16.25, 30), [], "the policy's stop is dropped");
});

test("overview rows describe each track's state and settings", () => {
  const free = normalizeTrackSettings({ name: "Bass" });
  const scheduled = normalizeTrackSettings(planned({ name: "Keys", startMode: "bar", startBar: 5, playbackMode: "untilBar" }));
  assert.deepEqual(overviewRow(free, null, false, 0, 4), ["Bass", "READY", "Free", "Loop"]);
  assert.deepEqual(overviewRow(scheduled, null, false, 0, 4), ["Keys", "WAIT bar 5", "Bar 5, 4 bars", "Until bar 17"]);

  const playing = { state: TrackState.PLAYING, takeStart: 0, takeLength: 8, nextEventAt: null };
  assert.deepEqual(overviewRow(free, playing, true, 5, 4), ["Bass", "PLAY 2/2", "Free", "Loop"]);
  assert.equal(OVERVIEW_COLUMNS.length, overviewRow(free, null, false, 0, 4).length);
});

test("overview cells fill a fixed grid", () => {
  const blank = OVERVIEW_COLUMNS.map(() => "");
  const cells = overviewCells([["Bass", "READY", "Free", "Loop"]]);
  assert.equal(cells.length, OVERVIEW_ROWS);
  assert.deepEqual(cells[0], ["Bass", "READY", "Free", "Loop"]);
  assert.deepEqual(cells[1], blank, "unused rows are blank");

  const long = overviewCells([["A track name far too long for the column"]])[0][0];
  assert.equal(long.length, OVERVIEW_COLUMNS[0].characters);
  assert.ok(long.endsWith("…"));

  const many = Array.from({ length: OVERVIEW_ROWS + 3 }, (_, i) => [`T${i}`]);
  const shown = overviewCells(many);
  assert.equal(shown.length, OVERVIEW_ROWS);
  assert.equal(shown[OVERVIEW_ROWS - 2][0], `T${OVERVIEW_ROWS - 2}`);
  assert.equal(shown[OVERVIEW_ROWS - 1][0], "+4 more tracks");
});

test("describeRecording", () => {
  assert.equal(describeRecording(normalizeTrackSettings({})), "Free");
  assert.equal(describeRecording(normalizeTrackSettings(planned({ lengthBars: 2 }))), "Manual, 2 bars");
  assert.equal(describeRecording(normalizeTrackSettings(planned({ startMode: "bar", startBar: 9 }))), "Bar 9, 4 bars");
});

test("icons blink on the first half of each beat while their command waits", () => {
  assert.equal(iconLit(true, 4.25, false), true);
  assert.equal(iconLit(true, 4.75, false), false);
  assert.equal(iconLit(false, 4.25, false), false, "nothing waits");
  assert.equal(iconLit(true, null, false), false, "transport stopped");
  assert.equal(iconLit(false, null, true), true, "a press flash lights it anyway");
  assert.notDeepEqual(iconColor("record", true), iconColor("record", false));
});

test("PLAY/STOP shows what a press would do, and stop while a stop waits", () => {
  assert.equal(playStopIcon(null), "play");
  assert.equal(playStopIcon(TrackState.STOPPED), "play");
  assert.equal(playStopIcon(TrackState.PLAY_QUEUED), "play");
  assert.equal(playStopIcon(TrackState.PLAYING), "stop");
  assert.equal(playStopIcon(TrackState.RECORDING), "stop");
  assert.equal(playStopIcon(TrackState.STOP_QUEUED), "stop");
});

test("track buttons wait while their command is queued", () => {
  const free = normalizeTrackSettings({});
  const snapshot = (state, takeLength = null) => ({ state, takeStart: 0, takeLength, nextEventAt: null });
  assert.deepEqual(trackPendingButtons(null, free), { rec: false, playstop: false });
  assert.deepEqual(trackPendingButtons(snapshot(TrackState.RECORD_QUEUED), free), { rec: true, playstop: false });
  assert.deepEqual(trackPendingButtons(snapshot(TrackState.RECORDING), free), { rec: false, playstop: false });
  assert.equal(trackPendingButtons(snapshot(TrackState.RECORDING, 8), free).rec, true, "a closed free take waits for its loop");
  assert.equal(trackPendingButtons(snapshot(TrackState.RECORDING, 8), normalizeTrackSettings(planned())).rec, false);
  assert.equal(trackPendingButtons(snapshot(TrackState.PLAY_QUEUED), free).playstop, true);
  assert.equal(trackPendingButtons(snapshot(TrackState.STOP_QUEUED), free).playstop, true);
});

test("ButtonIcons shows one icon and only sends changes", () => {
  const boxes = {};
  const box = (name) => (boxes[name] = boxes[name] || { hidden: 0, messages: [], message(...args) { this.messages.push(args); } });
  const icons = new ButtonIcons(box);
  icons.show("playstop", ["play", "stop"], "stop", false);
  assert.equal(boxes.playstop_icon_play.hidden, 1);
  assert.equal(boxes.playstop_icon_stop.hidden, 0);
  assert.deepEqual(boxes.playstop_icon_stop.messages, [["bgfillcolor", ...iconColor("stop", false)]]);
  icons.show("playstop", ["play", "stop"], "stop", false);
  assert.equal(boxes.playstop_icon_stop.messages.length, 1, "no change, nothing sent");
  icons.show("playstop", ["play", "stop"], "stop", true);
  assert.deepEqual(boxes.playstop_icon_stop.messages[1], ["bgfillcolor", ...iconColor("stop", true)]);
});

test("a recording planned at bar 1 gets a lead-in bar instead of being skipped", async (t) => {
  await t.test("play on a bar line: bar 1 moves to the next bar line", () => {
    const looper = new Looper({ quantization: ONE_BAR });
    looper.upsertTrack("drums", planned({ startMode: "bar", startBar: 1, lengthBars: 2 }));
    looper.start(0.02);
    assert.equal(looper.origin, 4);
    const [record] = run(looper, 0.02, 6).filter((a) => a.type === ActionType.RECORD);
    assert.deepEqual([record.trackId, record.at, record.lengthBeats], ["drums", 0.02, 8]);
    assert.equal(looper.snapshot("drums").takeStart, 4);
  });

  await t.test("without a track at bar 1 the plan starts where play was pressed", () => {
    const looper = new Looper({ quantization: ONE_BAR });
    looper.upsertTrack("bass", planned({ startMode: "bar", startBar: 2 }));
    looper.start(0.02);
    assert.equal(looper.origin, 0);
  });

  await t.test("without quantization nothing is pushed", () => {
    const looper = new Looper({ quantization: 0 });
    looper.upsertTrack("drums", planned({ startMode: "bar", startBar: 1 }));
    looper.start(0.02);
    assert.equal(looper.origin, 0);
  });

  await t.test("a plan started by the looper's own launches keeps its bar line", () => {
    const looper = new Looper({ quantization: ONE_BAR });
    looper.upsertTrack("drums", planned({ startMode: "bar", startBar: 1 }));
    looper.start(16.05, true);
    assert.equal(looper.origin, 16);
  });
});

test("a recording launched with the transport stopped runs from bar 1", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("drums", planned({ startMode: "bar", startBar: 1, lengthBars: 2 }));
  looper.upsertTrack("keys", {});
  assert.deepEqual(looper.firstBarRecordings(), ["drums"]);
  looper.start(0, true);
  looper.markRecording("drums", 0);
  looper.markRecording("keys", 0);
  const actions = run(looper, 0, 10);
  // No second launch: the planned take just ends after its length and loops.
  assert.ok(!actions.some((a) => a.type === ActionType.RECORD));
  assert.deepEqual(actions.filter((a) => a.type === ActionType.RECORD_END).map((a) => [a.trackId, a.at]), [["drums", 8]]);
  assert.equal(looper.snapshot("drums").state, TrackState.PLAYING);
  // A free one records until REC closes it.
  assert.equal(looper.snapshot("keys").state, TrackState.RECORDING);
  assert.equal(looper.record("keys", 10), true);
});

test("a track already playing a clip skips its planned recording in this run", () => {
  const looper = new Looper({ quantization: ONE_BAR });
  looper.upsertTrack("bass", planned({ startMode: "bar", startBar: 2 }));
  looper.start(0);
  looper.markPlaying("bass", 0, 8);
  const actions = run(looper, 0, 12);
  assert.ok(!actions.some((a) => a.type === ActionType.RECORD));
  looper.stop("bass", 12);
  assert.ok(!run(looper, 12, 20).some((a) => a.type === ActionType.RECORD));
});
