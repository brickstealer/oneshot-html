export interface MineCell {
  row: number;
  col: number;
  isMine: boolean;
  isRevealed: boolean;
  isFlagged: boolean;
  adjacent: number;
}

export interface MineBoardState {
  rows: number;
  cols: number;
  mines: number;
  cells: MineCell[][];
  status: 'ready' | 'playing' | 'won' | 'lost';
  flagsLeft: number;
}

export function createEmptyMineBoard(rows: number, cols: number, mines: number): MineBoardState {
  const cells: MineCell[][] = [];
  for (let r = 0; r < rows; r++) {
    const row: MineCell[] = [];
    for (let c = 0; c < cols; c++) {
      row.push({
        row: r,
        col: c,
        isMine: false,
        isRevealed: false,
        isFlagged: false,
        adjacent: 0,
      });
    }
    cells.push(row);
  }
  return {
    rows,
    cols,
    mines,
    cells,
    status: 'ready',
    flagsLeft: mines,
  };
}

function getNeighbors(rows: number, cols: number, r: number, c: number): [number, number][] {
  const res: [number, number][] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
        res.push([nr, nc]);
      }
    }
  }
  return res;
}

export function populateMines(
  board: MineBoardState,
  safeRow: number,
  safeCol: number,
  rng: () => number = Math.random,
): MineBoardState {
  const cells = board.cells.map((row) => row.map((cell) => ({ ...cell })));
  const candidates: [number, number][] = [];
  for (let r = 0; r < board.rows; r++) {
    for (let c = 0; c < board.cols; c++) {
      if (r === safeRow && c === safeCol) continue;
      candidates.push([r, c]);
    }
  }

  let placed = 0;
  const target = Math.min(board.mines, candidates.length);
  while (placed < target && candidates.length > 0) {
    const idx = Math.floor(rng() * candidates.length);
    const [mr, mc] = candidates.splice(idx, 1)[0];
    cells[mr][mc].isMine = true;
    placed++;
  }

  for (let r = 0; r < board.rows; r++) {
    for (let c = 0; c < board.cols; c++) {
      if (cells[r][c].isMine) continue;
      let count = 0;
      for (const [nr, nc] of getNeighbors(board.rows, board.cols, r, c)) {
        if (cells[nr][nc].isMine) count++;
      }
      cells[r][c].adjacent = count;
    }
  }

  return {
    ...board,
    cells,
    status: 'playing',
  };
}

export function revealMineCell(
  board: MineBoardState,
  row: number,
  col: number,
  rng: () => number = Math.random,
): MineBoardState {
  if (board.status === 'won' || board.status === 'lost') return board;

  let working = board;
  if (working.status === 'ready') {
    working = populateMines(working, row, col, rng);
  }

  const cells = working.cells.map((r) => r.map((c) => ({ ...c })));
  const start = cells[row][col];
  if (start.isRevealed || start.isFlagged) return working;

  if (start.isMine) {
    for (let r = 0; r < working.rows; r++) {
      for (let c = 0; c < working.cols; c++) {
        if (cells[r][c].isMine) cells[r][c].isRevealed = true;
      }
    }
    return { ...working, cells, status: 'lost' };
  }

  const queue: [number, number][] = [[row, col]];
  while (queue.length > 0) {
    const [cr, cc] = queue.shift()!;
    const cell = cells[cr][cc];
    if (cell.isRevealed || cell.isFlagged) continue;
    cell.isRevealed = true;
    if (cell.adjacent === 0) {
      for (const [nr, nc] of getNeighbors(working.rows, working.cols, cr, cc)) {
        if (!cells[nr][nc].isRevealed && !cells[nr][nc].isMine) {
          queue.push([nr, nc]);
        }
      }
    }
  }

  let unrevealedSafe = 0;
  for (let r = 0; r < working.rows; r++) {
    for (let c = 0; c < working.cols; c++) {
      if (!cells[r][c].isMine && !cells[r][c].isRevealed) {
        unrevealedSafe++;
      }
    }
  }

  return {
    ...working,
    cells,
    status: unrevealedSafe === 0 ? 'won' : 'playing',
  };
}

export function toggleMineFlag(board: MineBoardState, row: number, col: number): MineBoardState {
  if (board.status === 'won' || board.status === 'lost') return board;
  const target = board.cells[row][col];
  if (target.isRevealed) return board;

  const cells = board.cells.map((r) => r.map((c) => ({ ...c })));
  cells[row][col].isFlagged = !cells[row][col].isFlagged;
  const delta = cells[row][col].isFlagged ? -1 : 1;

  return {
    ...board,
    cells,
    flagsLeft: board.flagsLeft + delta,
  };
}
