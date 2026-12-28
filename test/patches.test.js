"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { DEVICES, OUTPUT_DIR, serialize } = require("../tools/build-patches.js");
const {
  CONDITIONAL_SETTINGS,
  TRACK_BUTTONS,
  OVERVIEW_COLUMNS,
  OVERVIEW_ROWS,
  overviewCellName,
  iconVarname,
  iconColor,
} = require("../src/ol_core.js");

/** The device's patcher and every subpatcher in it. */
function patchers(patcher) {
  return [patcher].concat(...patcher.boxes.filter(({ box }) => box.patcher).map(({ box }) => patchers(box.patcher)));
}

for (const [fileName, build] of Object.entries(DEVICES)) {
  test(`${fileName} wiring is valid`, () => {
    for (const { boxes, lines } of patchers(build().patcher)) {
      const byId = new Map(boxes.map(({ box }) => [box.id, box]));
      for (const { patchline } of lines) {
        const [sourceId, outlet] = patchline.source;
        const [destinationId, inlet] = patchline.destination;
        assert.ok(byId.has(sourceId), `unknown source ${sourceId}`);
        assert.ok(byId.has(destinationId), `unknown destination ${destinationId}`);
        assert.ok(outlet < byId.get(sourceId).numoutlets, `${sourceId} has no outlet ${outlet}`);
        assert.ok(inlet < byId.get(destinationId).numinlets, `${destinationId} has no inlet ${inlet}`);
      }
    }
  });

  test(`${fileName} only uses UI classes for UI objects`, () => {
    // Anything else (e.g. live.thisdevice) must be a "newobj" box, or Max drops it on load.
    const uiClasses = new Set([
      "newobj",
      "message",
      "comment",
      "live.comment",
      "live.text",
      "panel",
      "live.toggle",
      "live.menu",
      "live.numbox",
    ]);
    for (const { boxes } of patchers(build().patcher)) {
      for (const { box } of boxes) {
        assert.ok(uiClasses.has(box.maxclass), `${box.id} uses unexpected maxclass ${box.maxclass}`);
      }
    }
  });

  test(`${fileName} parameter names are unique`, () => {
    const names = build()
      .patcher.boxes.map(({ box }) => box.saved_attribute_attributes)
      .filter(Boolean)
      .map((attributes) => attributes.valueof.parameter_longname);
    assert.equal(new Set(names).size, names.length);
  });

  test(`${fileName} is up to date with the generator`, () => {
    const committed = fs.readFileSync(path.join(OUTPUT_DIR, fileName), "utf8");
    assert.equal(committed, serialize(build()), "run `npm run build:patches`");
  });
}

test("the track device has a control and a label for every conditional setting", () => {
  const varnames = new Set(DEVICES["OpenLooperTrack.maxpat"]().patcher.boxes.map(({ box }) => box.varname));
  for (const key of Object.keys(CONDITIONAL_SETTINGS)) {
    assert.ok(varnames.has(key), `missing control ${key}`);
    assert.ok(varnames.has(`${key}Label`), `missing label ${key}Label`);
  }
  assert.ok(varnames.has("recordMode"), "missing the record mode toggle");
});

test("the track buttons carry the parameter names the scripts look up", () => {
  const boxes = DEVICES["OpenLooperTrack.maxpat"]().patcher.boxes.map(({ box }) => box);
  for (const [varname, name] of Object.entries(TRACK_BUTTONS)) {
    const box = boxes.find((b) => b.varname === varname);
    assert.ok(box, `missing button ${varname}`);
    assert.equal(box.saved_attribute_attributes.valueof.parameter_shortname, name);
  }
});

test("the master shows a cell for every row and column of the track overview", () => {
  const varnames = new Set(DEVICES["OpenLooperMaster.maxpat"]().patcher.boxes.map(({ box }) => box.varname));
  for (let row = 0; row < OVERVIEW_ROWS; row++) {
    OVERVIEW_COLUMNS.forEach((_, column) => assert.ok(varnames.has(overviewCellName(row, column)), `missing cell ${row},${column}`));
  }
  assert.ok(!varnames.has("restart") && !varnames.has("next"), "RESTART and NEXT were removed");
});

test("every command button sends its command once per press", () => {
  for (const build of Object.values(DEVICES)) {
    const { boxes, lines } = build().patcher;
    const byId = new Map(boxes.map(({ box }) => [box.id, box]));
    const from = (id) => lines.filter(({ patchline }) => patchline.source[0] === id).map(({ patchline }) => byId.get(patchline.destination[0]));
    for (const button of boxes.map(({ box }) => box).filter((box) => box.maxclass === "live.text")) {
      const [filter] = from(button.id);
      assert.equal(filter.text, "route bang", `${button.varname} must drop the release`);
    }
  }
});

/** Icon buttons are transparent live.text boxes without a label (text buttons have one). */
function isIconButton(box) {
  return box.maxclass === "live.text" && !box.text;
}

test("the master has a Copy to Arrangement text button", () => {
  const boxes = DEVICES["OpenLooperMaster.maxpat"]().patcher.boxes.map(({ box }) => box);
  const button = boxes.find((box) => box.varname === "toarrangement");
  assert.equal(button.maxclass, "live.text");
  assert.ok(button.text);
});

test("every command button has its icon underneath, all icons about the same height", () => {
  for (const build of Object.values(DEVICES)) {
    const boxes = build().patcher.boxes.map(({ box }) => box);
    const heights = new Set();
    boxes.forEach((button, index) => {
      if (!isIconButton(button)) return;
      const [x, y, width, height] = button.presentation_rect;
      const shapes = boxes.slice(0, index).filter((box) => {
        if (box.maxclass !== "panel") return false;
        const [sx, sy, sw, sh] = box.presentation_rect;
        return sx >= x && sy >= y && sx + sw <= x + width && sy + sh <= y + height;
      });
      assert.ok(shapes.length > 0, `${button.varname} has no icon under it`);
      assert.ok(shapes.every((shape) => shape.ignoreclick === 1), "icons must let clicks through to the button");
      const tops = shapes.map((shape) => shape.presentation_rect[1]);
      const bottoms = shapes.map((shape) => shape.presentation_rect[1] + shape.presentation_rect[3]);
      heights.add(Math.max(...bottoms) - Math.min(...tops));
    });
    // A filled square is drawn slightly smaller on purpose, so it does not look bigger than the rest.
    assert.ok(Math.max(...heights) - Math.min(...heights) <= 2, `icon heights differ: ${[...heights].join(", ")}`);

  }
});

test("PLAY/STOP has a play and a stop icon the track script switches, play first", () => {
  const boxes = DEVICES["OpenLooperTrack.maxpat"]().patcher.boxes.map(({ box }) => box);
  const play = boxes.filter((box) => box.varname === iconVarname("playstop", "play"));
  const stop = boxes.filter((box) => box.varname === iconVarname("playstop", "stop"));
  assert.ok(play.length > 0 && stop.length > 0);
  assert.ok(play.every((box) => !box.hidden) && stop.every((box) => box.hidden === 1));
});

test("every icon shape has the varname and colour the scripts use", () => {
  for (const build of Object.values(DEVICES)) {
    const boxes = build().patcher.boxes.map(({ box }) => box);
    for (const shape of boxes.filter((box) => box.maxclass === "panel")) {
      const match = /^(\w+)_icon_(\w+)$/.exec(shape.varname || "");
      assert.ok(match, `${shape.id} has no icon varname`);
      assert.deepEqual(shape.bgfillcolor, iconColor(match[2], false));
      assert.ok(boxes.some((box) => box.maxclass === "live.text" && box.varname === match[1]), `no button ${match[1]}`);
    }
    for (const button of boxes.filter(isIconButton)) {
      assert.deepEqual(button.activebgoncolor, [0, 0, 0, 0], `${button.varname} must not draw its own highlight`);
    }
  }
});
