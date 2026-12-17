"use strict";

/**
 * Generates the Max patches of the devices (devices/*.maxpat).
 *
 * Patches are thin wiring around the [v8] scripts in src/, so they are
 * described here as code instead of being edited by hand: diffs stay
 * readable and menu items cannot drift from the enums in ol_core.js.
 *
 * Usage: node tools/build-patches.js
 */

const fs = require("node:fs");
const path = require("node:path");
const core = require("../src/ol_core.js");

const OUTPUT_DIR = path.join(__dirname, "..", "devices");

/** Messages between devices; names without "---" are shared by every device in the set. */
const TO_MASTER = "ol_to_master";
const TO_TRACKS = "ol_to_tracks";
const TICK_MS = 20;

const START_MODE_LABELS = { manual: "Manual", bar: "At bar" };
const PLAYBACK_MODE_LABELS = { loop: "Loop", bars: "Bars", untilBar: "Until bar" };
/** Button symbols (live.text in button mode) and the colour of REC's. */
/** Values of the panel object's "shape" attribute. */
const PANEL_SHAPES = { rectangle: 0, circle: 1, triangle: 2 };
const RED = [0.94, 0.27, 0.24, 1];
const GREEN = [0.36, 0.8, 0.4, 1];
const LIGHT = [0.85, 0.85, 0.85, 1];
/**
 * Icons of the command buttons, as shapes in a row. Every shape is drawn in an
 * ICON_SIZE box, so all icons have the same height; `inset` shrinks a shape
 * that looks bigger than the others at the same size (a filled square).
 */
const ICON_SIZE = 16;
const ICON_GAP = 2;
const ICONS = {
  play: [{ shape: "triangle", color: GREEN }],
  stop: [{ shape: "rectangle", color: LIGHT, inset: 1 }],
  record: [{ shape: "circle", color: RED }],
  playStop: [{ shape: "triangle", color: GREEN }, { text: "/", color: LIGHT, width: 6 }, { shape: "rectangle", color: LIGHT, inset: 1 }],
};
/** Height of a Live device, and of each row of the master's track overview. */
const DEVICE_HEIGHT = 169;
const OVERVIEW_ROW_HEIGHT = 16;
const MIDI_RECORD_QUANTIZATION_LABELS = ["None", "1/4", "1/8", "1/8T", "1/8+1/8T", "1/16", "1/16T", "1/16+1/16T", "1/32"];

// ---------------------------------------------------------------------------
// Patch builder
// ---------------------------------------------------------------------------

class PatchBuilder {
  constructor() {
    this.boxes = [];
    this.lines = [];
    this.nextRow = 0;
  }

  /** Adds a box and returns its id. Boxes are stacked in the patching view. */
  add(maxclass, fields) {
    const id = `obj-${this.boxes.length + 1}`;
    const row = this.nextRow++;
    const box = Object.assign(
      {
        id,
        maxclass,
        numinlets: 1,
        numoutlets: 0,
        patching_rect: [20 + (row % 3) * 260, 20 + Math.floor(row / 3) * 40, 220, 22],
      },
      fields
    );
    this.boxes.push({ box });
    return id;
  }

  object(text, numinlets, numoutlets) {
    return this.add("newobj", { text, numinlets, numoutlets, outlettype: new Array(numoutlets).fill("") });
  }

  message(text, presentationRect) {
    return this.add("message", Object.assign({ text, numinlets: 2, numoutlets: 1, outlettype: [""] }, presented(presentationRect)));
  }

  /** A `varname` lets the script find the comment, e.g. to hide it. */
  comment(text, presentationRect, varname) {
    return this.add("live.comment", Object.assign({ text, numinlets: 1 }, varname ? { varname } : {}, presented(presentationRect)));
  }

  /** Text the script rewrites ("set ..."); starts hidden. */
  label(varname, presentationRect) {
    return this.add("comment", Object.assign({ text: "", varname, numinlets: 1, hidden: 1 }, presented(presentationRect)));
  }

  toggle(varname, longname, initial, presentationRect) {
    return this.add(
      "live.toggle",
      Object.assign(
        {
          varname,
          numoutlets: 1,
          outlettype: [""],
          parameter_enable: 1,
          saved_attribute_attributes: parameter(longname, {
            parameter_type: 2,
            parameter_enum: ["off", "on"],
            parameter_initial_enable: 1,
            parameter_initial: [initial],
          }),
        },
        presented(presentationRect)
      )
    );
  }

  menu(varname, longname, items, initial, presentationRect) {
    return this.add(
      "live.menu",
      Object.assign(
        {
          varname,
          numoutlets: 3,
          outlettype: ["", "", "float"],
          parameter_enable: 1,
          saved_attribute_attributes: parameter(longname, {
            parameter_type: 2,
            parameter_enum: items,
            parameter_initial_enable: 1,
            parameter_initial: [initial],
          }),
        },
        presented(presentationRect)
      )
    );
  }

  integer(varname, longname, min, max, initial, presentationRect) {
    return this.add(
      "live.numbox",
      Object.assign(
        {
          varname,
          numoutlets: 2,
          outlettype: ["", "float"],
          parameter_enable: 1,
          saved_attribute_attributes: parameter(longname, {
            parameter_type: 1,
            parameter_mmin: min,
            parameter_mmax: max,
            parameter_initial_enable: 1,
            parameter_initial: [initial],
          }),
        },
        presented(presentationRect)
      )
    );
  }

  /** Small text, e.g. a cell of the track overview; with a varname the script can rewrite it ("set ..."). */
  cell(text, presentationRect, { varname, bold } = {}) {
    return this.add(
      "comment",
      Object.assign({ text, numinlets: 1, fontsize: 10 }, varname ? { varname } : {}, bold ? { fontface: 1 } : {}, presented(presentationRect))
    );
  }

  /** A flat shape that ignores clicks: one of PANEL_SHAPES, filled with `color`. */
  shape(kind, presentationRect, color) {
    return this.add(
      "panel",
      Object.assign(
        {
          numinlets: 1,
          shape: PANEL_SHAPES[kind],
          rounded: 0,
          border: 0,
          shadow: 0,
          ignoreclick: 1,
          bgfillcolor: color,
          bgfillcolor_type: "color",
          bgfillcolor_color: color,
        },
        // A triangle pointing right: base on the left, tip at the vertical centre.
        kind === "triangle" ? { horizontal_direction: 0, vertical_direction: 1 } : {},
        presented(presentationRect)
      )
    );
  }

  /**
   * A command button drawn as an icon (see ICONS). The icon is made of flat
   * shapes; on top of it, a transparent live.text in button mode takes the
   * clicks. Like the other controls it is a Live parameter, so it can be MIDI mapped.
   */
  iconButton(varname, longname, icon, presentationRect) {
    const [x, y, width, height] = presentationRect;
    const top = y + (height - ICON_SIZE) / 2;
    const parts = ICONS[icon];
    const iconsWidth = parts.reduce((total, part) => total + (part.width || ICON_SIZE), 0) + ICON_GAP * (parts.length - 1);
    let left = x + (width - iconsWidth) / 2;
    for (const part of parts) {
      const partWidth = part.width || ICON_SIZE;
      if (part.shape) {
        const inset = part.inset || 0;
        this.shape(part.shape, [left + inset, top + inset, partWidth - 2 * inset, ICON_SIZE - 2 * inset], part.color);
      } else {
        this.add("comment", Object.assign({ text: part.text, numinlets: 1, fontsize: 14, textcolor: part.color, ignoreclick: 1 }, presented([left - 2, top - 2, partWidth + 4, ICON_SIZE + 4])));
      }
      left += partWidth + ICON_GAP;
    }
    const clear = [0, 0, 0, 0];
    return this.add(
      "live.text",
      Object.assign(
        {
          varname,
          text: "",
          texton: "",
          mode: 0,
          rounded: 0,
          bgcolor: clear,
          bgoncolor: clear,
          activebgcolor: clear,
          activebgoncolor: clear,
          bordercolor: clear,
          focusbordercolor: clear,
          numoutlets: 2,
          outlettype: ["", ""],
          parameter_enable: 1,
          saved_attribute_attributes: parameter(longname, { parameter_type: 2, parameter_enum: ["off", "on"] }),
        },
        presented(presentationRect)
      )
    );
  }

  connect(source, destination, outlet = 0, inlet = 0) {
    this.lines.push({ patchline: { source: [source, outlet], destination: [destination, inlet] } });
  }

  /** Sends a control's output to the script as "<prefix> <value>". */
  forward(control, prefix, script) {
    const prepend = this.object(`prepend ${prefix}`, 1, 1);
    this.connect(control, prepend);
    this.connect(prepend, script);
  }

  /**
   * Sends a fixed message to the script once per press. A button may output a
   * bang or 1 on press and 0 on release: only the release is dropped.
   */
  trigger(button, text, script) {
    const message = this.message(text);
    const bangs = this.object("route bang", 2, 2);
    const notZero = this.object("sel 0", 2, 2);
    this.connect(button, bangs);
    this.connect(bangs, message, 0);
    this.connect(bangs, notZero, 1);
    this.connect(notZero, message, 1);
    this.connect(message, script);
  }

  /** Stereo pass-through, so the device can sit on any audio chain. */
  passThroughAudio() {
    // Without arguments both objects handle channels 1 and 2 ("plugin~ 2" would be channel 2 only).
    const input = this.object("plugin~", 2, 2);
    const output = this.object("plugout~", 2, 0);
    this.connect(input, output, 0, 0);
    this.connect(input, output, 1, 1);
  }

  toJSON(deviceWidth) {
    return {
      patcher: Object.assign(
        {
          fileversion: 1,
          appversion: { major: 9, minor: 0, revision: 0, architecture: "x64", modernui: 1 },
          classnamespace: "box",
          rect: [100, 100, 900, 600],
          openinpresentation: 1,
        },
        deviceWidth ? { devicewidth: deviceWidth } : {},
        { boxes: this.boxes, lines: this.lines }
      ),
    };
  }
}

function presented(rect) {
  return rect ? { presentation: 1, presentation_rect: rect } : {};
}

function parameter(longname, valueof) {
  return { valueof: Object.assign({ parameter_longname: longname, parameter_shortname: longname }, valueof) };
}

function labelsFor(values, labels) {
  return values.map((value) => {
    if (!labels[value]) throw new Error(`Missing label for ${value}`);
    return labels[value];
  });
}

// ---------------------------------------------------------------------------
// Devices
// ---------------------------------------------------------------------------

function buildMaster() {
  const p = new PatchBuilder();
  p.passThroughAudio();

  const script = p.object("v8 ol_master.js", 1, 2);
  const fromTracks = p.object(`receive ${TO_MASTER}`, 0, 1);
  const toTracks = p.object(`send ${TO_TRACKS}`, 1, 0);
  p.connect(fromTracks, script);
  p.connect(script, toTracks, 0);

  // Init the script, then start the clock.
  const device = p.object("live.thisdevice", 1, 3);
  const order = p.object("t b b", 1, 2);
  const init = p.message("init");
  const start = p.message("1");
  const metro = p.object(`metro ${TICK_MS}`, 2, 1);
  const tick = p.message("tick");
  p.connect(device, order);
  p.connect(order, init, 1);
  p.connect(init, script);
  p.connect(order, start, 0);
  p.connect(start, metro);
  p.connect(metro, tick);
  p.connect(tick, script);

  // Left: status, global buttons and settings.
  const status = p.message("Loading...", [8, 8, 224, 22]);
  p.connect(script, status, 1);

  p.comment("PLAY ALL", [8, 36, 60, 18]);
  p.trigger(p.iconButton("playall", "Play All", "play", [8, 54, 40, 40]), "playall", script);
  p.comment("STOP ALL", [68, 36, 60, 18]);
  p.trigger(p.iconButton("stopall", "Stop All", "stop", [68, 54, 40, 40]), "stopall", script);

  p.forward(p.toggle("disarmafterrecord", "Disarm After Rec", 1, [8, 104, 18, 18]), "disarmafterrecord", script);
  p.comment("Disarm after rec", [28, 103, 120, 18]);
  p.comment("MIDI rec quantize", [8, 128, 100, 18]);
  p.forward(p.menu("midiquant", "MIDI Rec Quantize", MIDI_RECORD_QUANTIZATION_LABELS, 0, [110, 128, 110, 18]), "midiquant", script);

  // Right: the track overview, a header and core.OVERVIEW_ROWS rows of cells the script fills.
  const left = 244;
  let x = left;
  core.OVERVIEW_COLUMNS.forEach(({ title, width }, column) => {
    p.cell(title, [x, 8, width, OVERVIEW_ROW_HEIGHT], { bold: true });
    for (let row = 0; row < core.OVERVIEW_ROWS; row++) {
      const y = 8 + (row + 1) * OVERVIEW_ROW_HEIGHT;
      p.cell("", [x, y, width, OVERVIEW_ROW_HEIGHT], { varname: core.overviewCellName(row, column) });
    }
    x += width;
  });
  if (8 + (core.OVERVIEW_ROWS + 1) * OVERVIEW_ROW_HEIGHT > DEVICE_HEIGHT) throw new Error("The overview does not fit the device");

  return p.toJSON(x + 8);
}

function buildTrack() {
  const p = new PatchBuilder();
  p.passThroughAudio();

  const script = p.object("v8 ol_track.js", 1, 2);
  const fromMaster = p.object(`receive ${TO_TRACKS}`, 0, 1);
  const toMaster = p.object(`send ${TO_MASTER}`, 1, 0);
  p.connect(fromMaster, script);
  p.connect(script, toMaster, 0);

  const device = p.object("live.thisdevice", 1, 3);
  const init = p.message("init");
  p.connect(device, init);
  p.connect(init, script);

  const display = p.message("Waiting for master...", [8, 8, 220, 22]);
  p.connect(script, display, 1);

  p.comment("REC", [8, 38, 50, 18]);
  const { TRACK_BUTTONS } = core;
  p.trigger(p.iconButton("rec", TRACK_BUTTONS.rec, "record", [8, 56, 40, 40]), "rec", script);
  p.comment("PLAY/STOP", [64, 38, 60, 18]);
  p.trigger(p.iconButton("playstop", TRACK_BUTTONS.playstop, "playStop", [64, 56, 56, 40]), "playstop", script);

  const d = core.DEFAULT_TRACK_SETTINGS;
  const setting = (control, key) => p.forward(control, `setting ${key}`, script);

  // The toggle's 0/1 is an index into core.RECORD_MODES ("planned", "free").
  setting(p.toggle("recordMode", "Free Record", core.RECORD_MODES.indexOf(d.recordMode), [8, 104, 18, 18]), "recordMode");
  p.comment("Rec until REC again", [28, 103, 150, 18]);

  // core.CONDITIONAL_SETTINGS: the track script shows these controls and their
  // "<key>Label" comments only while they apply. Controls that never apply at
  // the same time share a position (Bars / Until bar).
  p.comment("Start", [8, 126, 60, 18], "startModeLabel");
  setting(p.menu("startMode", "Start Mode", labelsFor(core.START_MODES, START_MODE_LABELS), 0, [8, 144, 60, 18]), "startMode");
  p.comment("Bar", [72, 126, 40, 18], "startBarLabel");
  setting(p.integer("startBar", "Start Bar", 1, 999, d.startBar, [72, 144, 40, 18]), "startBar");
  p.comment("Length", [116, 126, 50, 18], "lengthBarsLabel");
  setting(p.integer("lengthBars", "Length Bars", 1, 64, d.lengthBars, [116, 144, 40, 18]), "lengthBars");

  // core.PLAYBACK_SETTINGS: while a take plays the script hides them and shows this summary instead.
  p.comment("Playback", [236, 38, 70, 18]);
  p.label("playbackSummary", [236, 56, 76, 18]);
  setting(p.menu("playbackMode", "Playback Mode", labelsFor(core.PLAYBACK_MODES, PLAYBACK_MODE_LABELS), 0, [236, 56, 70, 18]), "playbackMode");
  p.comment("Bars", [236, 78, 40, 18], "playbackBarsLabel");
  setting(p.integer("playbackBars", "Playback Bars", 1, 999, d.playbackBars, [236, 96, 40, 18]), "playbackBars");
  p.comment("Until bar", [236, 78, 60, 18], "playbackUntilBarLabel");
  setting(p.integer("playbackUntilBar", "Until Bar", 1, 999, d.playbackUntilBar, [236, 96, 40, 18]), "playbackUntilBar");

  return p.toJSON(316);
}

/** Same formatting as Max: tab indented JSON. */
function serialize(patch) {
  return `${JSON.stringify(patch, null, "\t")}\n`;
}

function write(fileName, patch) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const target = path.join(OUTPUT_DIR, fileName);
  fs.writeFileSync(target, serialize(patch));
  console.log(`Wrote ${path.relative(process.cwd(), target)}`);
}

const DEVICES = {
  "OpenLooperMaster.maxpat": buildMaster,
  "OpenLooperTrack.maxpat": buildTrack,
};

if (require.main === module) {
  for (const [fileName, build] of Object.entries(DEVICES)) write(fileName, build());
}

module.exports = { DEVICES, OUTPUT_DIR, serialize };
