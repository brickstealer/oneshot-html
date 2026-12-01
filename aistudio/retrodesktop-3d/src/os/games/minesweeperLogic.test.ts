import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEmptyMineBoard,
  revealMineCell,
  toggleMineFlag,
} from './minesweeperLogic';

test('first click is always safe and reveals cells', () => {
  const board = createEmptyMineBoard(9, 9, 10);
  const next = revealMineCell(board, 4, 4, () => 0.2);
  assert.equal(next.cells[4][4].isMine, false);
  assert.equal(next.cells[4][4].isRevealed, true);
  assert.equal(next.status, 'playing');
});

test('toggling flag updates flagsLeft and prevents reveal', () => {
  let board = createEmptyMineBoard(9, 9, 10);
  board = toggleMineFlag(board, 0, 0);
  assert.equal(board.flagsLeft, 9);
  assert.equal(board.cells[0][0].isFlagged, true);

  const afterClick = revealMineCell(board, 0, 0);
  assert.equal(afterClick.cells[0][0].isRevealed, false);

  board = toggleMineFlag(board, 0, 0);
  assert.equal(board.flagsLeft, 10);
  assert.equal(board.cells[0][0].isFlagged, false);
});

test('revealing all non-mine cells wins the game', () => {
  let board = createEmptyMineBoard(3, 3, 1);
  // Deterministic rng puts the 1 mine at index 0 -> (0, 0), when safe click is (2, 2)
  board = revealMineCell(board, 2, 2, () => 0);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (!board.cells[r][c].isMine && !board.cells[r][c].isRevealed) {
        board = revealMineCell(board, r, c);
      }
    }
  }
  assert.equal(board.status, 'won');
});
