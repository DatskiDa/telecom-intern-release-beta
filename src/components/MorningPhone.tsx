import { sundayMessage, sundayReply } from '../data/sundayEvening'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { eventBus } from '../engine/eventBus'
import type { SfxName } from '../engine/soundSynth'
import { internshipStory } from '../data/internshipStory'
import grip from '../assets/morning-phone-grip-cutout.webp'
import { morningStory, phoneUnlockTiming, schoolInvitation } from '../data/morningStory'
import { PhoneBrowser } from './PhoneBrowser'
import { PhoneCamera, TowerPhoto } from './PhoneCamera'
import type { CameraFrame } from './PhoneCamera'
import { PhoneQueryTyping } from './PhoneQueryTyping'
import './MorningPhone.css'

export type PhoneScreen = 'drawing' | 'locked' | 'unlocking' | 'scanning' | 'unlocked' | 'home' | 'launch' | 'aim' | 'photo' | 'typing' | 'answer' | 'vacancySearch' | 'vacancies' | 'messenger' | 'chat' | 'chatSent' | 'schoolReply' | 'companyPage' | 'shareEvent' | 'dadDraft' | 'dadWaiting' | 'dadReply' | 'andreyList' | 'andreyMessage' | 'andreyTyping' | 'andreySent'

export type PhoneApp = 'camera' | 'vacancies' | 'messenger'

const phoneHints: Partial<Record<PhoneScreen, string>> = {}

interface MorningPhoneProps {
  screen: PhoneScreen
  objective?: ReactNode
  afterSchool?: boolean
  app: PhoneApp
  time?: string
  andreyConversation?: boolean
  useSceneBackdrop?: boolean
  blocked: boolean
  onNext: () => void
  onBack: (() => void) | undefined
  photo: CameraFrame | undefined
  onCapture: (frame: CameraFrame) => void
}

export function MorningPhone({ screen, objective, afterSchool = false, app, time = '07:35', andreyConversation = false, useSceneBackdrop = afterSchool, blocked, onNext, onBack, photo, onCapture }: MorningPhoneProps) {
  const [vacancyTyping, setVacancyTyping] = useState(false)
  const [chatStep, setChatStep] = useState<'start' | 'typing' | 'attached'>('start')
  const [peekApp, setPeekApp] = useState<'notes' | 'photos' | null>(null)
  const [peekChat, setPeekChat] = useState<'dad' | 'class' | null>(null)
  const phoneBody = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setPeekApp(null)
    setPeekChat(null)
  }, [screen])

  const batteryLevel = andreyConversation ? 37 : afterSchool ? 68 : app === 'camera' ? 94 : 88
  const signalLevel = andreyConversation ? 3 : app === 'camera' ? 4 : 3

  useLayoutEffect(() => {
    if ((['chat', 'chatSent', 'schoolReply', 'dadDraft', 'dadWaiting', 'dadReply', 'andreyTyping', 'andreySent'].includes(screen)) && phoneBody.current) {
      phoneBody.current.scrollTop = phoneBody.current.scrollHeight
    }
  }, [screen, chatStep])

  useEffect(() => {
    const screenSfx: Partial<Record<PhoneScreen, SfxName>> = {
      unlocked: 'phone_unlock',
      photo: 'phone_shutter',
      chatSent: 'phone_send',
      dadWaiting: 'phone_send',
      andreySent: 'phone_send',
      schoolReply: 'phone_notify',
      dadReply: 'phone_notify',
    }
    const sfx = screenSfx[screen]
    if (sfx) eventBus.emit('SFX_PLAY', { name: sfx })
  }, [screen])

  let title: string
  let body: ReactNode
  let action: string | undefined
  let address: string | undefined

  switch (screen) {
    case 'drawing':
      title = 'Телефон'
      body = null
      break
    case 'locked':
    case 'unlocking':
    case 'scanning':
    case 'unlocked':
      title = screen === 'unlocked' ? 'Телефон разблокирован' : 'Телефон заблокирован'
      body = <>
        <div className="phone-lock-face" aria-hidden="true">
          <svg viewBox="0 0 36 36" width="26" height="26" fill="none">
            <circle cx="18" cy="18" r="15" stroke="currentColor" strokeWidth="1.6" strokeDasharray="1.5 2.8" opacity="0.72" />
            <path d="M14.5 14v3M21.5 14v3M18 14.5v5h-1.2M14.5 22c1.2 1.2 5.8 1.2 7 0" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <div className="morning-phone__lock-clock">
          <span className="morning-phone__lock-day">{andreyConversation ? 'Воскресенье' : 'Понедельник'}</span>
          <time>{time}</time>
          <span className="morning-phone__lock-meta">
            <span>{andreyConversation ? '16 ноя' : '17 ноя'}</span>
            <span className="phone-lock-moon" aria-hidden="true">☾</span>
            <span>−6°</span>
          </span>
        </div>
        {(afterSchool || andreyConversation) && (
          <div className="phone-lock-notif" aria-hidden="true">
            <span className="phone-lock-notif__icon">✈</span>
            <div className="phone-lock-notif__text">
              <strong>{andreyConversation ? 'Андрей' : 'Городской чат'}</strong>
              <span>{andreyConversation ? 'Привет! Я Андрей, буду твоим…' : 'Андрей К.: Привет! Я Андрей…'}</span>
            </div>
            <time>сейчас</time>
          </div>
        )}
        <div className="phone-lock-bottom">
          <span className="phone-lock-shortcut" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" />
              <rect x="4" y="14" width="6" height="6" rx="1" /><path d="M14 14h2v2h-2zM18 14h2v2h-2zM14 18h6" />
            </svg>
          </span>
          <button type="button" className="morning-phone__fingerprint" aria-label="Разблокировать отпечатком"
            data-phone-target={screen === 'locked' ? true : undefined}
            aria-describedby={screen === 'locked' ? 'morning-phone-hint' : undefined}
            aria-busy={screen === 'unlocking' || screen === 'scanning'} disabled={blocked || screen !== 'locked'} onClick={onNext}>
            <span className="morning-phone__fingerprint-glow" aria-hidden="true" />
            <svg className="phone-fp-svg" viewBox="0 0 48 48" fill="none" aria-hidden="true">
              <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="1.6" strokeDasharray="34 10 18 12" />
              <circle cx="24" cy="24" r="15" stroke="currentColor" strokeWidth="1.6" strokeDasharray="24 9 22 10" />
              <circle cx="24" cy="24" r="10" stroke="currentColor" strokeWidth="1.6" strokeDasharray="18 8 14 8" />
              <circle cx="24" cy="24" r="5" stroke="currentColor" strokeWidth="1.6" />
            </svg>
            {screen !== 'locked' && <span className="morning-phone__fingerprint-thumb" aria-hidden="true" />}
          </button>
          <span className="phone-lock-shortcut" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
              <path d="M9 5l1.5-2h3L15 5h3.5A2.5 2.5 0 0 1 21 7.5v10a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5v-10A2.5 2.5 0 0 1 5.5 5H9zm3 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />
            </svg>
          </span>
        </div>
        <span className="vn-dialog__accessible-text" role="status">
          {screen === 'scanning' ? 'Сканирование отпечатка' : screen === 'unlocked' ? 'Отпечаток принят' : ''}
        </span>
      </>
      break
    case 'home':
    case 'launch':
      if (peekApp === 'notes') {
        title = 'Заметки'
        body = <div className="phone-peek-app phone-notes">
          <header className="phone-peek-app__header">
            <button type="button" className="phone-peek-app__back" disabled={blocked} onClick={() => setPeekApp(null)}>‹ Домой</button>
            <h2>Заметки</h2>
          </header>
          <article className="phone-note-card">
            <h3>На неделю</h3>
            <p>1. Доделать физику (задачи по оптике)</p>
            <p>2. Разобраться, чем вообще занимаются телеком-инженеры</p>
            <time>Сегодня, 07:15</time>
          </article>
          <article className="phone-note-card">
            <h3>Список покупок (мама)</h3>
            <p>Хлеб, молоко, мандарины к чаю</p>
            <time>Вчера</time>
          </article>
        </div>
        break
      }
      if (peekApp === 'photos') {
        title = 'Фото'
        body = <div className="phone-peek-app phone-photos">
          <header className="phone-peek-app__header">
            <button type="button" className="phone-peek-app__back" disabled={blocked} onClick={() => setPeekApp(null)}>‹ Домой</button>
            <h2>Галерея</h2>
          </header>
          <p className="phone-photos__month">Ноябрь</p>
          <div className="phone-photos__grid">
            {photo && (
              <figure className="phone-photos__item phone-photos__item--wide">
                <TowerPhoto frame={photo} />
                <figcaption>Вышка у дороги · 07:38</figcaption>
              </figure>
            )}
            <figure className="phone-photos__item phone-photos__stub phone-photos__stub--dinner">
              <span aria-hidden="true">🫖</span>
              <figcaption>Ужин дома</figcaption>
            </figure>
            <figure className="phone-photos__item phone-photos__stub phone-photos__stub--snow">
              <span aria-hidden="true">❄</span>
              <figcaption>Первый снег</figcaption>
            </figure>
          </div>
        </div>
        break
      }
      title = 'Приложения'
      body = <div className="morning-phone__home">
        <div className="morning-phone__home-clock" aria-label="Время и погода">
          <time>{time.slice(0, 2)}<span>:</span>{time.slice(3)}</time>
          <div className="phone-home-weather">
            <span>☾ −6°</span>
            <small>{andreyConversation ? 'Вс, 16 ноя' : 'Пн, 17 ноя'}</small>
          </div>
        </div>
        <button type="button" className="morning-phone__search-widget" disabled>
          <strong className="phone-google-g" aria-hidden="true">G</strong>
          <span className="phone-google-placeholder">Поиск Google</span>
          <span className="phone-google-tools" aria-hidden="true">
            <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
              <rect x="7.5" y="2.5" width="5" height="9" rx="2.5" /><path d="M5 9.5a5 5 0 0 0 10 0M10 14.5v3" />
            </svg>
            <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
              <rect x="3" y="4.5" width="14" height="11" rx="3" /><circle cx="10" cy="10" r="2.4" />
            </svg>
          </span>
        </button>
        <div className="morning-phone__apps">
        <button type="button" className="morning-phone__app-camera" disabled={blocked || screen !== 'home' || app !== 'camera'}
          data-phone-target={screen === 'home' && app === 'camera' ? true : undefined}
          aria-describedby={screen === 'home' && app === 'camera' ? 'morning-phone-hint' : undefined} onClick={onNext}>
          <i aria-hidden="true">
            <svg viewBox="0 0 32 32" width="70%" height="70%" fill="none">
              <circle cx="16" cy="16" r="10" fill="#18191d" />
              <circle cx="16" cy="16" r="6" fill="#293040" stroke="#475066" strokeWidth="1.5" />
              <circle cx="16" cy="16" r="2.5" fill="#0d1118" />
              <circle cx="14.2" cy="14.2" r="1.1" fill="#8bb4f8" opacity="0.8" />
              <circle cx="24" cy="8.5" r="1.4" fill="#d86452" />
            </svg>
          </i>Камера
        </button>
        <button type="button" className="morning-phone__app-messages" aria-label="Мессенджер"
          data-phone-target={screen === 'home' && app === 'messenger' ? true : undefined}
          disabled={blocked || screen !== 'home' || app !== 'messenger'} onClick={onNext}>
          <i aria-hidden="true">
            <svg viewBox="0 0 32 32" width="72%" height="72%" fill="none">
              <circle cx="16" cy="16" r="13" fill="#29a9eb" />
              <path d="M9.5 16.3l12.4-4.9c.6-.2 1.1.2.9.9l-2.1 10.1c-.2.7-.7.9-1.3.5l-3.6-2.7-1.7 1.7c-.2.2-.4.3-.8.3l.3-3.7 6.8-6.1c.3-.3-.1-.4-.4-.2l-8.4 5.3-3.6-1.1c-.8-.2-.8-.8.2-1.1z" fill="#fff" />
            </svg>
            {(afterSchool || andreyConversation) && <b className="phone-app-badge">1</b>}
          </i>Мессенджер
        </button>
        <button type="button" className="morning-phone__browser-app" aria-label="Браузер" disabled>
          <i aria-hidden="true"><span className="morning-phone__globe" /></i>Браузер
        </button>
        <span className="morning-phone__app-maps"><i aria-hidden="true">
          <svg viewBox="0 0 32 32" width="66%" height="66%" fill="none">
            <path d="M16 5a8 8 0 0 0-8 8c0 5.5 8 14 8 14s8-8.5 8-14a8 8 0 0 0-8-8z" fill="#ea4335" />
            <circle cx="16" cy="13" r="3.2" fill="#fff" />
          </svg>
        </i>Карты</span>
        <span className="morning-phone__app-clock"><i aria-hidden="true">
          <svg viewBox="0 0 32 32" width="66%" height="66%" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round">
            <circle cx="16" cy="16" r="10.5" strokeOpacity="0.88" /><path d="M16 10v6l4.5 2.5" />
          </svg>
        </i>Часы</span>
        <button type="button" className="morning-phone__app-vacancies" aria-label="hh.ru"
          data-phone-target={screen === 'home' && app === 'vacancies' ? true : undefined}
          disabled={blocked || screen !== 'home' || app !== 'vacancies'} onClick={onNext}>
          <i aria-hidden="true">hh</i>hh.ru
        </button>
        <button type="button" className="morning-phone__app-notes" aria-label="Заметки"
          disabled={blocked || screen !== 'home'} onClick={() => setPeekApp('notes')}>
          <i aria-hidden="true">
            <svg viewBox="0 0 32 32" width="64%" height="64%" fill="none" stroke="#5a4318" strokeWidth="2.2" strokeLinecap="round">
              <path d="M9 11h14M9 16h14M9 21h9" />
            </svg>
          </i>Заметки
        </button>
        <button type="button" className="morning-phone__app-photos" aria-label="Фото"
          disabled={blocked || screen !== 'home'} onClick={() => setPeekApp('photos')}>
          <i aria-hidden="true">
            <svg viewBox="0 0 32 32" width="70%" height="70%" fill="none">
              <path d="M16 5a5.5 5.5 0 0 1 0 11H16V5z" fill="#fbbc05" />
              <path d="M27 16a5.5 5.5 0 0 1-11 0v0h11z" fill="#4285f4" />
              <path d="M16 27a5.5 5.5 0 0 1 0-11h0v11z" fill="#34a853" />
              <path d="M5 16a5.5 5.5 0 0 1 11 0v0H5z" fill="#ea4335" />
            </svg>
          </i>Фото
        </button>
        <span className="morning-phone__app-settings"><i aria-hidden="true">⚙</i>Настройки</span>
        </div>
        <div className="phone-home-search-pill" aria-hidden="true">⌕ Поиск</div>
      </div>
      break
    case 'aim':
      title = 'Камера'
      body = <PhoneCamera blocked={blocked} onCapture={onCapture} />
      break
    case 'photo':
      address = 'google.com'
      title = 'Поиск по фото'
      body = photo && <TowerPhoto frame={photo} />
      action = 'Ввести запрос'
      break
    case 'typing':
      address = 'google.com'
      title = 'Поиск'
      body = <PhoneQueryTyping blocked={blocked} onSearch={onNext} />
      break
    case 'answer':
      address = 'google.com'
      title = 'Результаты поиска'
      body = <>
        <p className="morning-phone__query">{morningStory.towerQuery}</p>
        <article className="phone-browser__result">
          <h3 className="phone-browser__summary-label">Краткий ответ</h3>
          <p>{morningStory.installationAnswer}</p>
          <div className="phone-browser__callout">
            <h3>Почему вышка стоит именно здесь</h3>
            <p>За это отвечает <strong>телеком-инженер</strong>.</p>
          </div>
          <details className="phone-browser__details">
            <summary>Показать участников бригады</summary>
            <p>{morningStory.installationTeam}</p>
            <ul>{morningStory.installationJobs.map((job) => <li key={job}>{job}</li>)}</ul>
          </details>
        </article>
      </>
      action = 'Убрать телефон'
      break
    case 'vacancySearch':
      address = 'hh.ru'
      title = 'Вакансии'
      body = <div className="phone-hh-search">
        <div className="phone-hh-chips" aria-hidden="true">
          <span>Без опыта</span><span>Стажировка</span><span>Рядом</span>
        </div>
        {vacancyTyping
          ? <PhoneQueryTyping text={morningStory.vacancyQuery} blocked={blocked} onSearch={onNext} />
          : <button type="button" className="phone-hh-input" aria-label="Ввести запрос" data-phone-target
            disabled={blocked} onClick={() => setVacancyTyping(true)}>
            <span className="phone-hh-input__icon" aria-hidden="true">⌕</span>
            <span>Ввести запрос</span>
          </button>}
      </div>
      break
    case 'vacancies':
      address = 'hh.ru'
      title = 'Вакансии'
      body = <>
        <p className="morning-phone__query phone-hh-query">{morningStory.vacancyQuery}</p>
        <p className="morning-phone__muted">Найдено 4 вакансии</p>
        {morningStory.vacancies.map((vacancy) => (
          <article className="morning-phone__listing phone-hh-card" aria-labelledby={`vacancy-${vacancy.id}`} key={vacancy.id}>
            <h3 id={`vacancy-${vacancy.id}`}>{vacancy.title}</h3>
            <strong className="phone-hh-card__salary">{vacancy.salary}</strong>
            <p className="phone-hh-card__meta"><span>{vacancy.employer} ✓</span><span className="phone-hh-card__exp">{vacancy.experience}</span></p>
            <p>{vacancy.task}</p>
          </article>
        ))}
      </>
      break
    case 'andreyList':
      if (peekChat === 'dad') {
        title = 'Папа'
        body = <div className="phone-chat">
          <header className="phone-chat__header">
            <button type="button" className="phone-peek-app__back" disabled={blocked} onClick={() => setPeekChat(null)}>‹</button>
            <span className="phone-avatar phone-avatar--blue" aria-hidden="true">П</span>
            <div><h2>Папа</h2><span>был недавно</span></div>
          </header>
          <div className="phone-chat__messages">
            <article className="phone-bubble phone-bubble--in"><strong>Папа</strong><p>Обсудим дома</p><time>вчера</time></article>
            <article className="phone-bubble phone-bubble--out"><strong>Вы</strong><p>Хорошо, я уже дома</p><time>вчера ✓✓</time></article>
          </div>
        </div>
        break
      }
      title = 'Мессенджер'
      body = <div className="phone-messenger">
        <header className="phone-messenger__header">
          <h2>Telegram</h2>
          <span className="phone-tg-actions" aria-hidden="true"><span>⌕</span><span>⋮</span></span>
        </header>
        <div className="phone-messenger__list">
          <button type="button" className="phone-chat-row" aria-label="Андрей" data-phone-target disabled={blocked} onClick={onNext}>
            <span className="phone-avatar phone-avatar--teal" aria-hidden="true">А</span>
            <span className="phone-chat-row__body">
              <span className="phone-chat-row__top"><strong>Андрей</strong><time>{time}</time></span>
              <span className="phone-chat-row__preview">Привет! Я Андрей, буду твоим…</span>
            </span>
            <span className="phone-chat-row__badge" aria-hidden="true">1</span>
          </button>
          <button type="button" className="phone-chat-row phone-chat-row--secondary" disabled={blocked} onClick={() => setPeekChat('dad')}>
            <span className="phone-avatar phone-avatar--blue" aria-hidden="true">П</span>
            <span className="phone-chat-row__body">
              <span className="phone-chat-row__top"><strong>Папа</strong><time><b className="phone-tg-checks">✓✓</b> вчера</time></span>
              <span className="phone-chat-row__preview">Обсудим дома</span>
            </span>
          </button>
          <div className="phone-chat-row phone-chat-row--inactive" aria-hidden="true">
            <span className="phone-avatar phone-avatar--amber">ГЧ</span>
            <span className="phone-chat-row__body">
              <span className="phone-chat-row__top"><strong>Городской чат</strong><time>вчера</time></span>
              <span className="phone-chat-row__preview">Андрей К.: В субботу у нас…</span>
            </span>
          </div>
          <div className="phone-chat-row phone-chat-row--inactive" aria-hidden="true">
            <span className="phone-avatar phone-avatar--saved">🔖</span>
            <span className="phone-chat-row__body">
              <span className="phone-chat-row__top"><strong>Избранное</strong><time>Пт</time></span>
              <span className="phone-chat-row__preview">Фото · Вышка у дороги</span>
            </span>
          </div>
        </div>
        <span className="phone-tg-fab" aria-hidden="true">✎</span>
        <nav className="phone-tg-nav" aria-hidden="true">
          <span className="is-active"><b>💬</b>Чаты</span>
          <span><b>👤</b>Контакты</span>
          <span><b>⚙</b>Настр.</span>
        </nav>
      </div>
      break
    case 'andreyMessage':
    case 'andreyTyping':
    case 'andreySent':
      title = 'Андрей'
      body = <div className="phone-chat">
        <header className="phone-chat__header">
          <span className="phone-avatar phone-avatar--teal" aria-hidden="true">А</span>
          <div><h2>{title}</h2><span>в сети</span></div>
        </header>
        <div className="phone-chat__messages">
          <article className="phone-bubble phone-bubble--in">
            <strong>Андрей</strong>
            <p>{sundayMessage}</p>
            <time>{time}</time>
          </article>
          {screen === 'andreySent' && (
            <article className="phone-bubble phone-bubble--out">
              <strong>Вы</strong>
              <p>{sundayReply}</p>
              <time>{time} ✓✓</time>
            </article>
          )}
        </div>
        {screen === 'andreyMessage' && (
          <div className="phone-chat__composer">
            <button type="button" className="phone-chat__compose-btn" data-phone-target
              disabled={blocked} onClick={onNext}>Ответить</button>
          </div>
        )}
        {screen === 'andreyTyping' && <PhoneQueryTyping text={sundayReply} submitLabel="Отправить" blocked={blocked} onSearch={onNext} />}
        {screen === 'andreySent' && (
          <button type="button" className="morning-story-button phone-chat__close" data-phone-target
            disabled={blocked} onClick={onNext}>Закрыть телефон</button>
        )}
      </div>
      break
    case 'messenger':
      if (peekChat === 'dad') {
        title = 'Папа'
        body = <div className="phone-chat">
          <header className="phone-chat__header">
            <button type="button" className="phone-peek-app__back" disabled={blocked} onClick={() => setPeekChat(null)}>‹</button>
            <span className="phone-avatar phone-avatar--blue" aria-hidden="true">П</span>
            <div><h2>Папа</h2><span>в сети</span></div>
          </header>
          <div className="phone-chat__messages">
            <article className="phone-bubble phone-bubble--in"><strong>Папа</strong><p>Не забудь ключи и шапку, на улице минус</p><time>07:20</time></article>
            <article className="phone-bubble phone-bubble--out"><strong>Вы</strong><p>Взял, уже иду</p><time>07:22 ✓✓</time></article>
          </div>
        </div>
        break
      }
      if (peekChat === 'class') {
        title = 'Класс 9Б'
        body = <div className="phone-chat">
          <header className="phone-chat__header">
            <button type="button" className="phone-peek-app__back" disabled={blocked} onClick={() => setPeekChat(null)}>‹</button>
            <span className="phone-avatar phone-avatar--purple" aria-hidden="true">9Б</span>
            <div><h2>Класс 9Б</h2><span>26 участников</span></div>
          </header>
          <div className="phone-chat__messages">
            <article className="phone-bubble phone-bubble--in"><strong>Артём</strong><p>Кто сделал физику? У меня сопротивление получилось в километрах 💀</p><time>21:40</time></article>
            <article className="phone-bubble phone-bubble--in"><strong>Оля</strong><p>Классика 😂 принесу тетрадь до звонка</p><time>21:42</time></article>
          </div>
        </div>
        break
      }
      title = 'Мессенджер'
      body = <div className="phone-messenger">
        <header className="phone-messenger__header">
          <h2>Telegram</h2>
          <span className="phone-tg-actions" aria-hidden="true"><span>⌕</span><span>⋮</span></span>
        </header>
        <div className="phone-messenger__list">
          <button type="button" className="phone-chat-row" aria-label="Городской чат" data-phone-target disabled={blocked} onClick={onNext}>
            <span className="phone-avatar phone-avatar--amber" aria-hidden="true">ГЧ</span>
            <span className="phone-chat-row__body">
              <span className="phone-chat-row__top"><strong>Городской чат</strong><time>{time}</time></span>
              <span className="phone-chat-row__preview">{afterSchool ? 'Андрей К.: Привет! Я Андрей…' : 'Максим: На остановке повесили…'}</span>
            </span>
            {afterSchool && <span className="phone-chat-row__badge" aria-hidden="true">1</span>}
          </button>
          <button type="button" className="phone-chat-row phone-chat-row--secondary" disabled={blocked} onClick={() => setPeekChat('dad')}>
            <span className="phone-avatar phone-avatar--blue" aria-hidden="true">П</span>
            <span className="phone-chat-row__body">
              <span className="phone-chat-row__top"><strong>Папа</strong><time><b className="phone-tg-checks">✓✓</b> 07:22</time></span>
              <span className="phone-chat-row__preview">Взял, уже иду</span>
            </span>
          </button>
          <button type="button" className="phone-chat-row phone-chat-row--secondary" disabled={blocked} onClick={() => setPeekChat('class')}>
            <span className="phone-avatar phone-avatar--purple" aria-hidden="true">9Б</span>
            <span className="phone-chat-row__body">
              <span className="phone-chat-row__top"><strong>Класс 9Б</strong><time>вчера</time></span>
              <span className="phone-chat-row__preview">Оля: Классика 😂 принесу…</span>
            </span>
          </button>
          <div className="phone-chat-row phone-chat-row--inactive" aria-hidden="true">
            <span className="phone-avatar phone-avatar--saved">🔖</span>
            <span className="phone-chat-row__body">
              <span className="phone-chat-row__top"><strong>Избранное</strong><time>Пт</time></span>
              <span className="phone-chat-row__preview">Расписание уроков</span>
            </span>
          </div>
        </div>
        <span className="phone-tg-fab" aria-hidden="true">✎</span>
        <nav className="phone-tg-nav" aria-hidden="true">
          <span className="is-active"><b>💬</b>Чаты</span>
          <span><b>👤</b>Контакты</span>
          <span><b>⚙</b>Настр.</span>
        </nav>
      </div>
      break
    case 'schoolReply':
      title = 'Городской чат'
      body = <div className="phone-chat">
        <header className="phone-chat__header">
          <span className="phone-avatar phone-avatar--amber" aria-hidden="true">ГЧ</span>
          <div><h2>{title}</h2><span>142 участника</span></div>
        </header>
        <div className="phone-chat__messages morning-phone__thread">
          <article className="phone-bubble phone-bubble--out" aria-label="Ваш вопрос">
            <strong>Вы</strong>
            {photo && <TowerPhoto frame={photo} />}
            <p>{internshipStory.post}</p>
            <time>07:42 ✓✓</time>
          </article>
          <article className="phone-bubble phone-bubble--in" aria-label="Ответ Андрея">
            <strong>Андрей К.</strong>
            <small className="phone-bubble__reply-tag">↩ Ответ на ваш вопрос</small>
            {schoolInvitation.reply.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            <button type="button" className="phone-link-card" aria-label="Сайт «Северной сети»" data-phone-target disabled={blocked}
              onClick={onNext}>
              <span className="phone-link-card__domain">{schoolInvitation.site}</span>
              <strong>Сайт «Северной сети»</strong>
            </button>
            <time>{time}</time>
          </article>
        </div>
      </div>
      break
    case 'companyPage':
      address = schoolInvitation.site
      title = schoolInvitation.title
      body = <article className="phone-event">
        <header><p>{schoolInvitation.company}</p><h2>{title}</h2></header>
        <dl>
          <dt>Когда</dt><dd>{schoolInvitation.time}</dd>
          <dt>Где</dt><dd>{schoolInvitation.place}<br />{schoolInvitation.address}</dd>
        </dl>
        <section><h3>Что будет</h3><p>{schoolInvitation.program}</p></section>
        <section><h3>Участие</h3><p>{schoolInvitation.participation}</p></section>
      </article>
      action = 'Поделиться'
      break
    case 'shareEvent':
      title = 'Поделиться ссылкой'
      body = <div className="phone-share-sheet">
        <div className="phone-share-sheet__handle" aria-hidden="true" />
        <h2>{title}</h2>
        <div className="phone-share-sheet__preview">
          <strong>{schoolInvitation.title}</strong>
          <span>{schoolInvitation.site}</span>
        </div>
        <p className="phone-share-sheet__label">Мессенджер</p>
        <div className="phone-share-sheet__contacts">
          <button type="button" className="phone-share-contact" aria-label="Папа" data-phone-target disabled={blocked} onClick={onNext}>
            <span className="phone-avatar phone-avatar--blue" aria-hidden="true">П</span>
            <span>Папа</span>
          </button>
          <span className="phone-share-contact phone-share-contact--inactive" aria-hidden="true">
            <span className="phone-avatar phone-avatar--amber">ГЧ</span>
            <span>Городской</span>
          </span>
          <span className="phone-share-contact phone-share-contact--inactive" aria-hidden="true">
            <span className="phone-avatar phone-avatar--purple">9Б</span>
            <span>Класс 9Б</span>
          </span>
        </div>
      </div>
      break
    case 'dadDraft':
    case 'dadWaiting':
    case 'dadReply':
      title = 'Папа'
      body = <div className="phone-chat">
        <header className="phone-chat__header">
          <span className="phone-avatar phone-avatar--blue" aria-hidden="true">П</span>
          <div><h2>{title}</h2><span>{screen === 'dadWaiting' ? 'печатает…' : 'в сети'}</span></div>
        </header>
        <div className="phone-chat__messages">
          <article className="phone-bubble phone-bubble--out" aria-label="Превью ссылки">
            <div className="phone-link-card phone-link-card--static">
              <span className="phone-link-card__domain">{schoolInvitation.site}</span>
              <strong>{schoolInvitation.title}</strong>
            </div>
            {screen !== 'dadDraft' && <>
              <strong>Вы</strong>
              <p>{schoolInvitation.messageToDad}</p>
              <time>{time} ✓✓</time>
            </>}
          </article>
          {screen === 'dadWaiting' && (
            <div className="phone-bubble phone-bubble--in phone-bubble--typing" aria-hidden="true">
              <span /><span /><span />
            </div>
          )}
          {screen === 'dadReply' && (
            <article className="phone-bubble phone-bubble--in" role="status">
              <strong>Папа</strong>
              <p>{schoolInvitation.dadReply}</p>
              <time>{time}</time>
            </article>
          )}
        </div>
        {screen === 'dadDraft' && <PhoneQueryTyping text={schoolInvitation.messageToDad} submitLabel="Отправить" blocked={blocked} onSearch={onNext} />}
        {screen === 'dadReply' && (
          <button type="button" className="morning-story-button phone-chat__close" data-phone-target disabled={blocked}
            onClick={onNext}>Закрыть телефон</button>
        )}
      </div>
      break
    case 'chat':
    case 'chatSent':
      title = 'Городской чат'
      body = <div className="phone-chat">
        <header className="phone-chat__header">
          <span className="phone-avatar phone-avatar--amber" aria-hidden="true">ГЧ</span>
          <div><h2>{title}</h2><span>142 участника</span></div>
        </header>
        <div className="phone-chat__messages">
          {morningStory.chatHistory.map(({ author, text }, idx) => (
            <article className="phone-bubble phone-bubble--in" key={author}>
              <strong>{author}</strong>
              <p>{text}</p>
              <time>{idx === 0 ? '07:18' : '07:21'}</time>
            </article>
          ))}
          {screen === 'chatSent' && (
            <article className="phone-bubble phone-bubble--out" role="status">
              <strong>Вы</strong>
              {photo && <TowerPhoto frame={photo} />}
              <p>{internshipStory.post}</p>
              <time>{time} ✓✓</time>
            </article>
          )}
        </div>
        {screen === 'chatSent' && (
          <button type="button" className="morning-story-button phone-chat__close" data-phone-target
            disabled={blocked} onClick={onNext}>Убрать телефон</button>
        )}
        {screen === 'chat' && chatStep === 'start' && (
          <div className="phone-chat__composer">
            <button type="button" className="phone-chat__compose-btn" data-phone-target
              disabled={blocked} onClick={() => setChatStep('typing')}>Ввести запрос</button>
          </div>
        )}
        {screen === 'chat' && chatStep === 'typing' && <PhoneQueryTyping text={internshipStory.post}
          submitLabel="Прикрепить фото" blocked={blocked} onSearch={() => setChatStep('attached')} />}
        {screen === 'chat' && chatStep === 'attached' && photo && <section className="phone-chat__draft" aria-label="Черновик">
          <p>{internshipStory.post}</p>
          <TowerPhoto frame={photo} />
          <button type="button" className="morning-story-button" data-phone-target
            disabled={blocked} onClick={onNext}>Отправить</button>
        </section>}
      </div>
      break
  }

  const footer = action && <button type="button" className="morning-story-button" data-phone-target
    aria-describedby={phoneHints[screen] ? "morning-phone-hint" : undefined}
    disabled={blocked} autoFocus onClick={onNext}>{action}</button>
  const hint = phoneHints[screen]
  const instruction = hint && <p id="morning-phone-hint" className="morning-phone__hint" aria-live="polite">{hint}</p>

  const currentUnlockTimes = {
    '--fingerprint-contact-time': `${phoneUnlockTiming.contact}ms`,
    '--fingerprint-scan-time': `${phoneUnlockTiming.scan}ms`,
    '--fingerprint-confirm-time': `${phoneUnlockTiming.confirm}ms`,
  } as CSSProperties

  return (
    <div className="morning-phone-overlay" data-screen={screen} data-objective={Boolean(objective)} data-after-school={afterSchool} data-scene-backdrop={useSceneBackdrop} data-blocked={blocked} style={currentUnlockTimes}>
      {objective}
      <div className="morning-phone-shot">
        <img className="morning-phone-shot__grip" src={grip} alt="" draggable={false} aria-hidden="true" />
        <section className="morning-phone" data-screen={screen} data-peek-chat={Boolean(peekChat) || undefined} data-browser={Boolean(address)} aria-label={title}>
          <div className="morning-phone__status" aria-hidden="true">
            <time>{['locked', 'unlocking', 'scanning', 'unlocked'].includes(screen) ? 'TELE2' : time}</time><span className="morning-phone__camera-dot" />
            <span className="morning-phone__indicators" data-signal={signalLevel} data-low-battery={batteryLevel <= 40}>
              <span className="morning-phone__lte">5G</span>
              <i className="morning-phone__signal-bars" />
              <span>{batteryLevel}%</span>
              <i className="morning-phone__battery" style={{ '--battery-level': `${batteryLevel}%` } as CSSProperties} />
            </span>
          </div>
          {address ? (
            <PhoneBrowser key={screen} address={address} blocked={blocked} title={title} onBack={onBack} onClose={screen === 'vacancies' ? onNext : undefined} action={footer}>
              {screen !== 'companyPage' && <h2 className="phone-browser__title">
                <strong>{address === 'google.com' ? 'Google' : 'hh.ru'}</strong>
                <span>{title}</span>
              </h2>}
              {instruction}
              {body}
            </PhoneBrowser>
          ) : <div ref={phoneBody} key={`${screen}-${peekApp ?? peekChat ?? ''}`} className="morning-phone__body morning-phone__system" tabIndex={0}>{instruction}{body}</div>}
          <span className="morning-phone__gesture" aria-hidden="true" />
        </section>
        <span className="morning-phone-shot__thumb" aria-hidden="true" />
      </div>
    </div>
  )
}
