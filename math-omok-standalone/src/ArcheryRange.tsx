import type { CSSProperties } from 'react'
import { useEffect, useRef, useState } from 'react'
import { TermView } from './MathView'
import type { Term } from './problems'
import { isFrac, termKey } from './problems'

type Body = { x: number; y: number; vx: number; vy: number }

type Props = {
  choices: Term[]
  answer: Term
  /** 틀린 뒤 정답 풍선을 가리켜 보여 준다 */
  revealed: boolean
  onHit: (value: Term) => void
}

const COLORS = ['#ff9aa2', '#ffd166', '#8fdc9b', '#c7a6f5', '#ffb37a']
const SPARKS = Array.from({ length: 10 }, (_, i) => {
  const angle = (i / 10) * Math.PI * 2
  return { '--x': `${Math.cos(angle) * 80}px`, '--y': `${Math.sin(angle) * 80}px` } as CSSProperties
})
/** 화살이 날아가는 시간(ms) */
const FLIGHT = 250
const SPEED = 55

/** 떠다니는 풍선과 활. 문제가 바뀌면 key를 바꿔 새로 만든다. */
export default function ArcheryRange({ choices, answer, revealed, onHit }: Props) {
  const range = useRef<HTMLDivElement>(null)
  const arrow = useRef<SVGSVGElement>(null)
  const bow = useRef<SVGSVGElement>(null)
  const nodes = useRef<(HTMLButtonElement | null)[]>([])
  const bodies = useRef<Body[]>([])
  const target = useRef<number | null>(null)
  const [popped, setPopped] = useState<Term | null>(null)

  useEffect(() => {
    const el = range.current
    if (!el) return
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame = 0
    let before = 0

    const step = (now: number) => {
      const dt = Math.min(0.05, before ? (now - before) / 1000 : 0)
      before = now
      const width = el.clientWidth
      const height = el.clientHeight
      const w = Math.max(62, Math.min(112, width * 0.17, height * 0.32))
      const h = w * 1.36
      el.style.setProperty('--w', `${w}px`)

      const list = bodies.current
      if (!list.length) {
        choices.forEach((_, i) => {
          const angle = Math.random() * Math.PI * 2
          list.push({
            x: ((i + 0.5) / choices.length) * width - w / 2,
            y: (i % 2 ? 0.55 : 0.05) * Math.max(0, height - h),
            vx: Math.cos(angle) * SPEED,
            vy: Math.sin(angle) * SPEED,
          })
        })
      }

      list.forEach((b, i) => {
        if (!still && target.current !== i) { b.x += b.vx * dt; b.y += b.vy * dt }
        if (b.x < 0) { b.x = 0; b.vx = Math.abs(b.vx) }
        if (b.x > width - w) { b.x = width - w; b.vx = -Math.abs(b.vx) }
        if (b.y < 0) { b.y = 0; b.vy = Math.abs(b.vy) }
        if (b.y > height - h) { b.y = Math.max(0, height - h); b.vy = -Math.abs(b.vy) }
      })
      // 숫자가 가려지지 않게, 부딪친 풍선은 서로 밀어내고 튕긴다
      for (let i = 0; i < list.length; i += 1) {
        for (let k = i + 1; k < list.length; k += 1) {
          const a = list[i]
          const b = list[k]
          const dx = b.x - a.x
          const dy = b.y - a.y
          const dist = Math.hypot(dx, dy) || 1
          const gap = w * 1.12 - dist
          if (gap <= 0) continue
          const nx = dx / dist
          const ny = dy / dist
          a.x -= (nx * gap) / 2; a.y -= (ny * gap) / 2
          b.x += (nx * gap) / 2; b.y += (ny * gap) / 2
          const approach = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny
          if (approach > 0) {
            a.vx -= approach * nx; a.vy -= approach * ny
            b.vx += approach * nx; b.vy += approach * ny
          }
        }
      }
      list.forEach((b, i) => {
        const node = nodes.current[i]
        if (node) node.style.transform = `translate(${b.x}px, ${b.y}px)`
      })
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [choices])

  const shoot = (i: number) => {
    const el = range.current
    const node = nodes.current[i]
    const body = bodies.current[i]
    if (target.current !== null || !el || !node || !body) return
    target.current = i
    const from = { x: el.clientWidth / 2, y: el.clientHeight }
    const to = { x: body.x + node.offsetWidth / 2, y: body.y + node.offsetWidth * 0.57 }
    const turn = Math.atan2(to.x - from.x, from.y - to.y)
    if (bow.current) bow.current.style.transform = `rotate(${turn}rad)`
    const at = (p: { x: number; y: number }) => `translate(${p.x}px, ${p.y + 46}px) rotate(${turn}rad)`
    arrow.current?.animate([{ transform: at(from), opacity: 1 }, { transform: at(to), opacity: 1 }], { duration: FLIGHT, easing: 'ease-in' })
    setTimeout(() => {
      setPopped(choices[i])
      onHit(choices[i])
    }, FLIGHT)
  }

  return (
    <div className="range" ref={range}>
      {choices.map((value, i) => (
        <button
          key={termKey(value)}
          ref={node => { nodes.current[i] = node }}
          className={`floater ${popped === value ? 'popped' : ''} ${revealed ? (termKey(value) === termKey(answer) ? 'answer' : 'faded') : ''}`}
          style={{ '--c': COLORS[i], transform: 'translate(-300px, 0)' } as CSSProperties}
          onPointerDown={() => shoot(i)}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') shoot(i) }}
        >
          <span className={`skin ${termKey(value).length > 5 && !isFrac(value) ? 'long' : ''}`}><TermView term={value} /></span>
          {popped === value && SPARKS.map((style, k) => <i key={k} className="spark" style={style} />)}
        </button>
      ))}
      <svg ref={arrow} className="arrow" style={{ opacity: 0 }} viewBox="0 0 12 46" aria-hidden="true">
        <path d="M6 10V42" stroke="#8b4513" strokeWidth="3" />
        <path d="M6 0L12 12H0Z" fill="#455a64" />
        <path d="M6 34L1 40V46L6 41L11 46V40Z" fill="#c62828" />
      </svg>
      <svg ref={bow} className="bow" viewBox="0 0 120 50" aria-hidden="true">
        <path d="M6 44Q60 -22 114 44" fill="none" stroke="#8b4513" strokeWidth="6" strokeLinecap="round" />
        <path d="M6 44H114" stroke="#455a64" strokeWidth="2" />
      </svg>
    </div>
  )
}
