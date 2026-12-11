import { useEffect, useMemo, useState } from 'react'
import { loadData, saveData, clearData } from './lib/data'
import { makeOrder, newCupInput, sourcePool } from './lib/order'
import { loadSettings, saveSettings, difficultyOf, sourceOf } from './lib/settings'
import { gradeOrder } from './lib/grade'
import { renameIngredient } from './lib/edit'
import { loadChecks, saveChecks, resetChecks } from './lib/checks'
import DataScreen from './components/DataScreen'
import QuizCard from './components/QuizCard'
import ResultView from './components/ResultView'
import RangeScreen from './components/RangeScreen'
import RecipeBook from './components/RecipeBook'

export default function App() {
  const [data, setData] = useState(() => loadData())
  const [showData, setShowData] = useState(false)
  const [settings, setSettings] = useState(() => loadSettings())
  const [showRange, setShowRange] = useState(false)
  const [showBook, setShowBook] = useState(false)
  const [order, setOrder] = useState(null)
  const [inputs, setInputs] = useState([])
  const [checks, setChecks] = useState(() => loadChecks(loadData()))
  const [active, setActive] = useState(0)
  const [result, setResult] = useState(null)
  const [tally, setTally] = useState({ total: 0, ok: 0 }) // 이번에 푼 기록 (새로고침하면 초기화)
  const [counted, setCounted] = useState(false)

  const menusById = useMemo(() => Object.fromEntries((data?.menus || []).map((m) => [m.id, m])), [data])

  function startOrder(d = data, s = settings) {
    const o = makeOrder(d, s, order?.cups[0].menuId)
    setOrder(o)
    setInputs(o.cups.map(() => newCupInput()))
    setActive(0)
    setResult(null)
    setCounted(false)
    window.scrollTo(0, 0)
  }

  useEffect(() => {
    if (data && !order) startOrder(data)
  }, [data]) // eslint-disable-line react-hooks/exhaustive-deps

  function handleLoad(d, source) {
    saveData(d, source)
    const next = { ...d, _source: source }
    setData(next)
    setChecks(loadChecks(next))
    setShowData(false)
    startOrder(next)
  }

  // 앱 안에서 레시피·재료를 고쳤을 때: 저장하고, 지금 주문에 없어진 메뉴가 있으면 새 주문
  function handleEdit(next) {
    const source = data?._source === 'demo' ? 'demo' : 'edited'
    saveData(next, source)
    const d = { ...next, _source: source }
    setData(d)
    if (order && order.cups.some((c) => !d.menus.some((m) => m.id === c.menuId))) startOrder(d)
  }

  // 재료 이름 변경: 레시피 전체 + 이 기기의 체크 재료 설정까지 같이 바꿈
  function handleRename(from, to) {
    const res = renameIngredient(data, from, to)
    if (res.error) return res.error
    handleEdit(res.data)
    const swap = (set) => new Set([...set].map((x) => (x === from ? to.trim() : x)))
    const next = { check: swap(checks.check), blend: swap(checks.blend) }
    saveChecks(next)
    setChecks(next)
    return null
  }

  function handleClear() {
    clearData()
    setData(null)
    setOrder(null)
    setShowData(false)
  }

  if (!data || showData) {
    return (
      <DataScreen
        current={data}
        onLoad={handleLoad}
        onClear={handleClear}
        onBack={data ? () => setShowData(false) : null}
      />
    )
  }
  if (showBook) {
    return (
      <RecipeBook
        data={data}
        checks={checks}
        onChecksChange={(next) => {
          saveChecks(next)
          setChecks(next)
        }}
        onChecksReset={() => {
          resetChecks()
          setChecks(loadChecks(data))
        }}
        onDataChange={handleEdit}
        onRename={handleRename}
        onBack={() => setShowBook(false)}
      />
    )
  }
  if (showRange) {
    return (
      <RangeScreen
        data={data}
        settings={settings}
        onBack={() => setShowRange(false)}
        onSave={(s) => {
          saveSettings(s)
          setSettings(s)
          setShowRange(false)
          startOrder(data, s)
        }}
      />
    )
  }
  if (!order) return null

  const updateCup = (i, patch) => setInputs((prev) => prev.map((c, j) => (j === i ? { ...c, ...patch } : c)))

  return (
    <div className="app quiz-screen">
      <header className="topbar">
        <h1>레시피 연습</h1>
        <div className="topbar-links">
          <button className="link" onClick={() => setShowBook(true)}>
            레시피북
          </button>
          <button className="link" onClick={() => setShowRange(true)}>
            출제 범위
          </button>
          <button className="link" onClick={() => setShowData(true)}>
            데이터
          </button>
        </div>
      </header>

      {sourceOf(settings) !== 'all' && (
        <p className="tally mode-line">
          {sourcePool(data, settings).menus.length
            ? `${sourcePool(data, settings).label} ${sourcePool(data, settings).menus.length}개에서 출제 중`
            : `${sourcePool(data, settings).label}에 메뉴가 없어서 전체에서 출제 중`}
        </p>
      )}
      {tally.total > 0 && (
        <p className="tally">
          이번에 {tally.total}잔 중 <strong>{tally.ok}잔</strong> 정답
        </p>
      )}

      {result ? (
        <ResultView result={result} onRetry={() => setResult(null)} onNext={() => startOrder()} />
      ) : (
        <>
          <QuizCard
            data={data}
            checks={checks}
            menu={menusById[order.cups[0].menuId]}
            cup={order.cups[0]}
            candidates={order.candidates}
            difficulty={difficultyOf(settings)}
            input={inputs[0]}
            onChange={(patch) => updateCup(0, patch)}
            onDifficulty={(v) => {
              const s = { ...settings, difficulty: v }
              saveSettings(s)
              setSettings(s)
            }}
          />
          <div className="actions">
            <button
              className="primary"
              disabled={!inputs[0]?.rows.length}
              onClick={() => {
                const r = gradeOrder(order, inputs, menusById, checks)
                setResult(r)
                if (!counted) {
                  setTally((t) => ({ total: t.total + 1, ok: t.ok + (r.cups[0].ok ? 1 : 0) }))
                  setCounted(true)
                }
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
            >
              채점하기
            </button>
            <button className="secondary" onClick={() => startOrder()}>
              다른 메뉴
            </button>
          </div>
        </>
      )}
    </div>
  )
}
