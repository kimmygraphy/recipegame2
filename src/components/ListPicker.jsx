import { useState } from 'react'
import { MAX_LISTS, createList, toggleInList } from '../lib/lists'

// 레시피북 카드 안에서 펼쳐지는 '리스트에 담기' 패널
export default function ListPicker({ lists, menuId, onChange, onClose }) {
  const [title, setTitle] = useState('')
  return (
    <div className="list-picker">
      <div className="list-picker-head">
        <strong>리스트에 담기</strong>
        <button className="link" onClick={onClose}>
          닫기
        </button>
      </div>
      {!lists.length && <p className="hint">아직 리스트가 없어요. 아래에서 만들어보세요.</p>}
      {lists.map((l) => (
        <label key={l.id} className="list-check">
          <input type="checkbox" checked={l.menuIds.includes(menuId)} onChange={() => onChange(toggleInList(lists, l.id, menuId))} />
          <span>{l.title}</span>
          <span className="muted small">{l.menuIds.length}개</span>
        </label>
      ))}
      {lists.length < MAX_LISTS ? (
        <div className="ed-inline">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="새 리스트 이름" aria-label="새 리스트 이름" />
          <button
            className="secondary"
            onClick={() => {
              onChange(createList(lists, title, menuId))
              setTitle('')
            }}
          >
            만들고 담기
          </button>
        </div>
      ) : (
        <p className="hint">리스트는 {MAX_LISTS}개까지 만들 수 있어요.</p>
      )}
    </div>
  )
}
