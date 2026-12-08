import { useRef, useState } from 'react'
import { validateData } from '../lib/data'
import { downloadJson, restorePersonal, personalSummary } from '../lib/edit'

export default function DataScreen({ current, onLoad, onClear, onBack }) {
  const fileRef = useRef(null)
  const [errors, setErrors] = useState([])
  const [busy, setBusy] = useState(false)

  async function readFile(file) {
    setErrors([])
    try {
      const { personal, ...d } = JSON.parse(await file.text())
      const errs = validateData(d)
      if (errs.length) return setErrors(errs)
      const summary = personalSummary(personal)
      if (summary && window.confirm(`이 파일에 ${summary}도 들어 있어요. 이 기기에 같이 불러올까요?\n(취소하면 레시피만 불러와요)`)) {
        restorePersonal(personal)
        onLoad(d, 'upload')
        window.location.reload() // 불러온 즐겨찾기·리스트·설정을 화면에 바로 반영
        return
      }
      onLoad(d, 'upload')
    } catch {
      setErrors(['JSON을 읽지 못했어요. xlsx_to_json.py로 만든 파일인지 확인해 주세요.'])
    }
  }

  async function loadDemo() {
    setBusy(true)
    setErrors([])
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}demo.json`)
      onLoad(await res.json(), 'demo')
    } catch {
      setErrors(['데모 데이터를 불러오지 못했어요. 네트워크 연결을 확인해 주세요.'])
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="app data-screen">
      <header className="topbar">
        <h1>레시피 연습</h1>
        {onBack && (
          <button className="link" onClick={onBack}>
            돌아가기
          </button>
        )}
      </header>

      <section className="intro">
        <p>
          랜덤 주문을 받고, 잔마다 재료와 양을 입력해서 레시피를 외우는 연습 도구예요.
        </p>
        <p className="hint">
          레시피 파일은 이 기기의 브라우저에만 저장되고, 어디로도 전송되지 않아요.
        </p>
      </section>

      {current && (
        <section className="current">
          <p>
            지금 데이터: {current._source === 'demo' ? '데모' : current._source === 'edited' ? '업로드한 파일 + 앱에서 수정' : '업로드한 파일'}, 메뉴 {current.menus.length}개
          </p>
          <button className="secondary" onClick={onClear}>
            이 기기에서 데이터 지우기
          </button>
        </section>
      )}

      {current && (
        <section className="download-card">
          <p>
            {current.editedAt
              ? `앱에서 마지막으로 고친 시각: ${new Date(current.editedAt).toLocaleString('ko-KR')}`
              : '앱에서 고친 내용은 아직 없어요.'}
          </p>
          <p className="hint">
            레시피와 함께 즐겨찾기·리스트·메모·체크 재료·출제 범위 설정도 파일에 같이 담겨요. 다른 기기에서 이 파일을 올리면 같이 불러올지 물어봐요.
          </p>
          <button
            className="primary"
            onClick={() => {
              const errs = downloadJson(current)
              setErrors(errs)
            }}
          >
            레시피 + 내 설정 내려받기
          </button>
        </section>
      )}

      <div className="actions">
        <button className="primary" onClick={() => fileRef.current?.click()}>
          레시피 JSON 올리기
        </button>
        <button className="secondary" onClick={loadDemo} disabled={busy}>
          {busy ? '불러오는 중' : '데모 데이터로 해보기'}
        </button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) readFile(f)
          e.target.value = ''
        }}
      />

      {errors.length > 0 && (
        <div className="errors" role="alert">
          <strong>파일을 쓸 수 없어요</strong>
          <ul>
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
