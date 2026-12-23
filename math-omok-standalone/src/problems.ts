/** 자연수·소수는 text 그대로, 분수는 w(자연수 부분, 0이면 진분수) n/d */
export type Frac = { w: number; n: number; d: number }
export type Term = { text: string } | Frac
export type Topic = 'basic' | 'frac' | 'addsub' | 'dec'

/** 자연수 곱셈에서 소수 곱셈으로 가는 한 줄: from ÷ by = to */
export type Shift = { from: string; by: number; to: string }

export type Problem = {
  left: Term
  op: '×' | '÷' | '+' | '−'
  right: Term
  answer: Term
  /** 문제 위에 먼저 보여 주는 자연수 곱셈식 */
  given?: string
  /** 틀렸을 때 보여 주는 풀이 */
  shifts?: Shift[]
  fracSteps?: Term[][]
  /** 분모가 다른 덧셈·뺄셈에서 두 분수를 통분한 것 */
  common?: [Frac, Frac]
}

export type Input = { num: string; w: string; n: string; d: string }
export const EMPTY_INPUT: Input = { num: '', w: '', n: '', d: '' }
export type Grade = 'right' | 'wrong' | 'incomplete' | 'reduce' | 'mixed'

export const TOPICS: { key: Topic; label: string; stages: { label: string; seconds: number }[] }[] = [
  {
    key: 'dec',
    label: '소수의 곱셈',
    stages: [
      { label: '1단계  2×7=14 → 0.2×0.7', seconds: 30 },
      { label: '2단계  2.5×3.4', seconds: 0 },
    ],
  },
  {
    key: 'frac',
    label: '분수의 곱셈',
    stages: [
      { label: '1단계  진분수 × 자연수', seconds: 60 },
      { label: '2단계  진분수 × 진분수', seconds: 60 },
      { label: '3단계  대분수의 곱셈', seconds: 0 },
    ],
  },
  {
    key: 'addsub',
    label: '분수의 덧셈·뺄셈',
    stages: [
      { label: '덧셈·뺄셈 섞기', seconds: 0 },
      { label: '덧셈만', seconds: 0 },
      { label: '뺄셈만', seconds: 0 },
    ],
  },
  {
    key: 'basic',
    label: '곱셈·나눗셈',
    stages: [
      { label: '1단계  구구단', seconds: 20 },
      { label: '2단계  두 자리 수', seconds: 20 },
    ],
  },
]

const randInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min
const pick = <T,>(arr: T[]): T => arr[randInt(0, arr.length - 1)]
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)

export const isFrac = (t: Term): t is Frac => 'd' in t
/** 답을 견주거나 key로 쓸 때의 글자. 예: '0.14', '2 1/3' */
export const termKey = (t: Term) => (isFrac(t) ? `${t.w ? `${t.w} ` : ''}${t.n}/${t.d}` : t.text)
const num = (n: number): Term => ({ text: String(n) })

/* ── 소수 ── */

/** 자연수 m의 소수점을 왼쪽으로 places칸 옮긴 문자열. 부동소수점 계산을 쓰지 않는다. 예: (24, 2) → '0.24' */
export function shiftPoint(m: number, places: number, keepZeros = false) {
  if (places === 0) return String(m)
  const s = String(m).padStart(places + 1, '0')
  const text = `${s.slice(0, -places)}.${s.slice(-places)}`
  return keepZeros ? text : text.replace(/\.?0+$/, '')
}

function decimalProblem(a: number, i: number, b: number, j: number, withGiven: boolean): Problem {
  const product = a * b
  const kept = shiftPoint(product, i + j, true)
  const answer = shiftPoint(product, i + j)
  return {
    left: { text: shiftPoint(a, i) },
    op: '×',
    right: { text: shiftPoint(b, j) },
    answer: { text: answer },
    given: withGiven ? `${a} × ${b} = ${product}` : undefined,
    shifts: [
      { from: String(a), by: 10 ** i, to: shiftPoint(a, i) },
      { from: String(b), by: 10 ** j, to: shiftPoint(b, j) },
      { from: String(product), by: 10 ** (i + j), to: kept === answer ? kept : `${kept} = ${answer}` },
    ],
  }
}

/** 1단계에 나오는 수. 풍선 게임도 같은 수를 쓴다. */
type DecimalSeed = { a: number; i: number; b: number; j: number }

function decimalSeed(): DecimalSeed {
  // 30 × 8 = 240 → 3 × 0.08 처럼 몇십이 들어간 식은 세 번에 한 번
  const tens = Math.random() < 1 / 3
  const a = randInt(2, 9) * (tens ? 10 : 1)
  const b = randInt(2, 9)
  const [i, j] = tens
    ? pick([[1, 1], [1, 2]])
    : pick([[0, 1], [0, 2], [1, 1], [1, 1], [1, 2], [2, 1]])
  return Math.random() < 0.5 ? { a, i, b, j } : { a: b, i: j, b: a, j: i }
}

function decimalDirect(): Problem {
  const oneDecimal = () => {
    let n = 0
    while (n % 10 === 0) n = randInt(11, 99)
    return n
  }
  return decimalProblem(oneDecimal(), 1, oneDecimal(), 1, false)
}

export type BalloonQuestion = { problem: Problem; choices: Term[] }

function shuffle<T>(items: T[]): T[] {
  const list = [...items]
  for (let k = list.length - 1; k > 0; k -= 1) {
    const other = randInt(0, k)
    ;[list[k], list[other]] = [list[other], list[k]]
  }
  return list
}

/** 풍선 보기 5개: 숫자는 같고 소수점 자리만 다르다 (14, 1.4, 0.14, 0.014, 0.0014). 정답은 늘 가운데 셋 중 하나다. */
function decimalQuestion(): BalloonQuestion {
  const { a, i, b, j } = decimalSeed()
  const choices = [0, 1, 2, 3, 4].map(places => ({ text: shiftPoint(a * b, places) }))
  return { problem: decimalProblem(a, i, b, j, true), choices: shuffle(choices) }
}

/* ── 분수 (답은 기약분수, 1보다 크면 대분수) ── */

function properFrac(maxDen: number, w = 0): Frac {
  for (;;) {
    const d = randInt(2, maxDen)
    const n = randInt(1, d - 1)
    if (gcd(n, d) === 1) return { w, n, d }
  }
}

function fracAnswer(n: number, d: number): Term {
  const g = gcd(n, d)
  const rd = d / g
  const rn = n / g
  return rd === 1 ? num(rn) : { w: Math.floor(rn / rd), n: rn % rd, d: rd }
}

const toImproper = (t: Term): { n: number; d: number } =>
  isFrac(t) ? { n: t.w * t.d + t.n, d: t.d } : { n: Number(t.text), d: 1 }

function fracProblem(left: Term, right: Term): Problem {
  const a = toImproper(left)
  const b = toImproper(right)
  const plain = (f: { n: number; d: number }): Term => (f.d === 1 ? num(f.n) : { w: 0, ...f })
  const n = a.n * b.n
  const d = a.d * b.d
  const answer = fracAnswer(n, d)
  const steps: Term[][] = []
  if ((isFrac(left) && left.w) || (isFrac(right) && right.w)) steps.push([plain(a), plain(b)])
  steps.push([{ w: 0, n, d }])
  const g = gcd(n, d)
  if (g > 1) steps.push([plain({ n: n / g, d: d / g })])
  if (n > d && isFrac(answer)) steps.push([answer])
  return { left, op: '×', right, answer, fracSteps: steps }
}

function fracByStage(stage: number): Problem {
  const swap = Math.random() < 0.5
  if (stage === 1) return fracProblem(properFrac(9), properFrac(9))
  const wide = stage === 2
  const first = wide ? properFrac(6, randInt(1, 3)) : properFrac(9)
  const second = wide && Math.random() < 1 / 3 ? properFrac(5, randInt(1, 2)) : num(randInt(2, wide ? 5 : 6))
  return swap ? fracProblem(second, first) : fracProblem(first, second)
}

/* ── 분수의 덧셈·뺄셈 (분모 같음·다름, 진분수·대분수를 섞는다) ── */

/** 두 분수는 저마다 반반으로 진분수나 대분수가 된다. 분모도 반반으로 같거나 다르고, 다르면 통분한 분모가 36 이하다. */
function addSubPair(): [Frac, Frac] {
  const sameDen = Math.random() < 0.5
  const whole = () => (Math.random() < 0.5 ? 0 : randInt(1, 4))
  if (sameDen) {
    const d = randInt(3, 10)
    return [{ w: whole(), n: randInt(1, d - 1), d }, { w: whole(), n: randInt(1, d - 1), d }]
  }
  for (;;) {
    const a = properFrac(10, whole())
    const b = properFrac(10, whole())
    if (a.d !== b.d && (a.d * b.d) / gcd(a.d, b.d) <= 36) return [a, b]
  }
}

function addSubProblem(op: '+' | '−'): Problem {
  let [left, right] = addSubPair()
  if (op === '−') {
    const diff = (left.w * left.d + left.n) * right.d - (right.w * right.d + right.n) * left.d
    if (diff < 0) [left, right] = [right, left]
  }
  const d = (left.d * right.d) / gcd(left.d, right.d)
  const a: Frac = { w: left.w, n: (left.n * d) / left.d, d }
  const b: Frac = { w: right.w, n: (right.n * d) / right.d, d }
  const steps: Term[][] = []
  if (left.d !== right.d) steps.push([a, b])

  let sum: Frac
  if (op === '+') {
    sum = { w: a.w + b.w, n: a.n + b.n, d }
    steps.push([sum])
    if (sum.n > d) { // 받아올림
      sum = { w: sum.w + 1, n: sum.n - d, d }
      steps.push([sum])
    }
  } else {
    const from = a.n < b.n ? { w: a.w - 1, n: a.n + d, d } : a // 받아내림
    if (from !== a) steps.push([from, b])
    sum = { w: from.w - b.w, n: from.n - b.n, d }
    steps.push([sum])
  }
  const answer = fracAnswer(sum.w * d + sum.n, d)
  if (gcd(sum.n, d) > 1) steps.push([answer])
  return { left, op, right, answer, fracSteps: steps, common: left.d !== right.d ? [a, b] : undefined }
}

/** 풍선 보기 5개: 정답 하나와, 학생이 자주 하는 실수로 나온 답 넷 */
function addSubQuestion(problem: Problem): BalloonQuestion {
  const { left, right, answer, op } = problem
  if (!isFrac(left) || !isFrac(right) || !isFrac(answer)) throw new Error('분수 문제가 아닙니다.')
  const [a, b] = problem.common ?? [left, right]
  const d = a.d
  const value = toImproper(answer)
  const target = (value.n * d) / value.d // 정답을 분모 d로 쓴 분자
  const bigger = Math.max(left.d, right.d)
  const mistakes = op === '+'
    ? [
        fracAnswer((left.w + right.w) * (left.d + right.d) + left.n + right.n, left.d + right.d), // 분모끼리 더함
        fracAnswer((left.w + right.w) * bigger + left.n + right.n, bigger), // 통분하지 않고 분자끼리 더함
        fracAnswer(target - d, d), // 받아올림을 빠뜨림
      ]
    : [
        fracAnswer((left.w - right.w) * bigger + Math.abs(left.n - right.n), bigger), // 통분하지 않고 분자끼리 뺌
        fracAnswer((a.w - b.w) * d + Math.abs(a.n - b.n), d), // 큰 분자에서 작은 분자를 뺌
        fracAnswer(target + d, d), // 받아내림하고 자연수를 줄이지 않음
      ]
  const near = [1, -1, 2, -2].map(k => fracAnswer(target + k, d))
  const far = [d + 1, d - 1, d, 2 * d, 2 * d + 1, 2 * d - 1].map(k => fracAnswer(target + k, d))

  const choices: Term[] = [answer]
  const used = new Set([termKey(answer)])
  for (const t of [...shuffle(mistakes), ...shuffle(near), ...far]) {
    if (choices.length === 5) break
    if (!isFrac(t) || t.w < 0 || t.n <= 0 || used.has(termKey(t))) continue
    used.add(termKey(t))
    choices.push(t)
  }
  return { problem, choices: shuffle(choices) }
}

export function balloonQuestion(topic: BalloonTopic, stage: number): BalloonQuestion {
  return topic === 'dec' ? decimalQuestion() : addSubQuestion(generateProblem('addsub', stage))
}

export type BalloonTopic = 'dec' | 'addsub'

/* ── 곱셈·나눗셈 (원래 있던 문제) ── */

function basicProblem(stage: number): Problem {
  if (stage === 0) {
    const a = randInt(2, 9)
    const b = randInt(2, 9)
    if (Math.random() < 0.5) return { left: num(a), op: '×', right: num(b), answer: num(a * b) }
    return { left: num(a * b), op: '÷', right: num(a), answer: num(b) }
  }
  if (Math.random() < 0.5) {
    const a = randInt(10, 99)
    const b = randInt(2, 9)
    return { left: num(a), op: '×', right: num(b), answer: num(a * b) }
  }
  // 두 자리 수 ÷ 한 자리 수, 나머지 없음
  for (;;) {
    const dividend = randInt(10, 99)
    const divisor = randInt(2, 9)
    if (dividend % divisor === 0) return { left: num(dividend), op: '÷', right: num(divisor), answer: num(dividend / divisor) }
  }
}

/** stage는 0부터 (화면의 1단계 = 0) */
export function generateProblem(topic: Topic, stage: number): Problem {
  if (topic === 'basic') return basicProblem(stage)
  if (topic === 'dec') {
    if (stage === 1) return decimalDirect()
    const { a, i, b, j } = decimalSeed()
    return decimalProblem(a, i, b, j, true)
  }
  for (;;) {
    const p = topic === 'frac' ? fracByStage(stage) : addSubProblem(stage === 0 ? pick(['+', '−']) : stage === 1 ? '+' : '−')
    if (isFrac(p.answer)) return p // 답이 자연수로 떨어지는 문제는 내지 않는다
  }
}

/* ── 채점 ── */

export function gradeAnswer(problem: Problem, input: Input): Grade {
  const { answer } = problem
  if (!isFrac(answer)) {
    const text = input.num
    if (!/\d/.test(text)) return 'incomplete'
    return Number(text) === Number(answer.text) ? 'right' : 'wrong' // 0.10과 0.1은 같은 답
  }

  if (!input.n && !input.d) return input.w ? 'wrong' : 'incomplete'
  if (!input.n || !Number(input.d)) return 'incomplete'
  const w = Number(input.w)
  const n = Number(input.n)
  const d = Number(input.d)
  const target = toImproper(answer)
  if ((w * d + n) * target.d !== target.n * d) return 'wrong'
  if (gcd(n, d) > 1) return 'reduce'
  return w > 0 && n > d ? 'mixed' : 'right' // 가분수(7/6)도 대분수(1 1/6)도 정답
}
