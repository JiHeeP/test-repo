import type { ReactNode } from 'react'
import { useEffect, useEffectEvent, useState } from 'react'
import ArcheryRange from './ArcheryRange'
import { Solution, TermView } from './MathView'
import type { BalloonQuestion, BalloonTopic, Problem, Term } from './problems'
import { balloonQuestion, termKey } from './problems'

export type BalloonSetup = {
  topic: BalloonTopic
  /** 분수의 덧셈·뺄셈: 0 섞기, 1 덧셈, 2 뺄셈 */
  stage: number
  /** 0이면 무한 */
  seconds: number
  /** ÷10·÷100이나 통분한 식을 처음부터 보여 줄지 */
  hint: boolean
}

type Phase = 'play' | 'right' | 'wrong' | 'over'
type GameRecord = { date: string; score: number; right: number; seconds: number }

const POINT_RIGHT = 10
const POINT_WRONG = 5
const RECORD_KEY = 'mathBalloonRecords'
const RECORDS_SHOWN = 5

const keyOf = (q: BalloonQuestion) => `${q.problem.given}|${termKey(q.problem.left)} ${q.problem.op} ${termKey(q.problem.right)}`

function newQuestion(setup: BalloonSetup, recent: BalloonQuestion[]): BalloonQuestion {
  const used = recent.slice(-10).map(keyOf)
  for (;;) {
    const q = balloonQuestion(setup.topic, setup.stage)
    if (!used.includes(keyOf(q))) return q
  }
}

function loadRecords(): GameRecord[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(RECORD_KEY) ?? '[]')
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

function saveRecord(record: GameRecord): GameRecord[] {
  const records = [record, ...loadRecords()].slice(0, RECORDS_SHOWN)
  try { localStorage.setItem(RECORD_KEY, JSON.stringify(records)) } catch { /* 저장이 막힌 브라우저에서는 이번 판만 보여 준다 */ }
  return records
}

export default function Balloon({ setup, onExit }: { setup: BalloonSetup; onExit: () => void }) {
  /** 틀린 문제 다시 하기: 시간제한과 기록 없이 이 문제들만 푼다 */
  const [retry, setRetry] = useState<BalloonQuestion[] | null>(null)
  const [asked, setAsked] = useState(() => [newQuestion(setup, [])])
  const [missed, setMissed] = useState<BalloonQuestion[]>([])
  const [phase, setPhase] = useState<Phase>('play')
  const [score, setScore] = useState(0)
  const [right, setRight] = useState(0)
  const [timeLeft, setTimeLeft] = useState(setup.seconds)
  const [records, setRecords] = useState<GameRecord[]>([])

  const question = asked[asked.length - 1]
  const timed = setup.seconds > 0 && !retry

  const finish = () => {
    setPhase('over')
    if (retry || right + missed.length === 0) return
    const date = new Date().toLocaleString('ko-KR', { dateStyle: 'short', timeStyle: 'short' })
    setRecords(saveRecord({ date, score, right, seconds: setup.seconds }))
  }

  const next = () => {
    if (retry && asked.length === retry.length) return finish()
    setAsked([...asked, retry ? retry[asked.length] : newQuestion(setup, asked)])
    setPhase('play')
  }

  const begin = (questions: BalloonQuestion[] | null) => {
    setRetry(questions)
    setAsked([questions ? questions[0] : newQuestion(setup, [])])
    setMissed([])
    setPhase('play')
    setScore(0)
    setRight(0)
    setTimeLeft(setup.seconds)
    setRecords([])
  }

  const hit = (value: Term) => {
    if (phase !== 'play') return // 화살이 날아가는 동안 시간이 끝난 경우
    if (termKey(value) === termKey(question.problem.answer)) {
      setScore(score + POINT_RIGHT)
      setRight(right + 1)
      setPhase('right')
    } else {
      setScore(Math.max(0, score - POINT_WRONG))
      setMissed([...missed, question])
      setPhase('wrong')
    }
  }

  // 정답을 확인하는 동안(wrong)에는 시간이 멈춘다
  const ticking = timed && (phase === 'play' || phase === 'right')
  const tick = useEffectEvent(() => {
    setTimeLeft(timeLeft - 1)
    if (timeLeft <= 1) finish()
  })
  useEffect(() => {
    if (!ticking) return
    const t = setInterval(() => tick(), 1000)
    return () => clearInterval(t)
  }, [ticking])

  const autoNext = useEffectEvent(next)
  useEffect(() => {
    if (phase !== 'right') return
    const t = setTimeout(() => autoNext(), 700)
    return () => clearTimeout(t)
  }, [phase])

  if (phase === 'over') {
    return (
      <main className="container">
        <section className="card balloonResult">
          <h1>{retry ? `${retry.length}문제 중 ${right}문제를 맞혔어요!` : `${score}점! ${right}문제를 맞혔어요.`}</h1>
          <div className="row">
            {missed.length > 0 && <button className="start" onClick={() => begin(missed)}>틀린 문제 다시 하기</button>}
            <button className={missed.length ? '' : 'start'} onClick={() => begin(null)}>새로 도전하기</button>
            <button onClick={onExit}>처음으로</button>
          </div>
          {missed.length > 0 && (
            <>
              <h3>다시 볼 문제</h3>
              <div className="missedList">{missed.map((q, i) => <Solution key={i} problem={q.problem} />)}</div>
            </>
          )}
          {records.length > 0 && (
            <>
              <h3>이 기기의 최근 기록</h3>
              <ol className="records">
                {records.map((r, i) => (
                  <li key={i}>{r.date} · {r.score}점 · {r.right}문제 · {r.seconds ? `${r.seconds}초` : '무한'}{i === 0 && ' (이번 판)'}</li>
                ))}
              </ol>
            </>
          )}
        </section>
      </main>
    )
  }

  return (
    <main className="container">
      <div className="archery">
        <header className="archeryBar">
          <span>점수 {score}</span>
          {retry && <span>{asked.length} / {retry.length}</span>}
          <span className="right">
            <span className={timed && timeLeft <= 10 ? 'hurry' : ''}>{retry ? '' : timed ? `시간 ${timeLeft}` : '시간 ∞'}</span>
            <button className="quit" onClick={finish}>그만하기</button>
          </span>
        </header>

        <Tiles problem={question.problem} hint={setup.hint || phase === 'wrong'} shown={phase !== 'play'} />

        <div className="rangeWrap">
          <ArcheryRange
            key={`${keyOf(question)}-${asked.length}`}
            choices={question.choices}
            answer={question.problem.answer}
            revealed={phase === 'wrong'}
            onHit={hit}
          />
          {phase === 'right' && <div className="feedback right" role="status">정답! +{POINT_RIGHT}</div>}
          {phase === 'wrong' && (
            <div className="feedback wrong" role="status">
              아쉬워요! 정답은 <TermView term={question.problem.answer} />
              <button className="submit" autoFocus onClick={next}>다음 문제</button>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}

/** 자연수 식 위, 소수 식 아래. 세로로 몇으로 나눴는지 보인다. */
function Tiles({ problem, hint, shown }: { problem: Problem; hint: boolean; shown: boolean }) {
  if (!problem.shifts) return <FracTiles problem={problem} hint={hint} shown={shown} />
  const shifts = problem.shifts
  const signs = ['×', '=']
  const row = (cell: (i: number) => ReactNode, sign: boolean) =>
    shifts.map((_, i) => [cell(i), i < 2 && <span key={`s${i}`}>{sign ? signs[i] : ''}</span>])
  return (
    <div className="tiles">
      {row(i => <span key={i} className="tile base">{shifts[i].from}</span>, true)}
      {row(i => <span key={i} className="by">{hint && (shifts[i].by === 1 ? '↓ 그대로' : `↓ ÷ ${shifts[i].by}`)}</span>, false)}
      {row(i => (i < 2
        ? <span key={i} className="tile">{shifts[i].to}</span>
        : <span key={i} className={`tile ${shown ? 'shown' : 'ask'}`}>{shown ? <TermView term={problem.answer} /> : '?'}</span>), true)}
    </div>
  )
}

/** 문제 아래에 통분한 식. 분모가 같으면 통분할 것이 없다고 알려 준다. */
function FracTiles({ problem, hint, shown }: { problem: Problem; hint: boolean; shown: boolean }) {
  const { left, right, op, answer, common } = problem
  return (
    <div className="tiles fracTiles">
      <span className="tile"><TermView term={left} /></span>
      <span>{op}</span>
      <span className="tile"><TermView term={right} /></span>
      <span>=</span>
      <span className={`tile ${shown ? 'shown' : 'ask'}`}>{shown ? <TermView term={answer} /> : '?'}</span>
      {common ? (
        <div className={`common ${hint ? '' : 'hidden'}`}>
          <span className="by">통분하면</span>
          <span className="tile base"><TermView term={common[0]} /></span>
          <span>{op}</span>
          <span className="tile base"><TermView term={common[1]} /></span>
        </div>
      ) : <div className={`common ${hint ? '' : 'hidden'}`}><span className="by">분모가 같아요</span></div>}
    </div>
  )
}
