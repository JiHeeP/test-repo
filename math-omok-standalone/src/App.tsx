import { useState } from 'react'
import './App.css'
import Balloon from './Balloon'
import type { BalloonSetup } from './Balloon'
import Omok from './Omok'
import type { OmokSetup } from './Omok'
import { TOPICS } from './problems'

const DEFAULT_OMOK: OmokSetup = { rule: 'four', mode: 'pvc', aiRate: 0.6, topic: 'dec', stage: 0, timeLimit: 30 }
const DEFAULT_BALLOON: BalloonSetup = { topic: 'dec', stage: 0, seconds: 60, hint: true }

const ADD_SUB_STAGES = (TOPICS.find(t => t.key === 'addsub')?.stages ?? []).map((s, i): [number, string] => [i, s.label])

type ChoiceProps<T> = { title: string; value: T; options: [T, string][]; onChange: (v: T) => void }

function Choice<T extends string | number>({ title, value, options, onChange }: ChoiceProps<T>) {
  return (
    <div className="choice">
      <h3>{title}</h3>
      <div className="row">
        {options.map(([v, text]) => (
          <button key={v} aria-pressed={v === value} className={v === value ? 'active' : ''} onClick={() => onChange(v)}>{text}</button>
        ))}
      </div>
    </div>
  )
}

export default function App() {
  const [playing, setPlaying] = useState(false)
  const [game, setGame] = useState<'omok' | 'balloon'>('omok')
  const [omok, setOmok] = useState(DEFAULT_OMOK)
  const [balloon, setBalloon] = useState(DEFAULT_BALLOON)

  const exit = () => setPlaying(false)
  if (playing && game === 'omok') return <Omok setup={omok} onExit={exit} />
  if (playing) return <Balloon setup={balloon} onExit={exit} />

  const change = (part: Partial<OmokSetup>) => setOmok(s => ({ ...s, ...part }))
  const topic = TOPICS.find(t => t.key === omok.topic) ?? TOPICS[0]

  return (
    <main className="container">
      <h1>수학 오목·풍선</h1>
      <p className="sub">{game === 'omok' ? '칸 누르기 → 문제 풀기 → 맞으면 돌 놓기' : '문제 보기 → 답이 적힌 풍선에 화살 쏘기'}</p>

      <section className="card">
        <Choice title="게임" value={game} onChange={setGame} options={[['omok', '오목·사목'], ['balloon', '풍선 터뜨리기']]} />

        {game === 'omok' ? (
          <>
            <Choice title="판" value={omok.rule} onChange={rule => change({ rule })} options={[['four', '사목 (4개, 짧은 판)'], ['five', '오목 (5개, 긴 판)']]} />
            <Choice title="상대" value={omok.mode} onChange={mode => change({ mode })} options={[['pvp', '사람 vs 사람'], ['pvc', '사람 vs 컴퓨터']]} />
            {omok.mode === 'pvc' && (
              <Choice title="컴퓨터 실력" value={omok.aiRate} onChange={aiRate => change({ aiRate })} options={[[0.6, '쉬움'], [0.75, '보통'], [1, '어려움']]} />
            )}
            <Choice
              title="문제"
              value={omok.topic}
              onChange={key => change({ topic: key, stage: 0, timeLimit: TOPICS.find(t => t.key === key)?.stages[0].seconds })}
              options={TOPICS.map(t => [t.key, t.label])}
            />
            <Choice
              title={omok.topic === 'addsub' ? '종류' : '단계'}
              value={omok.stage}
              onChange={stage => change({ stage, timeLimit: topic.stages[stage].seconds })}
              options={topic.stages.map((s, i) => [i, s.label])}
            />
            <Choice title="제한 시간" value={omok.timeLimit} onChange={timeLimit => change({ timeLimit })} options={[10, 15, 20, 30, 60, 0].map(v => [v, v ? `${v}초` : '무제한'])} />
          </>
        ) : (
          <>
            <Choice
              title="문제"
              value={balloon.topic}
              onChange={key => setBalloon(b => ({ ...b, topic: key, stage: 0, seconds: key === 'dec' ? 60 : 90 }))}
              options={[['dec', '소수의 곱셈 (2×7=14 → 0.2×0.7)'], ['addsub', '분수의 덧셈·뺄셈']]}
            />
            {balloon.topic === 'addsub' && (
              <Choice title="종류" value={balloon.stage} onChange={stage => setBalloon(b => ({ ...b, stage }))} options={ADD_SUB_STAGES} />
            )}
            <Choice title="시간" value={balloon.seconds} onChange={seconds => setBalloon(b => ({ ...b, seconds }))} options={[[30, '30초'], [60, '60초'], [90, '90초'], [0, '무한']]} />
            <Choice title={balloon.topic === 'dec' ? '÷ 힌트' : '통분 힌트'} value={balloon.hint ? 1 : 0} onChange={v => setBalloon(b => ({ ...b, hint: v === 1 }))} options={[[1, '늘 보이기'], [0, '틀렸을 때만']]} />
          </>
        )}

        <button className="start" onClick={() => setPlaying(true)}>게임 시작</button>
      </section>
    </main>
  )
}
