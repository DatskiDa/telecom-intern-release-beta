import type { ReactNode } from 'react'
import './PhoneBrowser.css'

export function PhoneBrowser({ address, title, children, action, blocked, onBack, onClose }: {
  address: string
  title: string
  children: ReactNode
  action?: ReactNode
  blocked: boolean
  onClose?: (() => void) | undefined
  onBack: (() => void) | undefined
}) {
  return (
    <div className="phone-browser" data-site={address}>
      <div className="phone-browser__toolbar" aria-label="Панель браузера">
        {onClose
          ? <button type="button" aria-label="Закрыть вакансии" data-phone-target disabled={blocked} onClick={onClose}>×</button>
          : <button type="button" aria-label="Назад в браузере" disabled={blocked || !onBack} onClick={onBack}>‹</button>}
        <div className="phone-browser__address" aria-label="Адрес сайта">{address}</div>
      </div>
      <section className="phone-browser__page morning-phone__body" aria-label={title} tabIndex={0}>
        {children}
      </section>
      {action && <div className="phone-browser__actions">{action}</div>}
    </div>
  )
}
