import { useState } from 'react'
import { WEIGHTS, SIZE_MODES, groupOf, groupsOf, weightOf, sizeModeOf, sourceOf } from '../lib/settings'
import { favoriteMenus } from '../lib/order'
import { MAX_LISTS, loadLists, saveLists, createList, updateList, deleteList, toggleInList, listMenus } from '../lib/lists'

const LABEL = { 0: '끄기', 1: '×1', 2: '×2', 3: '×3' }

export default function RangeScreen({ data, settings, onSave, onBack }) {
  const groups = groupsOf(data)
  const [weights, setWeights] = useState(() => Object.fromEntries(groups.map((g) => [g, weightOf(settings, g)])))
  const counts = {}
  data.menus.forEach((m) => (counts[groupOf(m)] = (counts[groupOf(m)] || 0) + 1))
  const [sizeMode, setSizeMode] = useState(() => sizeModeOf(settings).id)
  const [source, setSource] = useState(() => sourceOf(settings))
  const favs = favoriteMenus(data)
  const [lists, setListsState] = useState(() => loadLists())
  const setLists = (next) => {
    setListsState(next)
    saveLists(next)
  }
  const current = source.startsWith('list:') ? lists.find((l) => 'list:' + l.id === source) : null
  const poolMenus = listMenus(data, current)
  const total = groups.reduce((s, g) => s + weights[g], 0)
  const set = (g, w) => setWeights((prev) => ({ ...prev, [g]: w }))

  return (
    <div className="app range-screen">
      <header className="topbar">
        <h1>출제 범위</h1>
        <button className="link" onClick={onBack}>
          돌아가기
        </button>
      </header>


      <fieldset className="packaging range-group">
        <legend>
          출제 대상
          <span className="range-meta">
            {source === 'all'
              ? '아래 그룹별 설정대로 전체 메뉴에서 나와요.'
              : source === 'fav'
                ? favs.length
                  ? `즐겨찾기한 ${favs.length}개 메뉴에서만 나와요.`
                  : '아직 즐겨찾기한 메뉴가 없어요. 레시피북에서 ☆를 눌러 추가해주세요.'
                : current
                  ? current.menuIds.length
                    ? `이 리스트의 ${poolMenus.length}개 메뉴에서만 나와요.`
                    : '아직 비어 있어요. 레시피북에서 메뉴의 ≡+ 버튼으로 담아주세요.'
                  : ''}
          </span>
        </legend>
        <div className="chips">
          {[['all', '전체'], ['fav', `★ 즐겨찾기 ${favs.length}`], ...lists.map((l) => ['list:' + l.id, `≡ ${l.title} ${l.menuIds.length}`])].map(
            ([v, label]) => (
              <label key={v} className={`chip ${source === v ? 'is-on' : ''}`}>
                <input type="radio" name="source" checked={source === v} onChange={() => setSource(v)} />
                {label}
              </label>
            )
          )}
          {lists.length < MAX_LISTS && (
            <button
              type="button"
              className="chip add-chip"
              onClick={() => {
                const next = createList(lists, '')
                setLists(next)
                setSource('list:' + next[next.length - 1].id)
              }}
            >
              + 새 리스트
            </button>
          )}
        </div>

        {source === 'fav' && favs.length > 0 && <p className="hint fav-list">{favs.map((m) => m.name).join(', ')}</p>}

        {current && (
          <div className="list-edit">
            <label className="ed-field">
              <span>리스트 제목</span>
              <input value={current.title} onChange={(e) => setLists(updateList(lists, current.id, { title: e.target.value }))} />
            </label>
            <label className="ed-field">
              <span>설명 (선택)</span>
              <textarea
                rows={2}
                value={current.description}
                placeholder="예: 이번 주 마감 시간에 자주 나오는 메뉴"
                onChange={(e) => setLists(updateList(lists, current.id, { description: e.target.value }))}
              />
            </label>
            {poolMenus.length > 0 && (
              <ul className="list-menus">
                {poolMenus.map((m) => (
                  <li key={m.id}>
                    <span>{m.name}</span>
                    <button
                      type="button"
                      className="link danger-text"
                      aria-label={`${m.name} 리스트에서 빼기`}
                      onClick={() => setLists(toggleInList(lists, current.id, m.id))}
                    >
                      빼기
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              className="link danger-text"
              onClick={() => {
                if (!window.confirm(`"${current.title}" 리스트를 지울까요? 메뉴 레시피는 지워지지 않아요.`)) return
                setLists(deleteList(lists, current.id))
                setSource('all')
              }}
            >
              이 리스트 삭제
            </button>
          </div>
        )}
      </fieldset>

      <fieldset className="packaging range-group">
        <legend>
          사이즈
          <span className="range-meta">
            기본 사이즈는 메뉴의 가장 작은 사이즈예요 (보통 R, R이 없으면 L이나 M).
            {sizeMode === 'mostly' && ' 10%만 사이즈업으로 나와요.'}
          </span>
        </legend>
        <div className="chips">
          {SIZE_MODES.map((m) => (
            <label key={m.id} className={`chip ${sizeMode === m.id ? 'is-on' : ''}`}>
              <input type="radio" name="size-mode" checked={sizeMode === m.id} onChange={() => setSizeMode(m.id)} />
              {m.label}
            </label>
          ))}
        </div>
      </fieldset>

      {source === 'all' && (
        <p className="hint group-intro">그룹마다 얼마나 자주 나올지 골라요. ×2는 ×1보다 두 배 자주 나오고, 끈 그룹은 출제되지 않아요.</p>
      )}
      {source === 'all' && groups.map((g) => (
        <fieldset key={g} className="packaging range-group">
          <legend>
            {g}
            <span className="range-meta">
              메뉴 {counts[g] || 0}개{weights[g] > 0 && total > 0 && ` · 약 ${Math.round((weights[g] / total) * 100)}%`}
            </span>
          </legend>
          <div className="chips">
            {WEIGHTS.map((w) => (
              <label key={w} className={`chip ${weights[g] === w ? 'is-on' : ''}`}>
                <input type="radio" name={`w-${g}`} checked={weights[g] === w} onChange={() => set(g, w)} />
                {LABEL[w]}
              </label>
            ))}
          </div>
        </fieldset>
      ))}

      <div className="actions">
        {source === 'all' && total === 0 && <p className="hint range-warn">그룹을 하나 이상 켜주세요.</p>}
        <button
          className="primary"
          disabled={source === 'all' ? total === 0 : source === 'fav' ? !favs.length : !poolMenus.length}
          onClick={() => onSave({ ...settings, weights, sizeMode, source })}
        >
          저장하고 새 문제 받기
        </button>
        {source === 'all' && (
          <button className="secondary" onClick={() => setWeights(Object.fromEntries(groups.map((g) => [g, 1])))}>
            전부 ×1로 되돌리기
          </button>
        )}
      </div>
    </div>
  )
}
