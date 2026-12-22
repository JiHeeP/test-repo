import type { CSSProperties } from 'react'
import { useEffect, useEffectEvent, useState } from 'react'
import { ProblemView, ShiftTable, Solution } from './MathView'
import type { Problem } from './problems'
import { balloonProblem, isFrac } from './problems'

export type BalloonSetup = {
  /** 풍선이 바닥에서 하늘 끝까지 올라가는 시간(초) */
  seconds: number
  count: number
}

type Question = ReturnType<typeof balloonProblem>

const COLORS = ['#c8283f', '#1c63b8', '#6f3fb5', '#1b7548']
/** 풍선마다 출발을 조금씩 늦춘다 (한 바퀴에 대한 비율) */
const DELAYS = [0.06, 0.2, 0, 0.13]

const keyOf = (p: Problem) => `${p.given}|${JSON.stringify([p.left, p.right])}`

function makeQuestions(count: number): Question[] {
  const seen = new Map<string, Question>()
  while (seen.size < count) {
    const q = balloonProblem()
    if (!seen.has(keyOf(q.problem))) seen.set(keyOf(q.problem), q)
  }
  return [...seen.values()]
}

export default function Balloon({ setup, onExit }: { setup: BalloonSetup; onExit: () => void }) {
  const [questions, setQuestions] = useState(() => makeQuestions(setup.count))
  const [round, setRound] = useState(1)
  const [index, setIndex] = useState(0)
  const [popped, setPopped] = useState<string[]>([])
  const [missed, setMissed] = useState<Question[]>([])

  const question = questions[index]
  const answer = question && !isFrac(question.problem.answer) ? question.problem.answer.text : ''
  const solved = popped.includes(answer)
  const wrong = popped.some(v => v !== answer)

  const goNext = useEffectEvent(() => {
    setPopped([])
    setIndex(index + 1)
  })
  useEffect(() => {
    if (!solved) return
    const t = setTimeout(() => goNext(), wrong ? 2200 : 900)
    return () => clearTimeout(t)
  }, [solved, wrong])

  const pop = (value: string) => {
    if (solved || popped.includes(value)) return
    if (value !== answer && !wrong) setMissed(m => [...m, question])
    setPopped(p => [...p, value])
  }

  const start = (next: Question[]) => {
    setQuestions(next)
    setIndex(0)
    setPopped([])
    setMissed([])
    setRound(r => r + 1)
  }

  if (!question) {
    return (
      <main className="container">
        <section className="card balloonResult">
          <h1>{questions.length}문제 중 {questions.length - missed.length}문제를 한 번에 맞혔어요!</h1>
          {missed.length > 0 && (
            <>
              <h3>다시 볼 문제</h3>
              <div className="missedList">{missed.map(q => <Solution key={keyOf(q.problem)} problem={q.problem} />)}</div>
            </>
          )}
          <div className="row">
            {missed.length > 0 && <button className="start" onClick={() => start(missed)}>틀린 문제 다시 하기</button>}
            <button className={missed.length ? '' : 'start'} onClick={() => start(makeQuestions(setup.count))}>새로 하기</button>
            <button onClick={onExit}>처음으로</button>
          </div>
        </section>
      </main>
    )
  }

  return (
    <main className="container">
      <div className="tablet balloonGame">
        <header className="topbar">
          <span className="turnBadge">{index + 1} / {questions.length}</span>
          <span className="modeBadge">답이 적힌 풍선을 터뜨려요</span>
          <span className="timeBadge"><button className="exit" onClick={onExit}>처음으로</button></span>
        </header>

        <div className="balloonProblem">
          <ProblemView problem={question.problem} />
          <div className="balloonHint" role="status">
            {wrong ? <ShiftTable problem={solved ? question.problem : hideAnswer(question.problem)} /> : solved && <b>정답!</b>}
          </div>
        </div>

        <div className="sky">
          {question.choices.map((value, i) => (
            <button
              key={`${round}-${index}-${value}`}
              className={`balloon ${popped.includes(value) ? 'popped' : ''} ${solved && value !== answer ? 'away' : ''}`}
              style={{ '--c': COLORS[i], '--t': `${setup.seconds}s`, '--d': `${DELAYS[i] * setup.seconds}s`, left: `${i * 25}%` } as CSSProperties}
              onPointerDown={() => pop(value)}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') pop(value) }}
            >
              <span className="skin">{value}</span>
              <span className="string" />
            </button>
          ))}
        </div>
      </div>
    </main>
  )
}

/** 틀린 뒤 힌트: 몇으로 나누는지까지만 보여 주고 마지막 답은 가린다 */
function hideAnswer(p: Problem): Problem {
  return { ...p, shifts: p.shifts?.map((s, i, all) => (i === all.length - 1 ? { ...s, to: '?' } : s)) }
}
