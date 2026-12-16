/**
 * Open Looper track device ([v8] entry point).
 *
 * Lightweight per-track device: registers its Live track and settings with
 * the master, forwards its buttons as commands and displays the track state
 * broadcast by the master.
 */

autowatch = 1;
inlets = 1;
outlets = 2;

const OUTLET_MASTER = 0;
const OUTLET_DISPLAY = 1;

const core = require("ol_core");

/** Settings backed by menus and toggles, which send an index instead of a value. */
const ENUM_SETTINGS = {
  recordMode: core.RECORD_MODES,
  startMode: core.START_MODES,
  playbackMode: core.PLAYBACK_MODES,
};

/** Controls (by varname) of the planned-only settings and their labels: hidden in free mode. */
const PLANNED_CONTROLS = core.PLANNED_SETTINGS.flatMap((key) => [key, `${key}Label`]);

let trackId = null;
let trackApi = null;
let devicePatcher = null;
const settings = Object.assign({}, core.DEFAULT_TRACK_SETTINGS);
let lastState = null;
/** Whether a master has accepted this track's registration. */
let connected = false;

// ---------------------------------------------------------------------------
// Lifecycle
// ---------------------------------------------------------------------------

function init() {
  devicePatcher = this.patcher;
  trackApi = new LiveAPI(onTrackChanged, "this_device canonical_parent");
  trackApi.property = "name";
  trackId = String(trackApi.id);
  settings.name = trackApi.get("name")[0];
  for (const key of Object.keys(core.DEFAULT_TRACK_SETTINGS)) {
    const box = this.patcher.getnamed(key);
    if (box) applySetting(key, box.getvalueof());
  }
  updateLayout();
  register();
}

function notifydeleted() {
  if (trackId !== null) outlet(OUTLET_MASTER, "unregister", trackId);
}

function onTrackChanged(args) {
  if (args[0] !== "name" || trackId === null) return;
  settings.name = args[1];
  register();
}

// ---------------------------------------------------------------------------
// UI
// ---------------------------------------------------------------------------

/** setting <key> <value>: sent by the parameter objects of the device. */
function setting(key, value) {
  applySetting(key, value);
  if (key === "recordMode") updateLayout();
  register();
  showPlan();
}

function rec() {
  sendCommand("rec");
}

function playstop() {
  sendCommand("playstop");
}

function stop() {
  sendCommand("stop");
}

function mute() {
  sendCommand("mute");
}

// ---------------------------------------------------------------------------
// Messages from the master
// ---------------------------------------------------------------------------

/** The master (re)loaded and asks every track to register. */
function hello() {
  register();
}

/** The master accepted a registration. */
function registered(id) {
  if (String(id) !== trackId) return;
  connected = true;
  showPlan();
}

/** The transport stopped: the next play starts the plan again. */
function stopped() {
  lastState = null;
  showPlan();
}

/** The master device was removed. */
function bye() {
  connected = false;
  lastState = null;
  outlet(OUTLET_DISPLAY, "set", "Waiting for master...");
}

function state(id, trackState, muted, takeStart, takeLength, nextEventAt) {
  if (String(id) !== trackId) return;
  const orNull = (value) => (value === "none" ? null : value);
  lastState = {
    state: trackState,
    muted: Boolean(muted),
    takeStart: orNull(takeStart),
    takeLength: orNull(takeLength),
    nextEventAt: orNull(nextEventAt),
  };
}

function time(now, barLength) {
  if (lastState) outlet(OUTLET_DISPLAY, "set", core.describeTrack(lastState, settings, now, barLength));
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function applySetting(key, value) {
  if (!(key in core.DEFAULT_TRACK_SETTINGS)) {
    post(`Open Looper: unknown setting ${key}\n`);
    return;
  }
  const raw = Array.isArray(value) ? value[0] : value;
  settings[key] = ENUM_SETTINGS[key] ? ENUM_SETTINGS[key][raw] : Math.round(raw);
}

/** Free recording needs no plan settings, so they are only shown for planned recording. */
function updateLayout() {
  if (!devicePatcher) return;
  const hidden = settings.recordMode === "free";
  for (const name of PLANNED_CONTROLS) {
    const box = devicePatcher.getnamed(name);
    if (box) box.hidden = hidden;
  }
}

/** While the transport is stopped, shows what this track will do on play. */
function showPlan() {
  if (connected && !lastState) outlet(OUTLET_DISPLAY, "set", core.describePlan(settings));
}

function register() {
  if (trackId === null) return;
  const message = ["register", trackId];
  for (const [key, value] of Object.entries(settings)) message.push(key, value);
  outlet(OUTLET_MASTER, message);
}

function sendCommand(command) {
  if (trackId !== null) outlet(OUTLET_MASTER, command, trackId);
}
