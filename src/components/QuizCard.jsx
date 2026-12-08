import { useMemo, useState } from 'react'
import { unitFor } from '../lib/data'
import { newRow, sizeLabel } from '../lib/order'
import { isCheckRow } from '../lib/checks'
import { matchName } from '../lib/hangul'
import Stepper from './Stepper'

const STEP_UNITS = new Set(['shot', 'pump', 'ea', '줄기'])

// 문제 한 잔: 재료 칩을 눌러 고르고, 고른 재료에 양을 넣음
export default function QuizCard({ data, checks, menu, cup, candidates, difficulty, input, onChange, onDifficulty }) {
  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const rows = input.rows
  const chosen = new Set(rows.map((r) => r.ingredient))
  const allNames = useMemo(() => data.ingredients.map((i) => i.name).sort((a, b) => a.localeCompare(b, 'ko')), [data])

  const setRows = (next) => onChange({ rows: next })
  const setRow = (key, patch) => setRows(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  const toggle = (name) => setRows(chosen.has(name) ? rows.filter((r) => r.ingredient !== name) : [...rows, newRow(name)])
  const addAgain = (r) => {
    const i = rows.findIndex((x) => x.key === r.key)
    setRows([...rows.slice(0, i + 1), newRow(r.ingredient), ...rows.slice(i + 1)])
  }

  const showSearch = difficulty === 'hard' || searchOpen
  const results = query.trim() ? allNames.filter((n) => matchName(n, query)).slice(0, 18) : []

  const Chip = ({ name }) => (
    <button type="button" className={`pick ${chosen.has(name) ? 'is-on' : ''}`} aria-pressed={chosen.has(name)} onClick={() => toggle(name)}>
      {name}
    </button>
  )

  return (
    <section className="quiz-card" aria-label="문제">
      <div className="quiz-head">
        <span className={`temp temp-${menu.temp === 'HOT' ? 'hot' : 'ice'}`}>{menu.temp}</span>
        <h2>{menu.name}</h2>
        <span className="size-pill big">{sizeLabel(cup.size)}</span>
      </div>

      <div className="quiz-mode" role="radiogroup" aria-label="난이도">
        {[['easy', '쉬움'], ['hard', '어려움']].map(([v, label]) => (
          <button key={v} role="radio" aria-checked={difficulty === v} className={`seg ${difficulty === v ? 'is-on' : ''}`} onClick={() => onDifficulty(v)}>
            {label}
          </button>
        ))}
      </div>

      {difficulty === 'easy' && (
        <div className="picks" aria-label="재료 후보">
          {candidates.map((n) => (
            <Chip key={n} name={n} />
          ))}
        </div>
      )}

      {difficulty === 'easy' && !searchOpen && (
        <button type="button" className="link more-link" onClick={() => setSearchOpen(true)}>
          후보에 없나요? 전체 재료에서 찾기
        </button>
      )}

      {showSearch && (
        <div className="search-box">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="재료 검색 (초성도 돼요: ㅅㅌㅇㅇ)"
            aria-label="재료 검색"
          />
          {query.trim() && (
            <div className="picks">
              {results.map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`pick ${chosen.has(n) ? 'is-on' : ''}`}
                  aria-pressed={chosen.has(n)}
                  onClick={() => {
                    toggle(n)
                    setQuery('')
                  }}
                >
                  {n}
                </button>
              ))}
              {!results.length && <span className="hint">없는 재료예요</span>}
            </div>
          )}
        </div>
      )}

      <h3 className="chosen-h">
        넣을 재료 <span className="muted">{rows.length}</span>
      </h3>
      {!rows.length && <p className="hint chosen-empty">위에서 재료를 눌러 골라주세요.</p>}
      <ul className="chosen">
        {rows.map((r) => {
          const unit = unitFor(data, r.ingredient, menu)
          const check = isCheckRow(r.ingredient, menu, checks) || unit === '-'
          return (
            <li key={r.key} className="chosen-row">
              <span className="chosen-name">{r.ingredient}</span>
              <div className="chosen-input">
                {check ? (
                  <span className="put-tag">넣음</span>
                ) : unit === 'T/t' ? (
                  <>
                    <Stepper label={`${r.ingredient} 큰술`} unit="T" value={r.T} onChange={(v) => setRow(r.key, { T: v })} />
                    <Stepper label={`${r.ingredient} 작은술`} unit="t" value={r.t} onChange={(v) => setRow(r.key, { t: v })} />
                  </>
                ) : STEP_UNITS.has(unit) ? (
                  <Stepper label={r.ingredient} unit={unit} value={r.amount} onChange={(v) => setRow(r.key, { amount: v })} />
                ) : (
                  <label className="g-input">
                    <input
                      inputMode="decimal"
                      aria-label={`${r.ingredient} 양`}
                      placeholder="양"
                      value={r.amount}
                      onChange={(e) => setRow(r.key, { amount: e.target.value.replace(/[^0-9.]/g, '') })}
                    />
                    <span className="unit">{unit}</span>
                  </label>
                )}
              </div>
              <div className="chosen-tools">
                <button type="button" aria-label={`${r.ingredient} 한 번 더 넣기`} title="같은 재료 한 번 더" onClick={() => addAgain(r)}>
                  ⧉
                </button>
                <button type="button" className="danger" aria-label={`${r.ingredient} 빼기`} onClick={() => setRows(rows.filter((x) => x.key !== r.key))}>
                  ×
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
