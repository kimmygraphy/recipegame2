import { useState } from 'react'
import { formatAmount } from '../lib/data'
import { sizeLabel } from '../lib/order'
import { groupOf, groupsOf } from '../lib/settings'
import { loadFavorites, saveFavorites } from '../lib/favorites'
import { loadMemos, saveMemos, newMemoId } from '../lib/memos'
import Memos from './Memos'
import ListPicker from './ListPicker'
import { loadLists, saveLists } from '../lib/lists'
import IngredientStatus from './IngredientStatus'
import { isCheckItem } from '../lib/checks'
import MenuEditor from './MenuEditor'
import { matchName } from '../lib/hangul'
import { upsertMenu, deleteMenu } from '../lib/edit'

const norm = (s) => (s || '').replace(/\s+/g, '').toLowerCase()

export default function RecipeBook({ data, checks, onChecksChange, onChecksReset, onDataChange, onRename, onBack }) {
  const [editing, setEditing] = useState(null) // null | 'new' | 메뉴 id
  const [tab, setTab] = useState('recipes') // recipes | ingredients
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all') // all | fav | 그룹 이름
  const [favs, setFavs] = useState(() => loadFavorites())
  const [open, setOpen] = useState(() => new Set())
  const [memos, setMemos] = useState(() => loadMemos())
  const [lists, setListsState] = useState(() => loadLists())
  const [picking, setPicking] = useState(null) // 리스트 담기 패널을 연 메뉴 id
  const setLists = (next) => {
    setListsState(next)
    saveLists(next)
  }

  const updateMemos = (menuId, fn) => {
    const next = { ...memos, [menuId]: fn(memos[menuId] || []) }
    if (!next[menuId].length) delete next[menuId]
    setMemos(next)
    saveMemos(next)
  }

  const groups = groupsOf(data)

  const toggleFav = (id) => {
    const next = favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id]
    setFavs(next)
    saveFavorites(next)
  }
  const toggleOpen = (id) =>
    setOpen((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })

  if (editing) {
    const menu = editing === 'new' ? null : data.menus.find((m) => m.id === editing)
    return (
      <MenuEditor
        data={data}
        menu={menu}
        defaultGroup={filter !== 'all' && filter !== 'fav' ? filter : undefined}
        onDataChange={onDataChange}
        onCancel={() => setEditing(null)}
        onSave={(m) => {
          onDataChange(upsertMenu(data, m))
          setOpen((prev) => new Set(prev).add(m.id))
          setEditing(null)
        }}
        onDelete={(id) => {
          onDataChange(deleteMenu(data, id))
          setEditing(null)
        }}
      />
    )
  }

  const q = norm(query)
  const list = data.menus
    .filter((m) =>
      filter === 'all'
        ? true
        : filter === 'fav'
          ? favs.includes(m.id)
          : filter.startsWith('list:')
            ? (lists.find((l) => 'list:' + l.id === filter)?.menuIds || []).includes(m.id)
            : groupOf(m) === filter
    )
    .map((m) => {
      if (!q) return { m, hit: null }
      if (matchName(m.name, query) || norm(m.code).includes(q)) return { m, hit: null }
      const it = m.items.find((i) => matchName(i.ingredient, query))
      if (it) return { m, hit: it.ingredient }
      if ((memos[m.id] || []).some((x) => norm(x.text).includes(q))) return { m, hit: null, memoHit: true }
      return null
    })
    .filter(Boolean)

  // 전체 보기 + 검색어 없을 때만 그룹별 제목으로 나눔
  const sections =
    filter === 'all' && !q
      ? groups.map((g) => ({ title: g, rows: list.filter((x) => groupOf(x.m) === g) })).filter((s) => s.rows.length)
      : [{ title: null, rows: list }]

  return (
    <div className="app book">
      <header className="topbar">
        <h1>레시피북</h1>
        <button className="link" onClick={onBack}>
          돌아가기
        </button>
      </header>

      <div className="tabs" role="tablist">
        {[['recipes', '음료 레시피'], ['ingredients', '재료 현황']].map(([v, label]) => (
          <button key={v} role="tab" aria-selected={tab === v} className={`tab ${tab === v ? 'is-on' : ''}`} onClick={() => setTab(v)}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'ingredients' ? (
        <IngredientStatus data={data} checks={checks} onChange={onChecksChange} onReset={onChecksReset} onDataChange={onDataChange} onRename={onRename} />
      ) : (
      <>

      <div className="book-controls">
        <input
          type="search"
          placeholder="메뉴, 재료, 메모로 검색"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="레시피 검색"
        />
        <div className="chips book-filters" role="radiogroup" aria-label="카테고리">
          {[['all', '전체'], ['fav', `★ 즐겨찾기 ${favs.length}`], ...lists.map((l) => ['list:' + l.id, `≡ ${l.title} ${l.menuIds.length}`]), ...groups.map((g) => [g, g])].map(([v, label]) => (
            <label key={v} className={`chip ${filter === v ? 'is-on' : ''}`}>
              <input type="radio" name="book-filter" checked={filter === v} onChange={() => setFilter(v)} />
              {label}
            </label>
          ))}
        </div>
      </div>

      <div className="book-count-row">
        <p className="hint book-count">{list.length}개</p>
        <button className="link" onClick={() => setEditing('new')}>
          + 새 메뉴
        </button>
      </div>
      {!list.length && (
        <p className="book-empty">{filter === 'fav' && !q ? '★를 누르면 여기에 모여요.' : filter.startsWith('list:') && !q ? '메뉴의 ≡+ 버튼으로 이 리스트에 담을 수 있어요.' : '찾는 레시피가 없어요.'}</p>
      )}

      {sections.map((s) => (
        <section key={s.title || 'list'}>
          {s.title && <h2 className="book-group">{s.title}</h2>}
          {s.rows.map(({ m, hit, memoHit }) => {
            const isOpen = open.has(m.id) || (q && list.length <= 3)
            const fav = favs.includes(m.id)
            return (
              <article key={m.id} className={`book-card ${isOpen ? 'is-open' : ''}`}>
                <div className="book-head">
                  <button className="book-title" aria-expanded={isOpen} onClick={() => toggleOpen(m.id)}>
                    <span className={`temp temp-${m.temp === 'HOT' ? 'hot' : 'ice'}`}>{m.temp}</span>
                    <span className="book-name">{m.name}</span>
                    <span className="book-sizes">{m.sizes.map(sizeLabel).join(' · ')}</span>
                    {(memos[m.id] || []).length > 0 && <span className="book-memo-count">메모 {memos[m.id].length}</span>}
                    {hit && <span className="book-hit">재료: {hit}</span>}
                    {memoHit && <span className="book-hit">메모에서 찾음</span>}
                  </button>
                  <button
                    className={`star ${fav ? 'is-on' : ''}`}
                    aria-pressed={fav}
                    aria-label={fav ? '즐겨찾기 해제' : '즐겨찾기'}
                    onClick={() => toggleFav(m.id)}
                  >
                    {fav ? '★' : '☆'}
                  </button>
                  <button
                    className={`star list-btn ${lists.some((l) => l.menuIds.includes(m.id)) ? 'is-on' : ''}`}
                    aria-label="리스트에 담기"
                    aria-expanded={picking === m.id}
                    onClick={() => setPicking(picking === m.id ? null : m.id)}
                  >
                    ≡+
                  </button>
                </div>
                {picking === m.id && <ListPicker lists={lists} menuId={m.id} onChange={setLists} onClose={() => setPicking(null)} />}

                {isOpen && (
                  <div className="book-body">
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>재료</th>
                            {m.sizes.map((sz) => (
                              <th key={sz} className="num">
                                {sizeLabel(sz)}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {m.items.map((it, i) => (
                            <tr key={i} className={hit && it.ingredient === hit ? 'is-hit' : ''}>
                              <td>
                                <span>{it.label}</span>
                                {isCheckItem(it, m, checks) && <span className="check-tag">넣음만</span>}
                                {it.ref && <span className="muted small">참고 {it.ref}</span>}
                              </td>
                              {m.sizes.map((sz) => (
                                <td key={sz} className="num">
                                  {it.amounts[sz] === undefined
                                    ? it.presenceOnly
                                      ? '넣기'
                                      : '–'
                                    : formatAmount(it.unit, it.amounts[sz])}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {m.note && <p className="hint">{m.note}</p>}
                    <button className="secondary ed-open" onClick={() => setEditing(m.id)}>
                      레시피 수정
                    </button>
                    <Memos
                      memos={memos[m.id] || []}
                      onAdd={(text) => updateMemos(m.id, (l) => [...l, { id: newMemoId(), text, at: Date.now() }])}
                      onEdit={(id, text) => updateMemos(m.id, (l) => l.map((x) => (x.id === id ? { ...x, text, at: Date.now() } : x)))}
                      onDelete={(id) => updateMemos(m.id, (l) => l.filter((x) => x.id !== id))}
                    />
                  </div>
                )}
              </article>
            )
          })}
        </section>
      ))}
      </>
      )}
    </div>
  )
}
