// 초성 검색: "ㅅㅌㅇㅇ" → 스팀 우유
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'

export function chosung(s) {
  let out = ''
  for (const ch of s || '') {
    const c = ch.charCodeAt(0) - 0xac00
    out += c >= 0 && c < 11172 ? CHO[Math.floor(c / 588)] : ch
  }
  return out
}

const norm = (s) => (s || '').replace(/\s+/g, '').toLowerCase()
const onlyCho = (s) => /^[ㄱ-ㅎ]+$/.test(s)

// 이름이 검색어와 맞는지: 일반 글자는 포함 여부, 초성만 쓰면 초성끼리 비교
export function matchName(name, query) {
  const q = norm(query)
  if (!q) return true
  const n = norm(name)
  if (n.includes(q)) return true
  return onlyCho(q) && chosung(n).includes(q)
}
