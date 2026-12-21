import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { decideWinner, makeCode, rank, Multi } = require('../js/multi.js');

assert.equal(decideWinner({ correct: 8, ms: 12000 }, { correct: 6, ms: 9000 }), 'a');
assert.equal(decideWinner({ correct: 5, ms: 12000 }, { correct: 7, ms: 99000 }), 'b');
assert.equal(decideWinner({ correct: 7, ms: 15000 }, { correct: 7, ms: 12000 }), 'b');
assert.equal(decideWinner({ correct: 7, ms: 11000 }, { correct: 7, ms: 12000 }), 'a');
assert.equal(decideWinner({ correct: 7, ms: 12000 }, { correct: 7, ms: 12000 }), 'draw');
assert.equal(decideWinner({ correct: 7, answered: 7, ms: 15000 }, { correct: 7, answered: 10, ms: 8000 }), 'a');
assert.equal(decideWinner({ correct: 9, ms: 5000, disconnected: true }, { correct: 1, ms: 99000 }), 'b');
assert.equal(decideWinner({ correct: 1, ms: 99000 }, { correct: 9, ms: 5000, disconnected: true }), 'a');
assert.equal(decideWinner({ correct: 4, ms: 8000, disconnected: true }, { correct: 4, ms: 8000, disconnected: true }), 'draw');

const code = makeCode();
assert.equal(code.length, 6);
assert.match(code, /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/);

console.log('winner ok');

const board = rank([
  { id: 'c', name: 'C', correct: 5, answered: 10, ms: 9000 },
  { id: 'a', name: 'A', correct: 7, answered: 10, ms: 8000 },
  { id: 'b', name: 'B', correct: 7, answered: 7, ms: 15000 },
]);
assert.deepEqual(board.map((p) => p.id), ['b', 'a', 'c']);
assert.deepEqual(rank([]), []);

console.log('rank ok');

// Lifecycle: a frozen page loses its socket without a close event, so the
// game layer needs an honest alive check. And a late close from a replaced
// conn must never tear down the fresh rejoin.
const m = new Multi();
assert.equal(m.isAlive(), false);
m.peer = { open: true, disconnected: false, destroyed: false };
assert.equal(m.isAlive(), true);
m.peer.disconnected = true;
assert.equal(m.isAlive(), false);
m.peer = { open: true, disconnected: false, destroyed: true };
assert.equal(m.isAlive(), false);

const events = [];
m.on('peer-closed', (id) => events.push(id));
m.role = 'guest';
function fakeConn() {
  return {
    open: true,
    handlers: {},
    on(e, fn) { this.handlers[e] = fn; },
    close() {},
    send() {},
  };
}
const oldConn = fakeConn();
const newConn = fakeConn();
m.setupConn(oldConn);
m.setupConn(newConn);
oldConn.handlers.close();
assert.deepEqual(events, []);
newConn.handlers.close();
assert.deepEqual(events, ['host']);

m.peer = { destroyed: false, destroy() {} };
m.leave();
assert.deepEqual(events, ['host']);
console.log('multi lifecycle ok');
