// − 숫자 + 입력. 숫자 칸을 눌러 직접 고칠 수도 있음
export default function Stepper({ value, onChange, unit, label }) {
  const n = Number(value) || 0
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" aria-label={`${label} 하나 빼기`} onClick={() => onChange(n > 0 ? String(n - 1) : '0')}>
        −
      </button>
      <input
        inputMode="numeric"
        aria-label={label}
        value={value}
        placeholder="0"
        onChange={(e) => onChange(e.target.value.replace(/[^0-9]/g, ''))}
      />
      <button type="button" aria-label={`${label} 하나 더하기`} onClick={() => onChange(String(n + 1))}>
        +
      </button>
      {unit && <span className="unit">{unit}</span>}
    </div>
  )
}
