// 출제 범위 설정 — 그룹별 가중치(0=끄기, 1~3배). 이 기기 브라우저에만 저장
const KEY = 'recipe-trainer:settings:v1'
export const WEIGHTS = [0, 1, 2, 3]
export const DEFAULT_GROUP = '기타 음료'

// 사이즈 출제: 기본 사이즈(메뉴의 가장 작은 사이즈)가 나올 확률
export const SIZE_MODES = [
  { id: 'base', label: '기본만', baseRate: 1 },
  { id: 'mostly', label: '기본 위주', baseRate: 0.9 },
  { id: 'even', label: '고르게', baseRate: null },
]
export const sizeModeOf = (settings) => SIZE_MODES.find((m) => m.id === settings?.sizeMode) || SIZE_MODES[1]

// 출제 대상: all = 전체(그룹 가중치), fav = 즐겨찾기한 메뉴만
// 출제 대상: all = 전체, fav = 즐겨찾기, list:<id> = 나만의 리스트
export const sourceOf = (settings) => {
  const s = settings?.source
  return s === 'fav' || (typeof s === 'string' && s.startsWith('list:')) ? s : 'all'
}

export const difficultyOf = (settings) => (settings?.difficulty === 'hard' ? 'hard' : 'easy')

export const groupOf = (menu) => menu.group || DEFAULT_GROUP

export function groupsOf(data) {
  if (data.groups?.length) return data.groups
  return [...new Set(data.menus.map(groupOf))]
}

export function weightOf(settings, group) {
  const w = settings?.weights?.[group]
  return w === undefined ? 1 : w
}

export function loadSettings() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || { weights: {} }
  } catch {
    return { weights: {} }
  }
}

export function saveSettings(s) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* 저장 실패해도 이번 세션에서는 적용 */
  }
}
