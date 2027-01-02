// Playing alone: one window, ends with a full window, nobody wins or is aimed at.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Engine = require('../src/core/engine.js');
const Input = require('../src/core/input.js');

test('alone: a full window ends the game and there is no winner', () => {
  const match = Engine.createMatch({ mode: 'solo', players: 1, seed: 1 });
  const idle = [{ held: 0, pressed: 0 }];
  assert.equal(match.players[0].target, null);
  assert.equal(match.over, false);
  match.players[0].motion.doomed = true;
  Engine.step(match, idle);
  assert.equal(match.over, true);
  assert.equal(match.winner, null);
  assert.equal(match.players[0].alive, false);
});

const still = { held: 0, pressed: 0 }, both = [still, still];

test('Speedy and Step Up take one to four players', () => {
  for (const mode of ['solo', 'climb']) {
    assert.equal(Engine.createMatch({ mode, players: 4, seed: 1 }).players.length, 4);
    assert.throws(() => Engine.createMatch({ mode, players: 5, seed: 1 }));
  }
});

test('Speedy rivals: the level comes with time alone, and the last one in the window wins', () => {
  const match = Engine.createMatch({ mode: 'solo', players: 2, seed: 1 });
  match.players[0].stats.lines = 20; // rows raise no level for rivals
  Engine.step(match, both);
  assert.equal(match.level, 0);
  match.players[0].motion.doomed = true;
  Engine.step(match, both);
  assert.equal(match.over, true);
  assert.equal(match.winner, 1);
});

test('Step Up rivals: each climbs with their own rows', () => {
  const match = Engine.createMatch({ mode: 'climb', players: 2, seed: 1 });
  match.players[1].stats.lines = 10;
  Engine.step(match, both);
  assert.deepEqual(match.players.map(p => [p.level, p.speed, p.times]), [[1, 0, 1], [3, 2, 3]]);
  assert.equal(match.level, 0);
});

test('alone: both key sets move the one player', () => {
  const map = Input.keyMap(1);
  assert.equal(map.ArrowLeft.p, 0);
  assert.equal(map.KeyA.p, 0);
});

test('climb: rows raise the level, not time, and multiply the points', () => {
  const match = Engine.createMatch({ mode: 'climb', players: 1, seed: 1 });
  const idle = [{ held: 0, pressed: 0 }];
  for (let i = 0; i < 25 * 60; i++) { Engine.step(match, idle); if (match.tick === 60) match.players[0].board.fill(0); }
  assert.equal(match.level, 0);
  match.players[0].stats.lines = 10;
  const events = Engine.step(match, idle);
  assert.equal(match.level, 2);
  assert.equal(match.players[0].times, 3);
  assert.ok(events.some(e => e.type === 'levelUp' && e.level === 2));
});

test('speedy: a level after its seconds, or at once after its rows, and both start again', () => {
  const types = require('../src/balance/read.js').load().gameTypes;
  for (const [mode, players] of [['solo', 1], ['teamspeedy', 2]]) {
    const { secondsPerLevel, rowsPerLevel } = types.find(t => t.id === mode).mechanics.timedLevels;
    const match = Engine.createMatch({ mode, players, seed: 1 }), idle = Array.from({ length: players }, () => ({ held: 0, pressed: 0 }));
    const rows = n => { if (match.shared) match.rows += n; else match.players[0].stats.lines += n; };
    const level = () => { Engine.step(match, idle); return match.level; };
    rows(rowsPerLevel - 1);
    assert.equal(level(), 0);
    rows(1);
    assert.equal(level(), 1, mode + ': rows');
    match.tick = match.levelClock.tick + secondsPerLevel * 60 - 2;
    assert.equal(level(), 1, mode + ': not yet');
    rows(rowsPerLevel - 1);
    assert.equal(level(), 2, mode + ': time');
    assert.equal(level(), 2, mode + ': the rows start again');
  }
});
