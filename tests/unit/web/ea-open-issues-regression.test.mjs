import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as SIM from '../../../src/simulation/ea-opening-sim.mjs';
import { renderSRPanel } from '../../../apps/web/ea-sr-ui.mjs';

const read = rel => readFileSync(new URL(`../../../${rel}`, import.meta.url), 'utf8');

test('Issue #1: mobile panel expansion hides #scene-nav under max-width 760px', () => {
  const css = read('apps/web/ea-courtyard.css');
  assert.match(css, /@media\(max-width:760px\)\{[\s\S]*?body:has\(\.bottom-panel:not\(\.folded\)\)\s*#scene-nav\s*\{\s*display:\s*none\s*\}/);
});

test('Issue #2: final mobile .nav-tabs flex override resets flex-direction to row', () => {
  const css = read('apps/web/ea-courtyard.css');
  const matches = [...css.matchAll(/\.nav-tabs\{[^}]*display:flex[^}]*\}/g)];
  assert.ok(matches.length >= 1, 'expected mobile .nav-tabs flex rule');
  const last = matches.at(-1)[0];
  assert.match(last, /flex-direction:\s*row/);
  assert.match(last, /flex-wrap:\s*nowrap/);
});

test('Issue #3: SR UI formats understanding/mastery to 1 decimal and wetness/drainage to 2 decimals', () => {
  const s = SIM.initial('林岫');
  SIM.initSR(s);
  const fakeSim = {
    ...SIM,
    viewCultivation: () => ({
      breakthrough: { fromRealm: 1, toRealm: 2, cost: {}, energyCost: 10, rule: '', locks: [] },
      reliableSources: [],
      arts: [{ id: 'qingyuan', name: '青元诀', access: true, understanding: 37.24999999999902, mastery: 85.20000000000014, main: true, cost: {} }],
      orders: [],
      highPaths: [],
    }),
    viewWeather: () => ({ phase: 'rain', label: '细雨', wetness: 0.09480000000000026, drainage: 0.5499999999999663 }),
  };
  const manualsHtml = renderSRPanel(s, fakeSim, 'manuals');
  assert.match(manualsHtml, /理解37\.2 · 熟练85\.2/);
  assert.doesNotMatch(manualsHtml, /37\.2499999|85\.2000000/);

  const sectHtml = renderSRPanel(s, fakeSim, 'sect');
  assert.match(sectHtml, /积水0\.09 · 排水0\.55/);
  assert.doesNotMatch(sectHtml, /0\.0948000|0\.5499999/);
});

test('Issue #3: ea-ui progress bar, tiny meter, and facility coords round percentages', () => {
  const src = read('apps/web/ea-ui.mjs');
  const barLine = src.split('\n').find(line => line.includes('const bar ='));
  assert.ok(barLine, 'expected bar helper');
  assert.match(barLine, /toFixed\(1\)/);
  assert.match(barLine, /aria-valuemax="\$\{Number\(n\(max\)\.toFixed\(1\)\)\}"/);
  assert.match(src, /tiny-meter"><i style="width:\$\{Number\(Math\.max\(0,Math\.min\(100,n\(m\.energy\)\)\)\.toFixed\(1\)\)\}%"><\/i>/);
  assert.match(src, /style="left:\$\{Number\(\(r\.position\.x\/1672\*100\)\.toFixed\(2\)\)\}%;top:\$\{Number\(\(r\.position\.y\/941\*100\)\.toFixed\(2\)\)\}%"/);
});

test('Issue #4: manual-top avoids negative right overflow and disciple heading omits spaces around slash', () => {
  const css = read('apps/web/ea.css');
  assert.match(css, /\.manual-top\{[^}]*box-sizing:border-box[^}]*min-width:0/);
  assert.match(css, /\.status-mark\{[^}]*right:0;/);
  assert.doesNotMatch(css, /\.status-mark\{[^}]*right:-3px/);

  const ui = read('apps/web/ea-ui.mjs');
  assert.match(ui, /山中门人 · \$\{v\.disciples\.length\}\/\$\{cap\}/);
  assert.doesNotMatch(ui, /山中门人 · \$\{v\.disciples\.length\} \/ \$\{cap\}/);
});

test('Issue #7: off-courtyard world NPCs drop stale courtyard scenic coordinates', () => {
  const s = SIM.initial('林岫');
  SIM.initSR(s);
  for (const id of ['person:wei-qingshu', 'person:luo-ming', 'person:wholesale-buyer']) {
    const p = s.personsById[id];
    assert.ok(p, `expected ${id}`);
    assert.equal(p.mind?.scenic, undefined, `${id} should not retain stale courtyard mind.scenic`);
  }
  assert.notEqual(
    `${s.personsById['person:wei-qingshu'].location.x},${s.personsById['person:wei-qingshu'].location.y}`,
    `${s.personsById['person:luo-ming'].location.x},${s.personsById['person:luo-ming'].location.y}`,
  );
  const offSiteWithStaleScenic = Object.values(s.personsById).filter(
    p => p.personId !== 'person:master'
      && p.personId !== 'person:merchant-qingxi'
      && !s.homeMemberIds.includes(p.personId)
      && p.position?.kind === 'scene'
      && p.position.sceneId !== 'scene:yunxiu-courtyard'
      && p.mind?.scenic
      && (p.mind.scenic.x !== p.position.x || p.mind.scenic.y !== p.position.y),
  );
  assert.deepEqual(offSiteWithStaleScenic.map(p => p.personId), []);
});

test('Issue #7: world, descent, crisis, and story commands reject null/non-object payloads cleanly', () => {
  const s = SIM.initial('林岫');
  SIM.initSR(s);
  const before = JSON.stringify(s);
  const checks = [
    ['srWorldCommand', /世界行动参数无效/],
    ['descentCommand', /仙界接引参数无效/],
    ['srCrisisCommand', /危机行动参数无效/],
    ['srStoryCommand', /篇章行动参数无效/],
  ];
  for (const [name, pattern] of checks) {
    for (const bad of [null, 'bad', 123, []]) {
      assert.throws(() => SIM[name](s, bad), err => {
        assert.notEqual(err.name, 'TypeError', `${name} threw TypeError for ${JSON.stringify(bad)}`);
        assert.match(err.message, pattern);
        return true;
      });
    }
  }
  assert.equal(JSON.stringify(s), before);
});
