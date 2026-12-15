import { meetingContact, meetingQuestions } from '../data/meetingForm'
import { useGameStore } from '../store/gameStore'
import { SceneObjective } from './SceneObjective'

export function MeetingForm({ paused }: { paused: boolean }) {
  const answers = useGameStore((state) => state.centerVisit?.meetingAnswers)
  const choose = useGameStore((state) => state.chooseMeetingAnswer)
  const submit = useGameStore((state) => state.submitMeetingForm)
  const complete = meetingQuestions.every(({ id }) => answers?.[id] !== undefined)

  return <div className="center-meeting__paper-layer">
    <SceneObjective goal="Запишись на стажировку"
      step={complete ? 'Сдай бланк' : 'Ответь на три вопроса анкеты'} />
    <form className="center-meeting__paper" aria-labelledby="meeting-form-heading" onSubmit={(event) => {
      event.preventDefault()
      submit()
    }}>
      <h1 id="meeting-form-heading">Анкета стажёра</h1>
      <dl>
        <div><dt>Имя</dt><dd>{meetingContact.name}</dd></div>
        <div><dt>Мессенджер</dt><dd>{meetingContact.messenger}</dd></div>
      </dl>
      {meetingQuestions.map(({ id, text, options }) => <fieldset key={id} disabled={paused}>
        <legend>{text}</legend>
        {options.map((option, index) => {
          const value = index === 0 ? 0 : 1
          return <label key={option}>
            <input type="radio" name={id} checked={answers?.[id] === value} onChange={() => choose(id, value)} />
            {option}
          </label>
        })}
      </fieldset>)}
      <button type="submit" className="morning-story-button" disabled={paused || !complete}>Сдать бланк</button>
    </form>
  </div>
}
