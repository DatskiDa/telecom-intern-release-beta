import { useEffect, useState } from 'react'
import { morningStory } from '../data/morningStory'
import { eventBus } from '../engine/eventBus'

const keyboardRows = ['йцукенгшщзхъ', 'фывапролджэ', 'ячсмитьбю']
const typingInterval = 105
const suggestions = ['кто обслуживает телевышки', 'как выбирают место для вышки', 'монтаж вышек связи']

export function PhoneQueryTyping({ blocked, onSearch, text = morningStory.towerQuery, submitLabel = 'Искать' }: {
  blocked: boolean
  onSearch: () => void
  text?: string
  submitLabel?: string
}) {
  const letters = Array.from(text)
  const total = letters.length
  const [length, setLength] = useState(0)
  const complete = length === total
  const isMessage = submitLabel !== 'Искать'
  const activeKey = letters[length - 1]?.toLowerCase()

  function renderKey(key: string, label = key, className?: string) {
    const active = activeKey === key
    return <span key={key} className={className} data-active={active} aria-hidden="true">
      {label}{active && <b key={length} className="morning-phone__typing-thumb" />}
    </span>
  }

  useEffect(() => {
    if (blocked || complete) return
    const timer = window.setInterval(() => setLength((value) => {
      const next = Math.min(total, value + 1)
      if (next > value) eventBus.emit('SFX_PLAY', { name: 'phone_tap' })
      return next
    }), typingInterval)
    return () => window.clearInterval(timer)
  }, [blocked, complete, total])

  return (
    <div className="morning-phone__typing">
      <p className="morning-phone__query" onClick={blocked ? undefined : () => setLength(total)} aria-label={isMessage ? 'Текст сообщения' : 'Поисковый запрос'}>
        <span aria-hidden="true">{letters.slice(0, length).map((letter, index) => (
          <span className="morning-phone__query-letter" key={index}>{letter}</span>
        ))}</span>
        {!complete && <span className="morning-phone__caret" aria-hidden="true" />}
        <span className="vn-dialog__accessible-text">{text}</span>
      </p>
      {text === morningStory.towerQuery && <ul className="morning-phone__suggestions" aria-hidden="true">
        {length >= 5 && suggestions.map((suggestion) => <li key={suggestion}>{suggestion}</li>)}
      </ul>}
      {(!isMessage || !complete) && <div className="morning-phone__keyboard">
        {keyboardRows.map((row) => (
          <div className="morning-phone__key-row" key={row} aria-hidden="true">
            {[...row].map((letter) => renderKey(letter))}
          </div>
        ))}
        <div className="morning-phone__key-row">
          {renderKey(' ', 'Русский', 'morning-phone__space')}
          {renderKey('?')}
          {!isMessage && <button type="button" className="morning-story-button morning-phone__keyboard-submit"
            data-phone-target aria-describedby={text === morningStory.towerQuery ? 'morning-phone-hint' : undefined}
            disabled={blocked || !complete} onClick={onSearch}>{submitLabel}</button>}
        </div>
      </div>}
      {isMessage && complete && <button type="button" className="morning-story-button" data-phone-target
        disabled={blocked} onClick={onSearch}>{submitLabel}</button>}
    </div>
  )
}
