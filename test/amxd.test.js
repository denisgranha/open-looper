"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { DEVICES } = require("../tools/build-patches.js");
const { amxdName, buildAmxd, coreModuleExpression, embedScripts, readAmxd } = require("../tools/build-amxd.js");

for (const [maxpatName, build] of Object.entries(DEVICES)) {
  const patch = embedScripts(build());
  const v8Boxes = patch.patcher.boxes.map(({ box }) => box).filter((box) => box.text === "v8");

  test(`${maxpatName}: every [v8] box carries its script`, () => {
    assert.ok(v8Boxes.length > 0, "no [v8] box found");
    for (const box of v8Boxes) {
      assert.equal(box.textfile.embed, 1);
      assert.ok(!box.textfile.text.includes('require("ol_core")'), "ol_core must be inlined");
      assert.doesNotThrow(() => new vm.Script(box.textfile.text), "embedded script must parse");
    }
    const external = patch.patcher.boxes.filter(({ box }) => /^v8 \S+\.js$/.test(box.text || ""));
    assert.equal(external.length, 0, "no [v8] box may reference an external file");
  });

  test(`${maxpatName}: .amxd round-trips`, () => {
    const fileName = amxdName(maxpatName);
    const bytes = buildAmxd(patch, fileName);
    assert.equal(bytes.toString("ascii", 0, 4), "ampf");
    const device = readAmxd(bytes);
    assert.equal(device.deviceType, "aaaa");
    assert.deepEqual(device.patch, patch);
    assert.equal(device.footer.toString("ascii", 0, 4), "dlst");
    assert.equal(device.footer.readUInt32BE(4), device.footer.length, "footer size must match");
    assert.ok(device.footer.includes(Buffer.from(fileName, "ascii")), "footer must name the device file");
    assert.equal(device.patch.patcher.openinpresentation, 1, "Live must open the device in presentation");
  });
}

test("inlined core exposes the same API as src/ol_core.js", () => {
  const bundled = vm.runInNewContext(coreModuleExpression());
  assert.deepEqual(Object.keys(bundled).sort(), Object.keys(require("../src/ol_core.js")).sort());
});

test("the inlined core carries the build label", () => {
  const bundled = vm.runInNewContext(coreModuleExpression("9.9.9 (abc1234)"));
  assert.equal(bundled.BUILD, "9.9.9 (abc1234)");
});
