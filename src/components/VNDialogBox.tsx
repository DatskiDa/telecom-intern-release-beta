import type { MouseEvent } from 'react'
import { useEffect, useState } from 'react'
import { characters } from '../data/characters'
import { prologueGraph } from '../data/prologueGraph'
import { getDialogNode } from '../engine/dialogEngine'
import { eventBus } from '../engine/eventBus'
import { useGameStore } from '../store/gameStore'
import './VNDialogBox.css'

export function clickToContinue(advance: (() => void) | undefined) {
  if (!advance) return undefined

  return {
    style: { cursor: 'pointer' },
    onClick(event: MouseEvent<HTMLElement>) {
      const target = event.target
      if (!(target instanceof Element) || target.closest('button, a, input, textarea, select, summary, [contenteditable]')) return
      const selection = window.getSelection()
      if (selection && !selection.isCollapsed && event.currentTarget.contains(selection.anchorNode)) return
      advance()
    },
  }
}

export function RevealingLine({ text, blocked, highlight }: { text: string; blocked: boolean; highlight?: string | readonly string[] | undefined }) {
  const [revealing, setRevealing] = useState(false)

  useEffect(() => {
    if (!revealing || blocked) return
    eventBus.emit('DIALOG_REVEAL_STARTED', undefined)
    return () => eventBus.emit('DIALOG_REVEAL_STOPPED', undefined)
  }, [revealing, blocked])

  const letters = Array.from(text.trim())
  const phrases = typeof highlight === 'string' ? [highlight] : highlight ?? []
  const highlights = phrases.flatMap((phrase) => {
    const offset = text.trim().indexOf(phrase)
    if (!phrase || offset === -1) return []
    const start = Array.from(text.trim().slice(0, offset)).length
    return [{ start, end: start + Array.from(phrase).length }]
  })
  const delayPerLetter = Math.min(20, 2000 / Math.max(1, letters.length - 1))

  return (
    <>
      <span className="vn-dialog__accessible-text">{text}</span>
      <span className="vn-dialog__reveal" data-paused={blocked} aria-hidden="true">
        {letters.map((letter, index) => /\s/u.test(letter) ? letter : (
          <span key={index} className="vn-dialog__letter"
            data-highlight={highlights.some(({ start, end }) => index >= start && index < end) ? true : undefined}
            style={{ animationDelay: `${index * delayPerLetter}ms` }}
            onAnimationStart={index === 0 ? () => setRevealing(true) : undefined}
            onAnimationEnd={index === letters.length - 1 ? () => setRevealing(false) : undefined}>
            {letter}
          </span>
        ))}
      </span>
    </>
  )
}

interface ThoughtProps {
  speaker?: string
  highlight?: string | readonly string[] | undefined
  label?: string
  text: string
  blocked: boolean
  onNext: () => void
}

export function VNDialogBox({ thought }: { thought?: ThoughtProps } = {}) {
  if (thought) {
    return (
      <section className="morning-scene__thought" data-speaker={Boolean(thought.speaker)}
        aria-label={thought.label ?? (thought.speaker ? 'Разговор с папой' : 'Мысли героя')}
        {...clickToContinue(thought.blocked ? undefined : thought.onNext)}>
        {thought.speaker && <strong>{thought.speaker}</strong>}
        <p aria-live="polite"><RevealingLine text={thought.text} blocked={thought.blocked} highlight={thought.highlight} /></p>
        <button type="button" className="morning-story-button" aria-label="Продолжить"
          disabled={thought.blocked} onClick={thought.onNext}><span aria-hidden="true">⌄</span></button>
      </section>
    )
  }
  return <PrologueDialogBox />
}

function PrologueDialogBox() {
  const nodeId = useGameStore((state) => state.dialogNodeId)
  const blocked = useGameStore((state) => state.isPaused)
  const step = useGameStore((state) => state.stepDialog)
  const node = nodeId ? getDialogNode(prologueGraph, nodeId) : undefined

  useEffect(() => {
    if (!node || node.choices || blocked) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return
      if (event.code !== 'Enter' && event.code !== 'NumpadEnter' && event.code !== 'Space') return
      if (event.target instanceof HTMLElement &&
        (event.target.isContentEditable || event.target.closest('button, input, select, textarea, a[href]'))) return
      event.preventDefault()
      if (!event.repeat) step()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [node, blocked, step])

  if (!node) return null

  return (
    <div className="vn-dialog-overlay">
      <section className="vn-dialog" aria-label="Диалог"
        {...clickToContinue(blocked || node.choices ? undefined : () => step())}>
        <div className="vn-dialog__layout">
          <div className="vn-dialog__line">
            <div className="vn-dialog__bar">
              {!node.isThought && <p className="vn-dialog__speaker">{characters[node.speaker].name}</p>}
            </div>
            <p className="vn-dialog__text" aria-live="polite" aria-atomic="true">
              <RevealingLine key={nodeId} text={node.text} blocked={blocked} />
            </p>
            {!node.choices && (
              <button type="button" className="vn-dialog__next" aria-label="Продолжить" disabled={blocked} onClick={() => step()}>
                <span aria-hidden="true">⌄</span>
              </button>
            )}
          </div>
        </div>
      </section>
      {node.choices && (
        <div className="vn-dialog__choices" role="group" aria-label="Варианты ответа">
          {node.choices.map((choice) => (
            <button className="vn-dialog__choice" type="button" key={choice.id} disabled={blocked} onClick={() => step(choice.id)}>
              {choice.text}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
