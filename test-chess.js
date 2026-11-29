'use strict';
var Chess = require('./chess.js');
var assert = require('assert');

function has(moves, r, c) {
  for (var i = 0; i < moves.length; i++) {
    if (moves[i].r === r && moves[i].c === c) { return true; }
  }
  return false;
}
function count(moves) { return moves.length; }

var b = Chess.createInitialBoard();
// Red rook at (9,0): vertical (8,0),(7,0) free, (6,0) is own soldier, horizontal blocked by horse
assert.strictEqual(count(Chess.legalMoves(b, 9, 0)), 2, 'red rook has 2 vertical moves at start');
assert.ok(has(Chess.legalMoves(b, 9, 0), 8, 0) && has(Chess.legalMoves(b, 9, 0), 7, 0), 'red rook vertical');
// Red horse (9,1): leg (8,1) empty, (7,1) has cannon? horse moves: (7,0),(7,2) - (7,0) empty, (7,2) empty
var hm = Chess.legalMoves(b, 9, 1);
assert.ok(has(hm, 7, 0) && has(hm, 7, 2), 'red horse moves');
// Red cannon (7,1): vertical clear to (6,1)? soldier at 6,0/6,2 not file; (0,1) etc blocked by soldier? cannon non-capture slides: (6,1),(5,1),(4,1),(3,1) is black soldier -> capture needs screen, none, so stop before? Actually (3,1) is empty? row3 col1 empty, row2 col1 is black cannon - that is a piece, first piece encountered is screen, then capture beyond? Wait cannon at (7,1) upward: (6,1) empty, (5,1) empty, (4,1) empty, (3,1) empty, (2,1) black cannon = screen, (1,1) empty after screen no capture, (0,1) black horse beyond screen -> capture allowed. So (0,1) should be in moves.
var cm = Chess.legalMoves(b, 7, 1);
assert.ok(has(cm, 6, 1) && has(cm, 0, 1), 'red cannon slides and captures over screen, got ' + JSON.stringify(cm));
// Red soldier (6,0): forward only
var sm = Chess.legalMoves(b, 6, 0);
assert.ok(has(sm, 5, 0) && count(sm) === 1, 'red soldier forward only before river');
// Red elephant (9,2): (7,0),(7,4) both empty eye
var em = Chess.legalMoves(b, 9, 2);
assert.ok(has(em, 7, 0) && has(em, 7, 4), 'red elephant');
// Red advisor (9,3): (8,4) only
var am = Chess.legalMoves(b, 9, 3);
assert.ok(has(am, 8, 4) && count(am) === 1, 'red advisor');
// Red general (9,4): (8,4) only (palace)
var gm = Chess.legalMoves(b, 9, 4);
assert.ok(has(gm, 8, 4) && count(gm) === 1, 'red general');
// Black soldier (3,0): forward to (4,0)
assert.ok(has(Chess.legalMoves(b, 3, 0), 4, 0), 'black soldier');
// Total red legal moves at start: horse 2*2=4, cannon 2*? , elephant 2*2=4, advisor 2, general 1, soldier 5*1=5 => check >0
var allRed = Chess.allLegalMoves(b, 'red');
assert.ok(allRed.length > 20, 'red has many opening moves: ' + allRed.length);
var allBlack = Chess.allLegalMoves(b, 'black');
assert.ok(allBlack.length > 20, 'black opening moves: ' + allBlack.length);
// Play a full sequence: red soldier 6,4->5,4 ; black soldier 3,4->4,4 ; red horse 9,1->7,2 ; black horse 0,1->2,2 ; red cannon 7,7->7,4? wait cannon horizontal: (7,4) empty? (7,1) cannon blocks? actually row7: col1 cannon, col7 cannon, moving 7,7 to 7,4 passes 7,6,7,5 empty, ok. Then black cannon 2,1->2,4 etc. Just simulate via legalMoves each step.
var seq = [
  [{ r: 6, c: 4 }, { r: 5, c: 4 }, 'red'],
  [{ r: 3, c: 4 }, { r: 4, c: 4 }, 'black'],
  [{ r: 9, c: 1 }, { r: 7, c: 2 }, 'red'],
  [{ r: 0, c: 1 }, { r: 2, c: 2 }, 'black'],
  [{ r: 7, c: 7 }, { r: 7, c: 4 }, 'red'],
  [{ r: 2, c: 1 }, { r: 2, c: 4 }, 'black'],
  [{ r: 7, c: 2 }, { r: 7, c: 4 }, 'red'], // horse captures? horse at 7,2 to 7,4 is not horse move - use cannon capture instead: cannon 7,4 captures black cannon 2,4? need screen: pieces between 7,4 and 2,4: soldier at 5,4 and 4,4 = two screens, so not allowed. Change sequence:
];
var cur = b;
var steps = [
  [{ r: 6, c: 4 }, { r: 5, c: 4 }],
  [{ r: 3, c: 4 }, { r: 4, c: 4 }],
  [{ r: 9, c: 1 }, { r: 7, c: 2 }],
  [{ r: 0, c: 1 }, { r: 2, c: 2 }],
  [{ r: 6, c: 0 }, { r: 5, c: 0 }],
  [{ r: 3, c: 0 }, { r: 4, c: 0 }],
  [{ r: 5, c: 4 }, { r: 4, c: 4 }], // red soldier captures black soldier
  [{ r: 2, c: 2 }, { r: 3, c: 4 }], // black horse (down leg blocked by soldier at 3,2, right leg free)
  [{ r: 7, c: 1 }, { r: 7, c: 0 }], // red cannon sideways? cannon (7,1)->(7,0) empty ok
  [{ r: 0, c: 0 }, { r: 0, c: 1 }], // black rook slides? rook (0,0) to (0,1) empty after horse moved
];
for (var s = 0; s < steps.length; s++) {
  var from = steps[s][0], to = steps[s][1];
  var legal = Chess.legalMoves(cur, from.r, from.c);
  assert.ok(has(legal, to.r, to.c), 'step ' + s + ' from ' + from.r + ',' + from.c + ' to ' + to.r + ',' + to.c + ' must be legal, got ' + JSON.stringify(legal));
  var res = Chess.makeMove(cur, from, to);
  cur = res.board;
  if (s === 6) { assert.ok(res.captured && res.captured.t === 'S', 'step 6 captures soldier'); }
}
// After sequence, both generals alive, both sides still have moves
assert.ok(Chess.findGeneral(cur, 'red'), 'red general alive');
assert.ok(Chess.findGeneral(cur, 'black'), 'black general alive');
assert.ok(Chess.allLegalMoves(cur, 'red').length > 0, 'red still has moves');
assert.ok(Chess.allLegalMoves(cur, 'black').length > 0, 'black still has moves');
// Check detection: put black rook on open file facing red general
var test = Chess.createInitialBoard();
test[8][4] = { t: 'R', c: 'black' };
test[9][4] = { t: 'G', c: 'red' };
// remove red advisor at 9,3? not needed. Red general in check from rook at 8,4? rook attacks (9,4) adjacent, yes.
assert.ok(Chess.isInCheck(test, 'red'), 'red in check from rook');
// Elephant at (7,4): (5,2) and (5,6) are still on the red side (row 5), so allowed.
// From (5,2) it must not cross to row 3.
var eb = Chess.createInitialBoard();
eb[7][4] = { t: 'E', c: 'red' }; eb[9][2] = null;
var em2 = Chess.legalMoves(eb, 7, 4);
assert.ok(has(em2, 5, 2) && has(em2, 5, 6), 'elephant stays on own side');
var eb2 = Chess.createInitialBoard();
eb2[5][2] = { t: 'E', c: 'red' }; eb2[9][2] = null;
var em3 = Chess.legalMoves(eb2, 5, 2);
assert.ok(!has(em3, 3, 0) && !has(em3, 3, 4), 'elephant cannot cross river');
console.log('CHESS TESTS PASS: opening moves red=' + allRed.length + ' black=' + allBlack.length + ', 10-step game OK');
