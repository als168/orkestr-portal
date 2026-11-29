'use strict';
// Chinese chess (Xiangqi) logic. Board: 10 rows x 9 cols.
// Row 0 = black back rank (top), row 9 = red back rank (bottom).
// Piece: { t: 'R'|'H'|'E'|'A'|'G'|'C'|'S', c: 'red'|'black' }
// R=车 H=马 E=相/象 A=士 G=将/帅 C=炮 S=兵/卒
// No regular expressions anywhere in this file.

function cloneBoard(board) {
  var out = [];
  for (var r = 0; r < 10; r++) {
    var row = [];
    for (var c = 0; c < 9; c++) {
      var p = board[r][c];
      row.push(p ? { t: p.t, c: p.c } : null);
    }
    out.push(row);
  }
  return out;
}

function inBoard(r, c) { return r >= 0 && r < 10 && c >= 0 && c < 9; }

function pieceAt(board, r, c) { return inBoard(r, c) ? board[r][c] : null; }

function isEnemy(board, r, c, color) {
  var p = pieceAt(board, r, c);
  return p !== null && p.c !== color;
}

function isOwn(board, r, c, color) {
  var p = pieceAt(board, r, c);
  return p !== null && p.c === color;
}

function isEmpty(board, r, c) { return inBoard(r, c) && board[r][c] === null; }

function createInitialBoard() {
  var b = [];
  for (var r = 0; r < 10; r++) {
    var row = [];
    for (var c = 0; c < 9; c++) { row.push(null); }
    b.push(row);
  }
  function put(r, c, t, col) { b[r][c] = { t: t, c: col }; }
  var back = ['R', 'H', 'E', 'A', 'G', 'A', 'E', 'H', 'R'];
  for (var i = 0; i < 9; i++) {
    put(0, i, back[i], 'black');
    put(9, i, back[i], 'red');
  }
  put(2, 1, 'C', 'black'); put(2, 7, 'C', 'black');
  put(7, 1, 'C', 'red'); put(7, 7, 'C', 'red');
  var scols = [0, 2, 4, 6, 8];
  for (var j = 0; j < scols.length; j++) {
    put(3, scols[j], 'S', 'black');
    put(6, scols[j], 'S', 'red');
  }
  return b;
}

function inPalace(r, c, color) {
  if (c < 3 || c > 5) { return false; }
  if (color === 'black') { return r >= 0 && r <= 2; }
  return r >= 7 && r <= 9;
}

function findGeneral(board, color) {
  for (var r = 0; r < 10; r++) {
    for (var c = 0; c < 9; c++) {
      var p = board[r][c];
      if (p && p.t === 'G' && p.c === color) { return { r: r, c: c }; }
    }
  }
  return null;
}

// Pseudo-legal moves for one piece: ignore check, include captures.
function pseudoMoves(board, r, c) {
  var p = pieceAt(board, r, c);
  if (!p) { return []; }
  var color = p.c;
  var moves = [];
  function tryAdd(nr, nc) {
    if (!inBoard(nr, nc)) { return; }
    if (isOwn(board, nr, nc, color)) { return; }
    moves.push({ r: nr, c: nc });
  }
  function slide(dr, dc) {
    var nr = r + dr, nc = c + dc;
    while (inBoard(nr, nc)) {
      if (isOwn(board, nr, nc, color)) { break; }
      moves.push({ r: nr, c: nc });
      if (isEnemy(board, nr, nc, color)) { break; }
      nr += dr; nc += dc;
    }
  }
  var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  var i, nr, nc;
  if (p.t === 'R') {
    for (i = 0; i < 4; i++) { slide(dirs[i][0], dirs[i][1]); }
  } else if (p.t === 'C') {
    for (i = 0; i < 4; i++) {
      var dr = dirs[i][0], dc = dirs[i][1];
      nr = r + dr; nc = c + dc;
      var jumped = false;
      while (inBoard(nr, nc)) {
        if (!jumped) {
          if (isEmpty(board, nr, nc)) { moves.push({ r: nr, c: nc }); }
          else { jumped = true; }
        } else {
          if (isEnemy(board, nr, nc, color)) { moves.push({ r: nr, c: nc }); break; }
          if (isOwn(board, nr, nc, color)) { break; }
        }
        nr += dr; nc += dc;
      }
    }
  } else if (p.t === 'H') {
    var horse = [[1, 0, 2, 1], [1, 0, 2, -1], [-1, 0, -2, 1], [-1, 0, -2, -1],
                 [0, 1, 1, 2], [0, 1, -1, 2], [0, -1, 1, -2], [0, -1, -1, -2]];
    for (i = 0; i < horse.length; i++) {
      var legR = r + horse[i][0], legC = c + horse[i][1];
      if (!isEmpty(board, legR, legC)) { continue; }
      tryAdd(r + horse[i][2], c + horse[i][3]);
    }
  } else if (p.t === 'E') {
    var ele = [[2, 2], [2, -2], [-2, 2], [-2, -2]];
    for (i = 0; i < ele.length; i++) {
      nr = r + ele[i][0]; nc = c + ele[i][1];
      if (!inBoard(nr, nc)) { continue; }
      // Cannot cross the river.
      if (color === 'red' && nr < 5) { continue; }
      if (color === 'black' && nr > 4) { continue; }
      // Eye must be empty.
      if (!isEmpty(board, r + ele[i][0] / 2, c + ele[i][1] / 2)) { continue; }
      tryAdd(nr, nc);
    }
  } else if (p.t === 'A') {
    var adv = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
    for (i = 0; i < adv.length; i++) {
      nr = r + adv[i][0]; nc = c + adv[i][1];
      if (!inPalace(nr, nc, color)) { continue; }
      tryAdd(nr, nc);
    }
  } else if (p.t === 'G') {
    for (i = 0; i < 4; i++) {
      nr = r + dirs[i][0]; nc = c + dirs[i][1];
      if (!inPalace(nr, nc, color)) { continue; }
      tryAdd(nr, nc);
    }
    // Flying general: capture the opposing general if same file, no pieces between.
    var opp = findGeneral(board, color === 'red' ? 'black' : 'red');
    if (opp && opp.c === c) {
      var blocked = false;
      var rr = r < opp.r ? r + 1 : r - 1;
      while (rr !== opp.r) {
        if (board[rr][c] !== null) { blocked = true; break; }
        rr = r < opp.r ? rr + 1 : rr - 1;
      }
      if (!blocked) { moves.push({ r: opp.r, c: opp.c }); }
    }
  } else if (p.t === 'S') {
    var fwd = color === 'red' ? -1 : 1;
    tryAdd(r + fwd, c);
    var crossed = color === 'red' ? (r <= 4) : (r >= 5);
    if (crossed) {
      tryAdd(r, c + 1);
      tryAdd(r, c - 1);
    }
  }
  return moves;
}

function isSquareAttacked(board, r, c, byColor) {
  for (var rr = 0; rr < 10; rr++) {
    for (var cc = 0; cc < 9; cc++) {
      var p = board[rr][cc];
      if (!p || p.c !== byColor) { continue; }
      // A general attacks along its file for the flying-general rule.
      if (p.t === 'G') {
        if (cc === c) {
          var blocked = false;
          var step = rr < r ? 1 : -1;
          var k = rr + step;
          while (k !== r) { if (board[k][c] !== null) { blocked = true; break; } k += step; }
          if (!blocked) { return true; }
        }
        continue;
      }
      var ms = pseudoMoves(board, rr, cc);
      for (var i = 0; i < ms.length; i++) {
        if (ms[i].r === r && ms[i].c === c) { return true; }
      }
    }
  }
  return false;
}

function isInCheck(board, color) {
  var g = findGeneral(board, color);
  if (!g) { return true; }
  return isSquareAttacked(board, g.r, g.c, color === 'red' ? 'black' : 'red');
}

function makeMove(board, from, to) {
  var nb = cloneBoard(board);
  var p = nb[from.r][from.c];
  var captured = nb[to.r][to.c];
  nb[to.r][to.c] = p;
  nb[from.r][from.c] = null;
  return { board: nb, captured: captured };
}

// Fully legal moves: pseudo moves that do not leave own general in check.
function legalMoves(board, r, c) {
  var p = pieceAt(board, r, c);
  if (!p) { return []; }
  var color = p.c;
  var out = [];
  var ms = pseudoMoves(board, r, c);
  for (var i = 0; i < ms.length; i++) {
    var res = makeMove(board, { r: r, c: c }, ms[i]);
    if (!isInCheck(res.board, color)) { out.push(ms[i]); }
  }
  return out;
}

function allLegalMoves(board, color) {
  var out = [];
  for (var r = 0; r < 10; r++) {
    for (var c = 0; c < 9; c++) {
      var p = board[r][c];
      if (!p || p.c !== color) { continue; }
      var ms = legalMoves(board, r, c);
      for (var i = 0; i < ms.length; i++) {
        out.push({ from: { r: r, c: c }, to: ms[i], piece: p.t });
      }
    }
  }
  return out;
}

function pieceName(t, color) {
  var names = {
    R: color === 'red' ? '车' : '车',
    H: color === 'red' ? '马' : '马',
    E: color === 'red' ? '相' : '象',
    A: color === 'red' ? '仕' : '士',
    G: color === 'red' ? '帅' : '将',
    C: color === 'red' ? '炮' : '炮',
    S: color === 'red' ? '兵' : '卒'
  };
  return names[t] || t;
}

var Chess = {
  cloneBoard: cloneBoard, createInitialBoard: createInitialBoard,
  pseudoMoves: pseudoMoves, legalMoves: legalMoves, allLegalMoves: allLegalMoves,
  makeMove: makeMove, isInCheck: isInCheck, findGeneral: findGeneral,
  pieceName: pieceName, inBoard: inBoard
};

if (typeof module !== 'undefined' && module.exports) { module.exports = Chess; }
if (typeof window !== 'undefined') { window.Chess = Chess; }
