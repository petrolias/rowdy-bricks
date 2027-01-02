// Which files make the page, in the order they load. The build, the tests and the tools all read this list.
// A new character, theme, skill, mode, mechanic or language is picked up by itself: just add the file or folder.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
const here = new URL('./', import.meta.url);
const all = (dir, ext = '.js') => readdirSync(new URL(dir + '/', here)).filter(f => f.endsWith(ext) && !f.startsWith('_')).sort().map(f => dir + '/' + f);
const dirs = dir => readdirSync(new URL(dir + '/', here), { withFileTypes: true }).filter(d => d.isDirectory() && !d.name.startsWith('_')).map(d => dir + '/' + d.name).sort();
// a skill or mode is a folder with rules.js, look.js and words.json; so is a mechanic that shows something
const elements = ['skills', 'modes', 'mechanics'].flatMap(dirs);
// themes and characters are folders in the order of their number: 9 before 10, and 56 before 100
export const byNumber = (a, b) => parseInt(a.split('/').pop(), 10) - parseInt(b.split('/').pop(), 10) || (a < b ? -1 : 1);
const themeFolders = dirs('themes').sort(byNumber), characterFolders = dirs('characters').sort(byNumber);
const rulesOf = kind => dirs(kind).map(d => d + '/rules.js');

export const languages = ['core/lang.js', ...all('lang')];
// the words of one element or theme, all languages in one file; they go on top of the packs
// a module is a folder of modules/ with module.json (src/modules/README.md). Off or gone: nothing of it is built
export const modules = dirs('modules').map(dir => ({ dir, ...JSON.parse(readFileSync(new URL(dir + '/module.json', here), 'utf8')) })).filter(m => m.enabled !== false);
const ofModules = pick => modules.flatMap(m => [].concat(pick(m) || []).map(f => m.dir + '/' + f));
export const moduleScripts = ['modules/_bus.js', ...ofModules(m => m.config), ...ofModules(m => m.scripts)];
export const words = [...[...elements, ...themeFolders].map(d => d + '/words.json'), ...ofModules(m => m.words), 'ui/own/words.json'];
export const rules = ['blocks/blocks.json', 'balance/balance.json', 'core/own.js', ...['pieces', 'board', 'junk', 'pocket', 'falling'].map(f => `core/${f}.js`),
  'skills/_list.js', ...rulesOf('skills'), 'modes/_list.js', ...rulesOf('modes'),
  'mechanics/_list.js', ...all('mechanics'), ...rulesOf('mechanics'), 'core/mechanics.js', 'core/engine.js', 'computer/bot.js'];
// every character is a folder with its drawing and its move, every theme one with its drawing, tune and words
export const characters = ['drawing/_ink.js', 'characters/_kit.js', ...characterFolders.map(d => d + '/character.js')];
export const themes = ['themes/_kit.js', 'themes/_country.js', ...themeFolders.flatMap(d => [d + '/theme.js', d + '/music.js'])];
// the block cells on the canvas; piece.js first, the others use its kit
export const graphics = ['piece', 'face', 'junk', 'solid'].map(f => `graphics/blocks/${f}.js`);
// what the board or a window does when rows clear or a rival hits it: one file per effect, the kit first (src/effects/README.md)
export const effects = ['effects/_kit.js', ...all('effects')];
export const drawings = [...characters, ...themes, 'drawing/mascots.js', ...graphics, ...['base', 'icons', 'sprites', 'board', 'next', 'flights', 'art'].map(f => `drawing/${f}.js`)];
// what the screens show of each skill, mode and mechanic
export const looks = ['drawing/looks.js', ...elements.filter(d => existsSync(new URL(d + '/look.js', here))).map(d => d + '/look.js')];
// the copy for playing offline is a file of its own beside the page, for the targets that allow it
export const worker = 'offline/sw.js';
// the Android app's own updates: a script of its own in the page, before the game (same targets)
export const updater = 'offline/update.js';
// the target comes first; build.mjs swaps web.js for the one it is asked for
export const platforms = all('platforms');
export const scripts = ['platforms/web.js', ...languages, ...words, ...rules, ...effects, ...drawings, ...looks, 'flags.js', 'ui/cards/cards.json', 'ui/home/home.json', 'ui/cards/parts.js', 'ui/cards/carousel.js', ...moduleScripts, 'core/voices.js', 'core/sound.js', 'core/music.js', 'core/input.js', 'friends/link.js', 'ui/one-layout.js', 'ui/layout.js', 'ui/together-layout.js'];
// The screens, joined into one function. The order is written here: a new screen file gets its place in this list.
// "With friends" (docs/agents/connect.md) lives in friends/; its two files load before the start.
export const page = [
  'ui/base/start-here.js', 'ui/base/state.js', 'ui/own/sets.js', 'ui/base/settings.js',
  'ui/home/home.js', 'ui/home/arrange.js', 'ui/home/first-page.js',
  'ui/choose/choices.js', 'ui/choose/pictures.js', 'ui/choose/switches.js', 'ui/choose/cards.js',
  'ui/base/qr.js', 'ui/base/face-code.js',
  'ui/sheets/settings-sheet.js', 'ui/sheets/info-sheet.js', 'ui/sheets/how-to.js', 'ui/sheets/tutorial.js', 'ui/sheets/scores.js',
  'ui/app/modules.js',
  'ui/base/sheet.js', 'ui/own/editor.js', 'ui/own/cards.js',
  'ui/choose/pick-neighbour.js',
  'ui/controls/keys.js', 'ui/controls/controllers.js',
  'ui/base/languages.js',
  'ui/controls/touch-buttons.js',
  'ui/stage/funny-scenes.js',
  'ui/stage/versus.js',
  'ui/home/welcome.js',
  'ui/app/music.js',
  'ui/controls/buttons.js',
  'ui/stage/stage.js', 'ui/stage/screens.js', 'ui/stage/fit.js', 'ui/stage/level-bar.js', 'ui/stage/hud.js', 'ui/stage/events.js', 'ui/stage/pocket.js', 'ui/stage/load-match.js',
  'ui/controls/controls.js',
  'ui/stage/together.js', 'ui/stage/loop.js', 'ui/stage/window.js',
  'friends/sheet.js', 'friends/play.js',
  'ui/app/restore.js', 'ui/app/go.js',
];
// the moves of the characters load right after the shared motion, before anything that may override them
const sheets = all('styles', '.css'), after = sheets.indexOf('styles/08-motion.css') + 1;
export const styles = [...sheets.slice(0, after), ...characterFolders.map(d => d + '/move.css'), ...sheets.slice(after), ...all('effects', '.css'), ...ofModules(m => m.styles), 'friends/friends.css'];
