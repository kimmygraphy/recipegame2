// 쉬움 모드 후보 재료: 정답 재료 + 헷갈리기 쉬운 묶음 + 같은 카테고리 함정(정답 1개당 1개 정도)

export const CATEGORIES = ['샷·커피', '물·얼음', '우유·크림', '베이스', '시럽·소스', '파우더', '과일·가니쉬', '토핑', '아이스크림', '티백', '기타']

// 이름으로 카테고리 추정. 재료에 category가 저장돼 있으면 그걸 우선
const RULES = [
  ['물·얼음', /^(정수물|온수|얼음|탄산수)$/],
  ['샷·커피', /에스프레소|리스트레또|콜드브루/],
  ['티백', /티백|TWG|브렉퍼스트/],
  ['아이스크림', /아이스크림/],
  ['우유·크림', /^(우유|스팀 우유|우유 거품|오트밀크|오트밀크 거품|연유|생크림|휘핑크림)$|생크림/],
  ['파우더', /파우더/],
  ['토핑', /토핑|칩|오레오|크런치|나타드/],
  ['베이스', /베이스|농축|퓨레|주스|생강차|잼/],
  ['시럽·소스', /시럽|소스|꿀/],
  ['과일·가니쉬', /슬라이스|웨지|청포도|민트$|키위|바나나|오렌지|멜론|시나몬 스틱|로즈마리|레몬/],
]
export function categoryOf(ing) {
  if (ing?.category) return ing.category
  const name = typeof ing === 'string' ? ing : ing?.name || ''
  return RULES.find(([, re]) => re.test(name))?.[0] || '기타'
}

// 하나가 정답이면 나머지도 같이 보여주는 묶음 (실제로 자주 헷갈리는 것들)
export const CONFUSION_SETS = [
  ['정수물', '온수', '얼음'],
  ['에스프레소', '리스트레또', '디카페인 에스프레소'],
  ['우유', '스팀 우유', '우유 거품'],
  ['레몬 주스', '레몬 슬라이스', '레몬 웨지 (1/6)'],
  ['콜드브루 원액', '디카페인 콜드브루 원액'],
]

const shuffle = (a, rnd) => {
  const x = [...a]
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[x[i], x[j]] = [x[j], x[i]]
  }
  return x
}

export function buildCandidates(data, menu, rnd = Math.random) {
  const names = new Set(data.ingredients.map((i) => i.name))
  const answers = [...new Set(menu.items.map((i) => i.ingredient))]
  const pick = new Set(answers)
  let traps = 0

  for (const set of CONFUSION_SETS) {
    if (set.some((n) => pick.has(n))) {
      set.forEach((n) => {
        if (names.has(n) && !pick.has(n)) {
          pick.add(n)
          traps++
        }
      })
    }
  }

  const byCat = {}
  data.ingredients.forEach((i) => (byCat[categoryOf(i)] ||= []).push(i.name))
  const catOf = Object.fromEntries(data.ingredients.map((i) => [i.name, categoryOf(i)]))
  for (const a of shuffle(answers, rnd)) {
    if (traps >= answers.length) break
    const pool = (byCat[catOf[a]] || []).filter((n) => !pick.has(n))
    if (!pool.length) continue
    pick.add(pool[Math.floor(rnd() * pool.length)])
    traps++
  }
  return shuffle([...pick], rnd)
}
