// The house rules that need only text to decide. tools/guard.mjs runs them on the repository, test/guard.test.mjs on bad examples.

// Branch names of docs/WORKFLOW.md
export function badBranch(name) {
  if (/^main$|^beta(-[a-z0-9-]+)?$|^(feature|fix)\/\d+-[a-z0-9-]+$|^claude\/[a-z0-9-]+$|^feat\/[a-z0-9-]+\/[a-z0-9-]+$/.test(name)) return null;
  return `the branch "${name}" is not named beta, beta-<username>, feature/<issue>-<name>, fix/<issue>-<name> or claude/<name> or feat/<epic>/<name>`;
}

// Every registration call lives in the folder of its kind
const HOMES = [['RowdyModules.add(', 'src/modules/'], ['RowdyCast.add(', 'src/characters/'], ['RowdyScenes.add(', 'src/themes/'], ['RowdyScenes.addTune(', 'src/themes/'],
  ['RowdySkills.add(', 'src/skills/'], ['RowdyMechanics.add(', 'src/mechanics/'], ['RowdyModes.add(', 'src/modes/'],
  ["Looks.add('skill'", 'src/skills/'], ["Looks.add('mode'", 'src/modes/'], ["Looks.add('mechanic'", 'src/mechanics/']];
export function misplaced(file, code) {
  const wrong = HOMES.filter(([call, home]) => code.includes(call) && !file.startsWith(home)).map(([call, home]) => `calls ${call}…): move it to ${home}`);
  if (file.startsWith('src/characters/') && !/^src\/characters\/(_kit\.js|(\d{2,3}-[a-z]+|_template)\/(character\.js|move\.css))$/.test(file)) wrong.push('only <nn>-<id>/character.js and move.css belong in src/characters/');
  return wrong;
}

// A skill, a mode and a mechanic with a screen part are folders: these three files, and nothing else
export const ELEMENT_FILES = ['look.js', 'rules.js', 'words.json'];
export function badFolder(kind, path, files) {
  if (path.endsWith('.js') && !files) return kind === 'mechanics' ? null : `${kind} are folders with ${ELEMENT_FILES.join(', ')}`;
  return files && files.join() !== ELEMENT_FILES.join() ? `holds ${ELEMENT_FILES.join(', ')} and nothing else` : null;
}

// A theme and a character are folders named <number>-<id>, each with its own files and nothing else
export const CONTENT_FILES = { themes: ['music.js', 'theme.js', 'words.json'], characters: ['character.js', 'move.css'] };
export function badContent(kind, folder, files) {
  if (!/^\d{2,3}-[a-z]+$/.test(folder)) return `${kind} folders are named <number>-<id>, two or three digits`;
  return files.join() !== CONTENT_FILES[kind].join() ? `holds ${CONTENT_FILES[kind].join(', ')} and nothing else` : null;
}
// a theme says its own name, and only that; badWords then checks every language
export function badThemeWords(name, byCode) {
  return Object.values(byCode).every(w => Object.keys(w).join() === name) ? null : `says the name "${name}" in every language, and nothing else`;
}
// move.css of a character moves that character only; its keyframes are not defined anywhere else
export function badMoves(id, css, others) {
  const wrong = [...css.matchAll(/\[data-move\^?=["']?([\w-]+)/g)].filter(m => m[1] !== id).map(m => `moves "${m[1]}", not only "${id}"`);
  for (const line of css.replace(/\/\*[\s\S]*?\*\//g, '').split('\n')) if (line.trim() && !line.startsWith(`.perform[data-move=${id}]`) && !line.startsWith('@keyframes ')) wrong.push(`only .perform[data-move=${id}] rules and keyframes belong here: ${line.slice(0, 40)}`);
  for (const [, name] of css.matchAll(/@keyframes ([\w-]+)/g)) if (others.includes(name)) wrong.push(`the keyframes "${name}" are defined somewhere else too`);
  return wrong;
}

// The one fixed interface of each kind: the keys that must be there, and the ones that may be. No other.
export const INTERFACES = {
  'skill rules': ['id name needs target games use start tick end', 'lasting gravity spawnY wobble bot'],
  'skill look': ['line icon picture', 'flat useSound sounds event lesson spin board'],
  'skill board': ['step', 'event pile piece over top'],
  'skill lesson': ['words key heard pile', ''],
  'mode rules': ['name', ''],
  'mode look': ['rule shortRule picture', 'more oldScores sign'],
  'mechanic rules': ['', 'board start lock clear tick rise out end dropAtOnce'],
  'mechanic look': ['', 'events sounds flights coming awning inWindow over tick label choices signs units track']
};
export function badShape(what, thing) {
  if (!thing || typeof thing !== 'object') return [`has no ${what}`];
  const [must, may] = INTERFACES[what].map(s => s.split(' ').filter(Boolean)), has = Object.keys(thing);
  const wrong = [...must.filter(k => thing[k] === undefined).map(k => `${what} has no "${k}"`),
    ...has.filter(k => !must.includes(k) && !may.includes(k)).map(k => `${what} has the unknown key "${k}"`)];
  return wrong.length || has.length ? wrong : [`${what} is empty`];
}

// The words.json of each folder, on top of the language packs: every language, the same lines and gaps, no line twice.
export function badWords(codes, shared, files) {
  const wrong = [], seen = new Map(), gaps = s => (String(s).match(/\{\d\}/g) || []).sort().join('');
  for (const [file, byCode] of Object.entries(files)) {
    const lines = [...new Set(Object.values(byCode).flatMap(Object.keys))];
    for (const code of Object.keys(byCode)) if (!codes.includes(code)) wrong.push(`${file}: there is no language "${code}"`);
    for (const line of lines) {
      for (const code of codes) {
        const said = byCode[code]?.[line];
        if (typeof said !== 'string' || !said.trim()) wrong.push(`${file}: ${code} does not say "${line}"`);
        else if (gaps(said) !== gaps(line)) wrong.push(`${file}: ${code} "${line}" has other gaps`);
        else if (/[<>]/.test(said)) wrong.push(`${file}: ${code} "${line}" holds markup`);
      }
      if (shared.includes(line)) wrong.push(`${file}: "${line}" is in src/lang/ too`);
      const other = seen.get(line);
      if (other && JSON.stringify(codes.map(c => files[other][c]?.[line])) !== JSON.stringify(codes.map(c => byCode[c]?.[line]))) wrong.push(`${file}: "${line}" says something else in ${other}`);
      seen.set(line, file);
    }
  }
  return wrong;
}

// src/blocks/blocks.json: codes are the positions of the keys, and 20 and up are solid rows and junk
const BLOCK_KEYS = 'color,eyes,mouth,shape,sleep';
export function badBlocks(blocks) {
  const wrong = [], names = Object.keys(blocks);
  if (names.length >= 20) wrong.push('at most 19 blocks: codes 20 and up are solid rows and junk');
  for (const name of names) {
    const b = blocks[name], no = what => wrong.push(`${name}: ${what}`);
    if (Object.keys(b).sort().join() !== BLOCK_KEYS) { no('has exactly the keys ' + BLOCK_KEYS); continue; }
    const rows = b.shape;
    if (!Array.isArray(rows) || rows.some(r => !/^[.XE]+$/.test(r) || r.length !== rows.length)) no('shape is a square grid of . X E');
    else if (rows.join('').split('E').length !== 2) no('shape has exactly one E, the cell of the face');
    if (!/^#[0-9A-F]{6}$/i.test(b.color)) no('color is #RRGGBB');
    for (const [key, allowed] of [['eyes', ['white', 'ink']], ['mouth', ['smile', 'frown']], ['sleep', ['o', 'flat', 'wave', 'frown', 'smile']]]) {
      if (!allowed.includes(b[key])) no(`${key} is one of ${allowed.join(', ')}`);
    }
  }
  return wrong;
}

// Core and screens never write the id of a block, mechanic, mode or skill: they ask what exists and what it needs.
// A quoted id, a class name made with one, or a key or property named like one counts.
// These ids are everyday words too, so as a plain key or property they mean the everyday thing:
export const ORDINARY = {
  bar: 'the button bar of the page', step: 'a step of the engine, a menu or a tune', square: 'the shape',
  mat: 'a variable name', clock: 'the time counter of the screen and of a player', press: 'a key press',
  solo: 'the stored setting "one player"'
};
const WAVE_FILES = /^src\/core\/(sound|music)\.js$/; // Web Audio calls one of its waves "square"
export function ownIds(file, code, ids) {
  const found = new Set();
  const text = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[\s;{}(),])\/\/[^\n]*/g, '$1');
  for (const m of text.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)) {
    const said = m[1] ?? m[2] ?? m[3];
    const words = /^[.#]|^[\w-]+( [.#][\w-]+)+$/.test(said) ? said.split(/[ .#>]+/) : [said];
    for (const id of ids) {
      if (!words.some(w => w === id || w.startsWith(id + '-') || w.endsWith('-' + id))) continue;
      // $('bar') is an element of shell.html; 'step' + n is the start of a longer name
      if (said === id && (/\$\($/.test(text.slice(0, m.index)) || /^\s*\+/.test(text.slice(m.index + m[0].length)))) continue;
      if (id === 'square' && said === id && WAVE_FILES.test(file)) continue;
      found.add(id);
    }
  }
  const bare = text.replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g, "''");
  for (const id of ids) {
    if (new RegExp(`\\b(effects|skills|mechanics|modes|blocks|gameTypes)\\.${id}\\b`).test(bare)) found.add(id);
    else if (!ORDINARY[id] && new RegExp(`\\.${id}\\b|[{,]\\s*${id}\\s*:`).test(bare)) found.add(id);
  }
  return [...found];
}

// The root README.md shows the tree of src/: every folder there is named in it
export function unnamedFolders(readme, folders) {
  return folders.filter(f => !new RegExp(`(^|[^\\w-])${f}/`, 'm').test(readme));
}

export const CHARACTER_GROUPS = ['brick', 'other'];
export function badGroup(group, allowed) {
  return allowed.includes(group) ? null : `has group "${group}": use one of ${allowed.join(', ')}`;
}

// English everywhere but the translations: the line numbers that hold Greek letters
export function greekLines(file, text) {
  if (file.startsWith('src/lang/') || !/\.(js|mjs|css|html|md)$/.test(file)) return [];
  return text.split('\n').flatMap((line, i) => /[\u0370-\u03FF]/.test(line) ? [i + 1] : []);
}

// A structural change (AGENTS.md) comes with its documents. `changes` are lines of `git diff --name-status`.
const CONTRACTS = /^(src\/files\.mjs|build\.mjs)$/;
const CONTENT = /^src\/(themes|characters|lang)\/|\.md$/;
export function undocumented(changes) {
  const rows = changes.map(line => line.split('\t'));
  if (rows.some(([, ...paths]) => paths.some(p => p.endsWith('.md')))) return null;
  const structural = rows.flatMap(([how, ...paths]) => paths.filter(p =>
    CONTRACTS.test(p) || (how[0] !== 'M' && p.startsWith('src/') && !CONTENT.test(p))));
  return structural.length ? `a structural change without any document: ${structural.join(', ')}` : null;
}

// Links of a Markdown file that point to nothing. `exists` takes a path from the root of the repository.
export function brokenLinks(file, text, exists) {
  const prose = text.replace(/```[\s\S]*?```|`[^`\n]*`/g, '');
  const links = [...prose.matchAll(/\]\(\s*<?([^)\s>]+)|\b(?:src|href)="([^"]+)"/g)].map(m => m[1] || m[2]);
  return links.filter(link => {
    if (/^([a-z][a-z0-9+.-]*:|#|\/\/)/i.test(link)) return false;
    const path = decodeURIComponent(link.split(/[#?]/)[0]);
    const at = new URL(path.startsWith('/') ? '.' + path : path, 'file:///' + file).pathname.slice(1);
    return !exists(at);
  });
}

// A drawing has to be well-formed SVG: shown as an image (on the canvas, or a saved file) one mistake hides all of it.
export function badSvg(markup) {
  const open = [], text = s => /<|&(?!(amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);)/i.test(s);
  const parts = markup.replace(/<!--[\s\S]*?-->/g, '').split(/(<\/?[A-Za-z][\w:-]*(?:\s+[\w:.-]+="[^"<]*"|\s+[\w:.-]+='[^'<]*')*\s*\/?>)/);
  for (let i = 0; i < parts.length; i++) {
    if (text(parts[i].replace(i % 2 ? /^</ : '', ''))) return 'broken markup near "' + parts[i].slice(0, 60) + '"';
    if (!(i % 2)) continue;
    const [, end, name] = parts[i].match(/^<(\/?)([\w:-]+)/), seen = new Set();
    for (const [, key] of parts[i].matchAll(/\s([\w:.-]+)=(?:"[^"]*"|'[^']*')/g)) {
      if (seen.has(key)) return `<${name}> has "${key}" twice`;
      seen.add(key);
    }
    if (end) { if (open.pop() !== name) return `</${name}> closes nothing`; }
    else if (!parts[i].endsWith('/>')) open.push(name);
  }
  return open.length ? `<${open.pop()}> is never closed` : null;
}

// The screen files that use a name of a file loaded later (tools/backward.json). The list only gets shorter.
export function badOrder(found, listed) {
  return [...found.filter(edge => !listed.includes(edge)).map(edge => `${edge.replace(' > ', ' uses a name of ')}, which loads after it: move the name earlier, or turn the call around`),
    ...listed.filter(edge => !found.includes(edge)).map(edge => `"${edge}" is fixed: take it out of the list`)];
}

// The screens' state has one owner: these fields are written in ui/base/state.js only
export function writesState(file, code) {
  if (file === 'src/ui/base/state.js') return [];
  return [...new Set([...code.matchAll(/\bui\.(screen|paused|pauseReason|confirm|backToPlay)\s*=(?!=)/g)].map(m => m[1]))];
}
