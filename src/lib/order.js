import { groupOf, weightOf, sizeModeOf } from './settings.js'
import { buildCandidates } from './candidates.js'

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
let seq = 0
const uid = () => `r${Date.now().toString(36)}${(seq++).toString(36)}`

// 그룹을 가중치대로 먼저 뽑고, 그 그룹 안에서 메뉴를 고르게 뽑음
function pickMenu(data, settings) {
  const byGroup = {}
  data.menus.forEach((m) => (byGroup[groupOf(m)] ||= []).push(m))
  const pool = Object.entries(byGroup)
    .map(([g, menus]) => ({ menus, w: weightOf(settings, g) }))
    .filter((x) => x.w > 0)
  if (!pool.length) return pick(data.menus)
  let r = Math.random() * pool.reduce((sum, x) => sum + x.w, 0)
  for (const x of pool) {
    r -= x.w
    if (r < 0) return pick(x.menus)
  }
  return pick(pool[pool.length - 1].menus)
}

// 기본 사이즈 = 메뉴 사이즈 중 첫 번째(R → L → M 순, 에스프레소는 싱글)
function pickSize(menu, settings) {
  const { baseRate } = sizeModeOf(settings)
  if (baseRate === null || menu.sizes.length === 1) return pick(menu.sizes)
  return Math.random() < baseRate ? menu.sizes[0] : pick(menu.sizes.slice(1))
}

// 한 번에 한 잔만 출제. 쉬움 모드 후보 재료도 이때 한 번 뽑아 고정
export function makeOrder(data, settings, prevMenuId) {
  let menu = pickMenu(data, settings)
  for (let i = 0; i < 5 && menu.id === prevMenuId && data.menus.length > 1; i++) menu = pickMenu(data, settings)
  return {
    cups: [{ menuId: menu.id, size: pickSize(menu, settings) }],
    candidates: buildCandidates(data, menu),
  }
}

export const newRow = (ingredient = '') => ({ key: uid(), ingredient, amount: '', T: '', t: '', checked: true })
export const newCupInput = () => ({ rows: [] })

export const sizeLabel = (s) => ({ single: '싱글', double: '더블' }[s] || s)
