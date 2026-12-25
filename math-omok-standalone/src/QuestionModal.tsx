import { useEffect, useState } from 'react'
import { ProblemView, Solution } from './MathView'
import type { Input, Problem } from './problems'
import { EMPTY_INPUT, gradeAnswer, isFrac } from './problems'

type Props = {
  problem: Problem
  /** 진분수 × 진분수처럼 답이 늘 1보다 작으면 자연수 칸을 숨긴다 */
  hideWhole: boolean
  timeLeft: number | null
  /** 틀렸거나 시간이 끝나 정답을 보여 주는 중 */
  failed: 'wrong' | 'timeout' | null
  onRight: () => void
  onWrong: () => void
  onCancel: () => void
  onContinue: () => void
}

const NOTICE = {
  incomplete: '답을 써 주세요.',
  reduce: '값은 맞았어요! 약분해서 다시 써 보세요.',
  mixed: '값은 맞았어요! 분수 부분을 1보다 작게 써 보세요.',
}

export default function QuestionModal({ problem, hideWhole, timeLeft, failed, onRight, onWrong, onCancel, onContinue }: Props) {
  const asFrac = isFrac(problem.answer)
  const isDecimal = !!problem.shifts
  const [input, setInput] = useState<Input>(EMPTY_INPUT)
  const [field, setField] = useState<keyof Input>(asFrac ? 'n' : 'num')
  const [notice, setNotice] = useState('')

  const press = (key: string) => {
    setNotice('')
    if (key === 'C') return setInput(EMPTY_INPUT)
    // 0 4/10 처럼 쓰지 않게, 분수 답의 칸은 0으로 시작할 수 없다 (10, 20의 0은 쓸 수 있다)
    if (asFrac && key === '0' && !input[field]) {
      return setNotice(field === 'w' ? '자연수가 없으면 0을 쓰지 않고 비워 둬요.' : '0으로 시작하는 수는 쓸 수 없어요.')
    }
    setInput(prev => {
      const value = prev[field]
      if (key === '⌫') return { ...prev, [field]: value.slice(0, -1) }
      if (key === '.' && value.includes('.')) return prev
      if (value.length >= (asFrac ? 3 : 8)) return prev
      return { ...prev, [field]: value + key }
    })
  }

  const submit = () => {
    const grade = gradeAnswer(problem, input)
    if (grade === 'right') return onRight()
    if (grade === 'wrong') return onWrong()
    setNotice(NOTICE[grade])
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') { e.preventDefault(); if (failed) onContinue(); else submit() }
      else if (failed) return
      else if (/^\d$/.test(e.key) || (e.key === '.' && isDecimal)) press(e.key)
      else if (e.key === 'Backspace') press('⌫')
      else if (asFrac && e.key === '/') { e.preventDefault(); setField('d') }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (failed) {
    return (
      <div className="questionModal">
        <div className="problemBox failed" role="dialog" aria-label="정답 확인">
          <div className="problemHead">{failed === 'wrong' ? '아쉬워요! 정답을 확인해요.' : '시간이 끝났어요. 정답을 확인해요.'}</div>
          <Solution problem={problem} />
          <button className="submit" onClick={onContinue}>확인</button>
        </div>
      </div>
    )
  }

  const box = (key: keyof Input, label: string) => (
    <button type="button" aria-label={label} className={`answerBox ${key} ${field === key ? 'on' : ''} ${input[key] ? '' : 'empty'}`} onClick={() => setField(key)}>
      {input[key]}
    </button>
  )

  return (
    <div className="questionModal">
      <div className="problemBox" role="dialog" aria-label="문제">
        <div className="problemSide">
          <div className="problemHead">{timeLeft === null ? '문제' : `남은 시간 ${timeLeft}초`}</div>
          <ProblemView problem={problem} />
          {asFrac ? (
            <div className="answerFrac">
              {!hideWhole && box('w', '자연수 부분')}
              <span className="fracBoxes">{box('n', '분자')}<i />{box('d', '분모')}</span>
            </div>
          ) : box('num', '답')}
          <p className={`notice ${notice ? 'alert' : ''}`} role="status">{notice || (!asFrac ? '' : hideWhole ? '칸을 누르고 숫자를 써요.' : '자연수가 없으면 앞 칸은 비워 둬요.')}</p>
        </div>
        <div className="padSide">
          <div className="keypad">
            {['7', '8', '9', '4', '5', '6', '1', '2', '3', isDecimal ? '.' : 'C', '0', '⌫'].map(k => (
              <button key={k} onClick={() => press(k)}>{k}</button>
            ))}
          </div>
          <div className="modalActions">
            <button className="submit" onClick={submit}>제출</button>
            <button onClick={onCancel}>다른 칸 고르기</button>
          </div>
        </div>
      </div>
    </div>
  )
}
