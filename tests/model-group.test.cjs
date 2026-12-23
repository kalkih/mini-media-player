const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const ts = require('typescript');

// Compile the real model and its local TypeScript imports without a browser.
require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  module._compile(ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText, filename);
};
const Model = require('../src/model.ts').default;
const own = 'media_player.lab_own';
const left = 'media_player.lab_left';
const right = 'media_player.lab_right';
function setup(attributes = {}) {
  const calls = [];
  const config = { entity: own, speaker_group: { platform: 'squeezebox', supports_master: true } };
  const hass = { callService: (domain, service, data) => calls.push({ domain, service, data }) };
  const model = new Model(hass, config, { entity_id: own, state: 'playing', attributes });
  return { model, calls, event: { stopPropagation() {} } };
}
for (const [name, entity, checked, service, data] of [
  ['checking one speaker joins it', left, true, 'join', { entity_id: own, group_members: [left] }],
  ['group all joins every other speaker at once', [own, left, right], true, 'join', { entity_id: own, group_members: [left, right] }],
  ['unchecking one speaker unjoins it', left, false, 'unjoin', { entity_id: left }],
  ['leaving unjoins the current player', own, false, 'unjoin', { entity_id: own }],
  ['ungrouping unjoins every member', [own, left, right], false, 'unjoin', { entity_id: [own, left, right] }],
]) {
  test(`squeezebox: ${name}`, () => {
    const { model, calls, event } = setup({ group_members: [own, left] });
    model.handleGroupChange(event, entity, checked);
    assert.deepEqual(calls, [{ domain: 'media_player', service, data }]);
  });
}
for (const [name, attributes, group] of [
  ['group_members', { group_members: [left, own] }, [left, own]],
  ['sync_group on older versions', { sync_group: [left, own] }, [left, own]],
  ['an empty group_members', { group_members: [] }, []],
  ['no group attribute', {}, []],
]) {
  test(`squeezebox: reads the group from ${name}`, () => {
    const { model } = setup(attributes);
    assert.deepEqual(model.group, group);
    assert.equal(model.isGrouped, group.length > 1);
    assert.equal(model.master, own);
  });
}
