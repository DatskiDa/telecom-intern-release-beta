import { heroName } from '../data/heroIdentity'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import auditorium from '../assets/internship-auditorium.webp'
import home from '../assets/dining-room.webp'
import school from '../assets/morning-school.jpg'
import grip from '../assets/morning-phone-grip-cutout.webp'
import bedroom from '../assets/prologue-bedroom.webp'
import { firstBranchCases, internshipQuestions, internshipStory as story } from '../data/internshipStory'
import { TowerPhoto } from './PhoneCamera'
import type { CameraFrame } from './PhoneCamera'
import { clickToContinue, RevealingLine } from './VNDialogBox'
import { saveMobileCallsCheckpoint } from '../engine/internshipSave'
import { MobileCallsCase } from './MobileCallsCase'
import { DistrictCase } from './DistrictCase'
import './MorningPhone.css'
import './InternshipIntro.css'

export type InternshipStage = 'post' | 'comment' | 'verify' | 'checkThought' | 'parents' | 'dad' | 'arrival' | 'meeting' | 'invite'
  | 'marina' | 'student' | 'response' | 'later' | 'volunteers' | 'carDad' | 'carHero' | 'daySkip' | 'dayRetell' | 'calls' | 'dayDone' | 'form' | 'message' | 'monday' | 'case' | 'reflection' | 'advice' | 'salary' | 'ending'

type Stage = InternshipStage

interface SceneLine { place: string; speaker: string; text: string; action: string; next: Stage }

const center = 'Городской центр профориентации'

const lines: Partial<Record<Stage, SceneLine>> = {
  checkThought: { place: 'После уроков', speaker: 'Мысль героя', text: `(${story.checkThought})`, action: 'Показать приглашение дома', next: 'parents' },
  parents: { place: 'Вечером дома', speaker: 'Мысль героя', text: `(${story.parentsThought})`, action: 'Спросить папу', next: 'dad' },
  dad: { place: 'Вечером дома', speaker: 'Папа', text: story.dad, action: 'Четверг после уроков', next: 'arrival' },
  arrival: { place: 'Четверг · После уроков', speaker: 'Папа', text: story.arrival, action: 'Войти в зал', next: 'meeting' },
  meeting: { place: center, speaker: 'Андрей', text: story.meeting, action: 'Продолжить', next: 'marina' },
  marina: { place: center, speaker: 'Марина', text: story.marina, action: 'Продолжить', next: 'student' },
  student: { place: center, speaker: 'Школьник из зала', text: story.student, action: 'Продолжить', next: 'response' },
  response: { place: center, speaker: 'Андрей', text: story.response, action: 'Продолжить', next: 'later' },
  invite: { place: center, speaker: 'Андрей', text: story.invitation, action: 'Продолжить', next: 'volunteers' },
  volunteers: { place: center, speaker: 'Автор', text: 'Записаться решились пять человек. Герой поднял руку вместе с остальными.', action: 'Открыть анкету', next: 'form' },
  carDad: { place: 'Понедельник утром · В машине', speaker: 'Отец', text: story.carDad, action: 'Продолжить', next: 'carHero' },
  carHero: { place: 'Понедельник утром · В машине', speaker: heroName, text: story.carHero, action: 'Приехать в офис', next: 'monday' },
  dayRetell: { place: 'Понедельник вечером · В машине', speaker: heroName, text: 'Утром у нас вышла из строя основная линия. Андрей открыл карту и предложил восстановить звонки. Сначала я даже не понял, с чего начать…', action: 'Вернуться к началу задания', next: 'calls' },
  monday: { place: 'Понедельник · Каникулы', speaker: 'Андрей', text: story.monday, action: 'Разобрать район со слабой связью', next: 'case' },
  reflection: { place: 'После первого задания', speaker: heroName, text: story.heroAfterCase, action: 'Продолжить', next: 'advice' },
  advice: { place: 'После первого задания', speaker: 'Андрей', text: story.mentorAfterCase, action: 'Продолжить', next: 'salary' },
  salary: { place: 'После первого задания', speaker: 'Андрей', text: story.salaryAdvice, action: 'Продолжить', next: 'ending' },
}

function StoryPhone({ title, time, children, action }: {
  title: string
  time: string
  children: ReactNode
  action: ReactNode
}) {
  return (
    <div className="internship-phone">
      <div className="morning-phone-shot">
        <img className="morning-phone-shot__grip" src={grip} alt="" draggable={false} />
        <section className="morning-phone internship-phone__screen" aria-label="Телефон героя">
          <div className="morning-phone__status" aria-hidden="true">
            <time>{time}</time><span className="morning-phone__camera-dot" />
            <span className="morning-phone__indicators"><i className="morning-phone__signal-bars" /><i className="morning-phone__battery" /></span>
          </div>
          <div className="internship-phone__app">
            <header><h2>{title}</h2></header>
            <div className="internship-phone__scroll" tabIndex={0} aria-label={title}>{children}</div>
            <footer>{action}</footer>
          </div>
          <span className="morning-phone__gesture" aria-hidden="true" />
        </section>
      </div>
    </div>
  )
}

export function InternshipIntro({ photo, blocked, onFinish, resumeDay = false, initialStage, developerPreview = false, questionSent = false }: {
  photo: CameraFrame | undefined
  blocked: boolean
  resumeDay?: boolean
  questionSent?: boolean
  initialStage?: Stage
  developerPreview?: boolean
  onFinish: () => void
}) {
  const [stage, setStage] = useState<Stage>(() => initialStage ?? (resumeDay ? 'dayDone' : questionSent ? 'comment' : 'post'))
  const [savedDay, setSavedDay] = useState(resumeDay)
  const [answers, setAnswers] = useState<Record<number, number>>(() => initialStage && initialStage !== 'form' ? { 0: 0, 1: 0, 2: 0 } : {})
  const complete = internshipQuestions.every((_, index) => answers[index] !== undefined)
  const branch = complete ? 1 + internshipQuestions.reduce((id, _, index) => id * 2 + answers[index]!, 0) : undefined
  const root = useRef<HTMLElement>(null)
  const line = lines[stage]
  const atCenter = ['meeting', 'marina', 'student', 'response', 'volunteers'].includes(stage) || stage === 'invite' || stage === 'form' || stage === 'monday'
    || stage === 'case' || stage === 'reflection' || stage === 'advice' || stage === 'salary' || stage === 'ending'
  const background = atCenter ? auditorium : stage === 'dad' ? home
    : stage === 'message' ? bedroom : ['parents', 'later', 'carDad', 'carHero', 'daySkip', 'dayRetell', 'calls', 'dayDone'].includes(stage) ? undefined : school

  function next(value: Stage) {
    if (!blocked) setStage(stage === 'carHero' && value === 'monday' && branch === 1 ? 'daySkip' : value)
  }

  useEffect(() => {
    if (!blocked) root.current?.focus({ preventScroll: true })
  }, [stage, blocked])

  return (
    <main ref={root} tabIndex={-1} className="internship-story" data-stage={stage} data-branch={branch} data-blocked={blocked}
      aria-label="Продолжение пролога" onKeyDown={(event) => {
        if (blocked || !line || event.repeat || event.target !== event.currentTarget) return
        if (event.key !== 'Enter' && event.code !== 'Space') return
        event.preventDefault()
        next(line.next)
      }}>
      {(stage === 'carDad' || stage === 'carHero' || stage === 'dayRetell') && <div className="internship-story__car" aria-hidden="true" />}
      {stage === 'daySkip' && <section className="internship-story__card">
        <h2>Спустя 8 часов</h2>
        <button className="internship-primary" aria-label="Продолжить" disabled={blocked} onClick={() => next('dayRetell')}>⌄</button>
      </section>}
      {stage === 'later' && <section className="internship-story__card">
        <h2>Спустя час</h2>
        <button className="internship-primary" aria-label="Продолжить" disabled={blocked} onClick={() => next('invite')}>⌄</button>
      </section>}
      {background && <img className={questionSent && background === school ? 'internship-story__background school-daylight' : 'internship-story__background'} src={background} alt="" draggable={false} />}

      {stage === 'post' && <StoryPhone title="Городское сообщество" time="15:42"
        action={<button className="internship-primary" disabled={blocked} onClick={() => next('comment')}>Опубликовать фото и вопрос</button>}>
        <article className="internship-phone__card">
          <p className="internship-label">Новая запись</p>
          {photo && <TowerPhoto frame={photo} />}
          <p>{story.post}</p>
        </article>
      </StoryPhone>}

      {stage === 'comment' && <StoryPhone title={questionSent ? 'Городской чат' : 'Городское сообщество'} time={questionSent ? '14:30' : '15:44'}
        action={<button className="internship-primary" disabled={blocked} onClick={() => next('verify')}>Проверить страницу компании</button>}>
        {questionSent && <article className="internship-phone__card">
          <p>Ваш вопрос</p>
          {photo && <TowerPhoto frame={photo} />}
          <p>{story.post}</p>
        </article>}
        <article className="internship-phone__card internship-phone__notification">
          <p className="internship-label" role="status">Новый комментарий</p>
          <div className="internship-phone__person"><span aria-hidden="true">АК</span>
            <div><h3>Андрей К.</h3><small>Телеком-инженер</small></div>
          </div>
          {story.comment.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        </article>
      </StoryPhone>}

      {stage === 'verify' && <StoryPhone title="Северная сеть" time="15:45"
        action={<button className="internship-primary" disabled={blocked} onClick={() => next('checkThought')}>Убрать телефон</button>}>
        <article className="internship-phone__card internship-phone__event">
          <p className="internship-label">Объявление компании</p>
          <h3>Открытая встреча о профессиях</h3>
          <dl><dt>Когда</dt><dd>Четверг, после уроков</dd><dt>Где</dt><dd>{center}</dd></dl>
          <p>Школьники могут прийти с родителями.</p>
        </article>
      </StoryPhone>}

      {stage === 'message' && <StoryPhone title="Сообщения" time="16:08"
        action={<button className="internship-primary" disabled={blocked} onClick={() => next('carDad')}>В понедельник утром</button>}>
        <p className="internship-phone__date">На следующий день</p>
        {questionSent && <article className="internship-phone__card">
          <p>Ваш вопрос</p>
          {photo && <TowerPhoto frame={photo} />}
          <p>{story.post}</p>
        </article>}
        <article className="internship-phone__card internship-phone__notification">
          <div className="internship-phone__person"><span aria-hidden="true">АК</span><h3>Андрей К.</h3></div>
          <p>{story.message}</p>
        </article>
      </StoryPhone>}

      {line && <section key={stage} className="internship-story__dialog" aria-label={line.place}
        {...clickToContinue(blocked ? undefined : () => next(line.next))}>
        <p className="internship-label">{line.place}</p>
        {stage === 'monday' && branch === 1 && <small>План стажировки · кейсы {firstBranchCases.join(' → ')}</small>}
        <strong>{line.speaker}</strong>
        <p className="internship-story__line" tabIndex={0}><RevealingLine text={line.text} blocked={blocked} /></p>
        <button className="internship-primary" disabled={blocked} aria-label={line.action} onClick={() => next(line.next)}>
          {line.action === 'Продолжить' ? <span aria-hidden="true">⌄</span> : line.action}
        </button>
      </section>}

      {stage === 'form' && <form className="internship-story__card" onSubmit={(event) => {
        event.preventDefault()
        if (complete) next('message')
      }}>
        <p className="internship-label">{center}</p>
        <h2>Анкета на учебную стажировку</h2>
        <p>Неделя на каникулах. Участники в командах разберут учебный район.</p>
        <p>От выбора ответов зависит дальнейший сюжет и задания.</p>
        {internshipQuestions.map((question, index) => <fieldset key={question.text} disabled={blocked}>
          <legend>{question.text}</legend>
          {question.options.map((option, value) => <label key={option}>
            <input type="radio" name={`question-${index}`} checked={answers[index] === value}
              onChange={() => setAnswers((previous) => ({ ...previous, [index]: value }))} />
            {option}
          </label>)}
        </fieldset>)}
        <button className="internship-primary" disabled={blocked || !complete}>Отправить анкету</button>
      </form>}

      {stage === 'calls' && <MobileCallsCase blocked={blocked} onFinish={() => {
        if (!developerPreview) setSavedDay(saveMobileCallsCheckpoint())
        next('dayDone')
      }} />}
      {stage === 'dayDone' && <section className="internship-story__card">
        <h2>Первый день завершён</h2>
        <p>Мобильные звонки восстановлены. Андрей предложил завтра продолжить стажировку.</p>
        <p role="status">{developerPreview ? 'Предпросмотр сцены.' : savedDay ? 'Прогресс сохранён.' : 'Браузер не смог сохранить прогресс.'}</p>
        <button className="internship-primary" disabled={blocked} onClick={onFinish}>В главное меню</button>
      </section>}
      {stage === 'case' && <DistrictCase blocked={blocked} onFinish={() => next('reflection')} />}

      {stage === 'ending' && <section className="internship-story__card" aria-label="Конец первого кейса">
        <p className="internship-label">Вечером после стажировки</p>
        <h2>Мысли после стажировки</h2>
        <p><RevealingLine text={story.ending} blocked={blocked} /></p>
        <button className="internship-primary" disabled={blocked} onClick={onFinish}>В главное меню</button>
      </section>}
    </main>
  )
}
