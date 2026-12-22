export type Player = 'X' | 'O'
export type Cell = Player | null
export type Board = Cell[][]
export type Point = { row: number; col: number }
/** size: 판 한 변의 칸 수, win: 이어야 하는 돌 수 */
export type BoardRule = { size: number; win: number }

export const RULES = {
  four: { size: 7, win: 4 },
  five: { size: 10, win: 5 },
} satisfies Record<string, BoardRule>

const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]]

export const emptyBoard = (size: number): Board => Array.from({ length: size }, () => Array<Cell>(size).fill(null))
export const nextPlayer = (p: Player): Player => (p === 'X' ? 'O' : 'X')
export const isFull = (board: Board) => board.every(row => row.every(Boolean))

export function putStone(board: Board, p: Point, who: Player): Board {
  const next = board.map(r => [...r])
  next[p.row][p.col] = who
  return next
}

function countDir(board: Board, row: number, col: number, dr: number, dc: number, player: Player) {
  let r = row + dr
  let c = col + dc
  let count = 0
  while (board[r]?.[c] === player) {
    count += 1
    r += dr
    c += dc
  }
  return count
}

const lineLength = (board: Board, p: Point, dr: number, dc: number, player: Player) =>
  1 + countDir(board, p.row, p.col, dr, dc, player) + countDir(board, p.row, p.col, -dr, -dc, player)

export function checkWin(board: Board, p: Point, player: Player, win: number) {
  return DIRS.some(([dr, dc]) => lineLength(board, p, dr, dc, player) >= win)
}

function evaluateMove(board: Board, p: Point, player: Player) {
  let score = 0
  for (const [dr, dc] of DIRS) score += lineLength(board, p, dr, dc, player) ** 2
  const center = (board.length - 1) / 2
  const dist = Math.abs(p.row - center) + Math.abs(p.col - center)
  return score + Math.max(0, 8 - dist)
}

/** 컴퓨터(O)의 수: 이길 수 있으면 이기고, 질 것 같으면 막고, 아니면 점수가 높은 칸 */
export function chooseAiMove(board: Board, win: number): Point | null {
  const empties: Point[] = []
  board.forEach((cells, row) => cells.forEach((cell, col) => { if (!cell) empties.push({ row, col }) }))
  if (!empties.length) return null

  for (const who of ['O', 'X'] as const) {
    const hit = empties.find(p => checkWin(board, p, who, win))
    if (hit) return hit
  }

  let bestScore = -Infinity
  let best: Point[] = []
  for (const p of empties) {
    const total = evaluateMove(board, p, 'O') * 1.1 + evaluateMove(board, p, 'X') * 1.25
    if (total > bestScore) { bestScore = total; best = [p] }
    else if (total === bestScore) best.push(p)
  }
  return best[Math.floor(Math.random() * best.length)]
}
