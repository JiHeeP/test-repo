import { useEffect, useEffectEvent, useState } from 'react'
import type { Board, Player, Point } from './board'
import { RULES, checkWin, chooseAiMove, emptyBoard, isFull, nextPlayer, putStone } from './board'
import QuestionModal from './QuestionModal'
import type { Topic } from './problems'
import { generateProblem } from './problems'

export type OmokSetup = {
  rule: keyof typeof RULES
  mode: 'pvp' | 'pvc'
  /** 컴퓨터가 자기 차례에 돌을 놓을 확률. 1이면 한 번도 쉬지 않는다. */
  aiRate: number
  topic: Topic
  stage: number
  /** 0이면 무제한 */
  timeLimit: number
}

export default function Omok({ setup, onExit }: { setup: OmokSetup; onExit: () => void }) {
  const rule = RULES[setup.rule]
  const newProblem = () => generateProblem(setup.topic, setup.stage)
  const [board, setBoard] = useState<Board>(() => emptyBoard(rule.size))
  const [player, setPlayer] = useState<Player>('X')
  const [turn, setTurn] = useState(1)
  const [winner, setWinner] = useState<Player | null>(null)
  const [problem, setProblem] = useState(newProblem)
  const [selected, setSelected] = useState<Point | null>(null)
  const [last, setLast] = useState<Point | null>(null)
  const [failed, setFailed] = useState<'wrong' | 'timeout' | null>(null)
  const [timeLeft, setTimeLeft] = useState(setup.timeLimit)
  const [message, setMessage] = useState('놓을 칸을 누르면 문제가 나와요.')

  const over = !!winner || isFull(board)
  const aiTurn = setup.mode === 'pvc' && player === 'O'
  const label = (p: Player) => (setup.mode === 'pvc' ? { X: '나', O: '컴퓨터' }[p] : { X: '선수 1', O: '선수 2' }[p])

  const switchTurn = (text: string) => {
    setMessage(text)
    setSelected(null)
    setFailed(null)
    setPlayer(nextPlayer(player))
    setTurn(t => t + 1)
    setProblem(newProblem())
    setTimeLeft(setup.timeLimit)
  }

  const placeStone = (p: Point, text: string) => {
    const next = putStone(board, p, player)
    setBoard(next)
    setLast(p)
    if (checkWin(next, p, player, rule.win)) { setSelected(null); setWinner(player) }
    else if (isFull(next)) setSelected(null)
    else switchTurn(text)
  }

  const restart = () => {
    setBoard(emptyBoard(rule.size))
    setPlayer('X')
    setTurn(1)
    setWinner(null)
    setLast(null)
    setSelected(null)
    setFailed(null)
    setProblem(newProblem())
    setTimeLeft(setup.timeLimit)
    setMessage('놓을 칸을 누르면 문제가 나와요.')
  }

  const ticking = !!selected && !failed && setup.timeLimit > 0
  const tick = useEffectEvent(() => {
    if (timeLeft <= 1) setFailed('timeout')
    setTimeLeft(timeLeft - 1)
  })
  useEffect(() => {
    if (!ticking) return
    const t = setInterval(() => tick(), 1000)
    return () => clearInterval(t)
  }, [ticking])

  const playAi = useEffectEvent(() => {
    const move = Math.random() < setup.aiRate ? chooseAiMove(board, rule.win) : null
    if (move) placeStone(move, '컴퓨터가 돌을 놓았어요. 내 차례예요.')
    else switchTurn('컴퓨터가 문제를 틀렸어요! 내 차례예요.')
  })
  useEffect(() => {
    if (!aiTurn || over) return
    const t = setTimeout(() => playAi(), 700)
    return () => clearTimeout(t)
  }, [aiTurn, over])

  return (
    <main className="container">
      <div className="tablet">
        <header className="topbar">
          <span className="turnBadge">
            <span className={`stone ${player === 'X' ? 'black' : 'white'}`} />
            차례: {label(player)}
          </span>
          <span className="modeBadge">{rule.win}개를 이으면 이겨요</span>
          <span className="timeBadge">
            {setup.timeLimit > 0 && `${timeLeft}초`}
            <button className="exit" onClick={onExit}>처음으로</button>
          </span>
        </header>

        <div className="boardWrap">
          <div className="board" style={{ gridTemplateColumns: `repeat(${rule.size}, 1fr)`, gridTemplateRows: `repeat(${rule.size}, 1fr)` }}>
            {board.map((row, r) => row.map((cell, c) => (
              <button
                key={`${r}-${c}`}
                aria-label={`${r + 1}줄 ${c + 1}칸${cell ? ` ${label(cell)}` : ''}`}
                disabled={!!cell || over || aiTurn}
                onClick={() => setSelected({ row: r, col: c })}
                className={`cell ${last?.row === r && last.col === c ? 'last' : ''}`}
              >
                {cell && <span className={`stone ${cell === 'X' ? 'black' : 'white'}`} />}
              </button>
            )))}
          </div>
          {setup.mode === 'pvp' && !over && <div key={turn} className="turnNotice">{label(player)} 차례</div>}
        </div>

        <p className="msg" role="status">{message}</p>
      </div>

      {selected && (
        <QuestionModal
          key={`${turn}-${selected.row}-${selected.col}`}
          problem={problem}
          hideWhole={setup.topic === 'frac' && setup.stage === 1}
          timeLeft={setup.timeLimit > 0 ? timeLeft : null}
          failed={failed}
          onRight={() => placeStone(selected, `정답! ${label(player)}의 돌을 놓았어요.`)}
          onWrong={() => setFailed('wrong')}
          onCancel={() => setSelected(null)}
          onContinue={() => switchTurn(`${label(nextPlayer(player))} 차례예요.`)}
        />
      )}

      {over && (
        <div className="questionModal">
          <div className="resultPopup" role="dialog" aria-label="결과">
            <strong>{!winner ? '비겼어요!' : winner === 'O' && setup.mode === 'pvc' ? '컴퓨터가 이겼어요.' : setup.mode === 'pvc' ? '내가 이겼어요!' : `${label(winner)} 승리!`}</strong>
            <div className="modalActions">
              <button className="submit" onClick={restart}>한 판 더</button>
              <button onClick={onExit}>처음으로</button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
