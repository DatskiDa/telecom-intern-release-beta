import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { dhcpBriefing, dhcpDebrief, dhcpInstruction, dhcpOfficeLines, dhcpQuestions } from '../data/dhcpCase'
import { FiberOfficeCast } from './FiberBreakCase'
import { SceneObjective } from './SceneObjective'
import { TuesdayLoungeFrame } from './TuesdayLounge'
import { VNDialogBox } from './VNDialogBox'
import './DhcpCase.css'

type Phase = 'office' | 'office-fade' | 'workplace-reveal' | 'briefing' | 'instruction' | 'connect' | 'quiz' | 'quiz-wait' | 'quiz-command' | 'quiz-result' | 'error' | 'debrief'
const errorDuration = 1100
const connectDuration = 2200
const answerDelay = 500
const wrongHighlightDuration = 1000
const resultDuration = 650
const typingInterval = 34
const connectCommand = 'ssh andrew@home-router.test'
const optionLabels = ['А', 'Б', 'В']

function TerminalTyping({ text, start = 0 }: { text: string; start?: number }) {
  return <span className="dhcp-console__typing" aria-hidden="true">
    {Array.from(text).map((letter, index) => <span key={index}
      style={{ animationDelay: `${start + index * typingInterval}ms` }}>{letter}</span>)}
  </span>
}

function TerminalCursor() {
  return <span className="dhcp-console__cursor" aria-hidden="true" />
}

function RouterJournal({ completed }: { completed: number }) {
  if (completed === 0) return null

  return <div className="dhcp-console__journal" aria-label="История команд">
    <div className="dhcp-console__journal-tape" key={completed}>
      {dhcpQuestions.slice(0, completed).map(({ terminal }) => <div key={terminal.command}>
        <div><span className="dhcp-console__prompt">router # :</span> {terminal.command}</div>
        <div>{terminal.output}</div>
      </div>)}
    </div>
  </div>
}

export function DhcpCase({ paused, onFinish }: { paused: boolean; onFinish: () => void }) {
  const [progress, setProgress] = useState<{ phase: Phase; index: number }>({ phase: 'office', index: 0 })
  const { phase, index } = progress
  const [connected, setConnected] = useState(false)
  const remaining = useRef(0)
  const [selected, setSelected] = useState<number>()
  const inQuiz = phase === 'quiz' || phase === 'quiz-wait' || phase === 'quiz-command' || phase === 'quiz-result' || phase === 'error'
  const question = inQuiz ? dhcpQuestions[index] : undefined
  const command = question?.terminal.command
  const wrongAnswer = selected !== undefined && selected !== question?.correct
  const showBottomPrompt = inQuiz || (connected && phase === 'instruction')

  useEffect(() => {
    if (paused || !['connect', 'error', 'quiz-wait', 'quiz-command', 'quiz-result'].includes(phase)) return
    const started = performance.now()
    let finished = false
    const timer = window.setTimeout(() => {
      finished = true
      switch (phase) {
        case 'connect':
          setConnected(true)
          setProgress({ phase: 'quiz', index: 0 })
          break
        case 'quiz-wait':
          remaining.current = wrongAnswer
            ? wrongHighlightDuration - answerDelay
            : (command?.length ?? 0) * typingInterval + 120
          setProgress({ phase: 'quiz-command', index })
          break
        case 'quiz-command':
          if (!wrongAnswer) {
            remaining.current = resultDuration
            setProgress({ phase: 'quiz-result', index })
          } else {
            remaining.current = errorDuration
            setProgress({ phase: 'error', index })
          }
          break
        case 'quiz-result':
          setSelected(undefined)
          setProgress(index + 1 < dhcpQuestions.length ? { phase: 'quiz', index: index + 1 } : { phase: 'debrief', index: 0 })
          break
        case 'error':
          setSelected(undefined)
          setProgress({ phase: 'instruction', index: 0 })
          break
      }
    }, remaining.current)
    return () => {
      window.clearTimeout(timer)
      if (!finished) remaining.current = Math.max(0, remaining.current - (performance.now() - started))
    }
  }, [phase, paused, index, command, wrongAnswer])

  const inConsole = phase === 'instruction' || phase === 'connect' || inQuiz
  const dialogue = phase === 'office' ? dhcpOfficeLines : phase === 'briefing' ? dhcpBriefing
    : phase === 'instruction' ? dhcpInstruction : phase === 'debrief' ? dhcpDebrief : undefined
  const line = dialogue?.[index]
  const inLounge = phase === 'office' || phase === 'office-fade'
  const transitioning = phase === 'office-fade' || phase === 'workplace-reveal'

  function advance() {
    if (paused || !dialogue) return
    if (index + 1 < dialogue.length) setProgress({ phase, index: index + 1 })
    else if (phase === 'office') setProgress({ phase: 'office-fade', index: 0 })
    else if (phase === 'briefing') setProgress({ phase: 'instruction', index: 0 })
    else if (phase === 'instruction') {
      if (!connected) remaining.current = connectDuration
      setProgress({ phase: connected ? 'quiz' : 'connect', index: 0 })
    } else if (phase === 'debrief') onFinish()
  }

  function answer(option: number) {
    if (paused || phase !== 'quiz') return
    remaining.current = answerDelay
    setSelected(option)
    setProgress({ phase: 'quiz-wait', index })
  }

  return <main className="dhcp-case" aria-label="Кейс 4 · DHCP" data-phase={phase} data-paused={paused}>
    <div className="dhcp-case__frame">
      {inLounge ? <TuesdayLoungeFrame /> : <div className="fiber-desk"><FiberOfficeCast /></div>}
    </div>
    {!inConsole && !transitioning && <SceneObjective goal="Разберись, почему роутер не выдаёт адреса" />}
    {inConsole && <section className="dhcp-console" data-quiz={showBottomPrompt} aria-label="SSH-консоль">
      <header>
        <span>SSH · DHCP</span>
        <SceneObjective goal="Разберись, почему роутер не выдаёт адреса"
          step={phase === 'connect' ? 'Подключение к роутеру' : inQuiz ? 'Ответь на вопросы' : 'Прочитай инструкцию'} />
      </header>
      {phase === 'instruction' && !connected && <p className="dhcp-console__line">
        <span className="dhcp-console__prompt">andrew # :</span><TerminalCursor />
      </p>}
      {phase === 'connect' && <div className="dhcp-console__session" aria-label="Подключение к домашнему роутеру">
        <p><span className="dhcp-console__prompt">andrew # :</span> <TerminalTyping text={connectCommand} start={180} /></p>
        <p className="dhcp-console__event" style={{ '--appear-after': '1150ms' } as CSSProperties}>Подключение к домашнему роутеру…</p>
        <p className="dhcp-console__event" style={{ '--appear-after': '1650ms' } as CSSProperties}>
          <span className="dhcp-console__prompt">router # :</span> Соединение установлено.<TerminalCursor />
        </p>
      </div>}
      {question && <div className="dhcp-console__quiz">
        {phase !== 'error' && <RouterJournal completed={index + (phase === 'quiz-result' ? 1 : 0)} />}
        <div className="dhcp-console__question" key={index}>
          <p className="dhcp-console__count">Вопрос {index + 1} из {dhcpQuestions.length}</p>
          <h1>{question.text}</h1>
          <div className="dhcp-console__answers">
            {question.options.map((option, number) => <button key={option} type="button" disabled={paused || phase !== 'quiz'}
              data-wrong={wrongAnswer && phase !== 'error' && selected === number ? true : undefined}
              onClick={() => answer(number)}>
              <span>{optionLabels[number]}.</span> {option}
            </button>)}
          </div>
        </div>
      </div>}
      {showBottomPrompt && <footer className="dhcp-console__footer">
        {phase === 'error' && <p className="dhcp-console__error" role="alert">Ошибка</p>}
        <p className="dhcp-console__bottom-prompt">
          <span className="dhcp-console__prompt">router # :</span>{phase === 'quiz-command' && command && <> <TerminalTyping text={command} /></>}<TerminalCursor />
        </p>
      </footer>}
    </section>}
    {line && <div className="dhcp-case__dialog" data-instruction={phase === 'instruction'}>
      <VNDialogBox key={`${phase}:${index}`} thought={{
        ...line, label: phase === 'instruction' ? 'Инструкция DHCP' : 'Разговор в офисе', blocked: paused, onNext: advance,
      }} />
    </div>}
    {transitioning && <div key={phase} className="dhcp-case__fade" aria-hidden="true"
      onAnimationEnd={() => setProgress({ phase: inLounge ? 'workplace-reveal' : 'briefing', index: 0 })} />}
  </main>
}
