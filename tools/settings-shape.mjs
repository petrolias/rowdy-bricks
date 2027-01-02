// The keys src/balance/balance.json must have. tools/guard.mjs reports what is missing, unknown or unexplained.
// What a skill or a mechanic needs is what its own file says (keys, needs, gives).
import { createRequire } from 'node:module';
const need = createRequire(import.meta.url);
const SKILLS = need('../src/skills/_list.js').list, MECHANICS = need('../src/mechanics/_list.js').list;
const MODES = need('../src/modes/_list.js').list;
const BLOCKS = Object.keys(need('../src/blocks/blocks.json'));

const keys = names => Object.fromEntries((Array.isArray(names) ? names : names.split(' ').filter(Boolean)).map(k => [k, true]));
const COMMON = {
  fall: keys('secondsPerRow levelTimeFactor secondsPerLevel fastestSecondsPerRow lockSeconds lockResetMoves'),
  easy: keys('fall lock attacks effects clock'),
  skillsPocket: keys('slots appearAfterPieces'),
  yoohoo: keys('fromRows secondsApart'),
  junkMaxWidth: true,
  skills: Object.fromEntries(SKILLS.map(s => [s.id, keys(['target', 'weight', ...s.about.keys])])),
  score: keys('rowPoints streakBonusPerClear streakBonusMax fullPocketSkillPoints rivalOutPoints winPoints')
};
const LEVEL = keys('look press check wobble slip miss slam dream notice next hold greed');

// What is wrong with the settings, one line each. `notes` is the README that explains them.
export function checkSettings(settings, notes) {
  const wrong = [], names = new Set();
  function check(value, shape, path) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) { wrong.push(path + ' is missing'); return; }
    for (const k in shape) {
      const at = path ? path + '.' + k : k;
      names.add(k);
      if (value[k] === undefined) wrong.push(at + ' is missing');
      else if (shape[k] !== true) check(value[k], shape[k], at);
    }
    for (const k in value) if (!(k in shape)) wrong.push((path ? path + '.' : '') + k + ' is not a known key');
  }
  check(settings, keys('common blockSets gameTypes computer'), '');
  check(settings.common, COMMON, 'common');
  check(settings.computer, keys('easy normal hard expert'), 'computer');
  for (const level in settings.computer) check(settings.computer[level], LEVEL, 'computer.' + level);
  const sets = Object.keys(settings.blockSets || {});
  if (!sets.length) wrong.push('blockSets is empty');
  for (const id of sets) {
    const set = settings.blockSets[id], at = 'blockSets.' + id;
    check(set, keys('name blocks potatoTo'), at);
    if (!Array.isArray(set.blocks) || !set.blocks.length) wrong.push(at + '.blocks lists no block');
    else for (const b of set.blocks) if (!BLOCKS.includes(b)) wrong.push(`${at}.blocks: there is no block "${b}"`);
    if (!['next', 'anyone'].includes(set.potatoTo)) wrong.push(at + '.potatoTo is next or anyone');
  }
  const types = Array.isArray(settings.gameTypes) ? settings.gameTypes : [];
  if (!types.length) wrong.push('gameTypes is empty');
  for (const type of types) {
    const at = 'gameTypes.' + type.id;
    if (!MODES[type.id]) wrong.push(at + ' has no folder in src/modes/');
    // only a game with stars has that key
    check(type, keys('id description players sameBricksForAll skills mechanics' + ('stars' in type ? ' stars' : '') + ('team' in type ? ' team' : '') + ('variantOf' in type ? ' variantOf' : '')), at);
    if (!String(type.description ?? '').trim()) wrong.push(at + '.description is empty: say in one line what the game is');
    check(type.skills, keys(sets), at + '.skills');
    const gives = [];
    for (const [id, numbers] of Object.entries(type.mechanics || {})) {
      names.add(id);
      if (!MECHANICS[id]) { wrong.push(`${at}.mechanics.${id} is not a known mechanic`); continue; }
      gives.push(...MECHANICS[id].about.gives || []);
      check(numbers, keys(MECHANICS[id].about.keys), `${at}.mechanics.${id}`);
    }
    for (const set of sets) for (const [id, v] of Object.entries(type.skills?.[set] || {})) {
      const skill = SKILLS.find(s => s.id === id), here = `${at}.skills.${set}.${id}`;
      if (!skill) { wrong.push(here + ' is not a known skill'); continue; }
      if (JSON.stringify(v) !== '{}') wrong.push(here + ' must be {}, or left out');
      for (const n of skill.about.needs || []) if (!gives.includes(n)) wrong.push(`${here} needs "${n}", which no mechanic of this game gives`);
    }
  }
  for (const k of names) if (!new RegExp('`([\\w]+\\.)?' + k + '`').test(notes)) wrong.push(`src/balance/README.md does not explain "${k}"`);
  return wrong;
}
