import { useEffect, useRef, useState } from 'react'
import { isAdminPin, isUserPin } from './pins'

// The secure PIN screen shown after the boot sequence: white ARIES logo centered
// on a cherry-red field, with a masked PIN entry below. `adminOnly` (from the
// `aries system admin` command) restricts entry to the admin PIN.
export default function CodexGate({ adminOnly, onAuth }) {
  const [pin, setPin] = useState('')
  const [err, setErr] = useState(false)
  const inputRef = useRef(null)

  useEffect(() => { requestAnimationFrame(() => inputRef.current?.focus()) }, [])

  const submit = (e) => {
    e?.preventDefault()
    const p = pin.trim()
    if (isAdminPin(p)) return onAuth('admin', p)
    if (!adminOnly && isUserPin(p)) return onAuth('user', p)
    setErr(true)
    setPin('')
  }

  return (
    <div className="aries-gate">
      <div className="gate-logo">✦</div>
      <div className="gate-word">ARIES</div>
      <form onSubmit={submit} className={'gate-form' + (err ? ' shake' : '')}>
        <input
          ref={inputRef}
          type="password"
          inputMode="numeric"
          className="gate-pin"
          value={pin}
          maxLength={12}
          placeholder="• • • • • •"
          onChange={(e) => { setPin(e.target.value); setErr(false) }}
        />
        <button className="gate-go" type="submit">{adminOnly ? 'ADMIN' : 'ENTER'}</button>
      </form>
      <div className="gate-label">
        {err ? 'ACCESS DENIED' : adminOnly ? 'ADMINISTRATOR ACCESS — ENTER ADMIN PIN' : 'SECURE PIN REQUIRED'}
      </div>
    </div>
  )
}
