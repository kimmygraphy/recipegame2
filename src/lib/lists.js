// 나만의 출제 리스트 (최대 5개) — [{ id, title, description, menuIds }], 이 기기 브라우저에만 저장
const KEY = 'recipe-trainer:lists:v1'
export const MAX_LISTS = 5

export function loadLists() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

export function saveLists(lists) {
  try {
    localStorage.setItem(KEY, JSON.stringify(lists))
  } catch {
    /* 저장 실패해도 이번 세션에서는 유지 */
  }
}

export function createList(lists, title, menuId) {
  if (lists.length >= MAX_LISTS) return lists
  const list = { id: `L${Date.now().toString(36)}`, title: title.trim() || `리스트 ${lists.length + 1}`, description: '', menuIds: menuId ? [menuId] : [] }
  return [...lists, list]
}

export const updateList = (lists, id, patch) => lists.map((l) => (l.id === id ? { ...l, ...patch } : l))
export const deleteList = (lists, id) => lists.filter((l) => l.id !== id)
export const toggleInList = (lists, id, menuId) =>
  lists.map((l) =>
    l.id !== id ? l : { ...l, menuIds: l.menuIds.includes(menuId) ? l.menuIds.filter((x) => x !== menuId) : [...l.menuIds, menuId] }
  )

// 리스트에 담긴 메뉴 중 지금 데이터에 있는 것만
export const listMenus = (data, list) => (list ? data.menus.filter((m) => list.menuIds.includes(m.id)) : [])
