import type { Problem, Term } from './problems'
import { isFrac } from './problems'

export function TermView({ term }: { term: Term }) {
  if (!isFrac(term)) return <span>{term.text}</span>
  return (
    <span className="mixed">
      {term.w > 0 && <span>{term.w}</span>}
      <span className="frac"><span>{term.n}</span><span>{term.d}</span></span>
    </span>
  )
}

export function ProblemView({ problem }: { problem: Problem }) {
  return (
    <div className="problemText">
      {problem.given && <div className="given">{problem.given}</div>}
      <div className="expr">
        <TermView term={problem.left} /> {problem.op} <TermView term={problem.right} /> = ?
      </div>
    </div>
  )
}

/** 틀렸을 때 보여 주는 정답과 풀이 */
export function Solution({ problem }: { problem: Problem }) {
  return (
    <div className="solution">
      <div className="expr">
        <TermView term={problem.left} /> {problem.op} <TermView term={problem.right} /> = <b><TermView term={problem.answer} /></b>
      </div>
      {problem.shifts && <ShiftTable problem={problem} />}
      {problem.fracSteps && (
        <div className="fracSteps">
          {problem.fracSteps.map((terms, i) => (
            <span key={i}>
              {' = '}
              {terms.map((t, k) => <span key={k}>{k > 0 && ` ${problem.op} `}<TermView term={t} /></span>)}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

export function ShiftTable({ problem }: { problem: Problem }) {
  return (
    <table className="shifts">
      <tbody>
        {problem.shifts?.map((s, i) => (
          <tr key={i}>
            <td>{s.from}</td>
            <td className="by">{s.by === 1 ? '그대로 →' : `÷ ${s.by} →`}</td>
            <td>{s.to}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
