import eveningView from '../assets/bathroom-window-view.png'
import morningView from '../assets/bathroom-window-morning.png'
import { heroName } from '../data/heroIdentity'
import { WindowAmbience } from './WindowAmbience'

export function BathroomWindowView({ morning = false, paused, onClose }: {
  morning?: boolean; paused: boolean; onClose: () => void
}) {
  return (
    <section className="dinner-scene prologue-room prologue-room--bathroom" aria-label="Вид из окна ванной">
      <div className="dinner-scene__stage">
        <div className="dinner-scene__room">
          <img className="dinner-scene__background" src={morning ? morningView : eveningView}
            alt={morning ? 'Зимний двор и вышка на рассвете' : 'Ночной зимний двор и вышка за окном'} draggable={false} />
          <WindowAmbience room="bathroomWindow" paused={paused} />
        </div>
      </div>
      <div className="vn-dialog-overlay">
        <button type="button" className="prologue-room__window-exit" disabled={paused}
          onClick={onClose} aria-keyshortcuts="E">Отойти от окна</button>
        <div className="vn-dialog" role="region" aria-label="Мысли у окна">
          <div className="vn-dialog__layout">
            <div className="vn-dialog__line">
              <div className="vn-dialog__bar"><p className="vn-dialog__speaker">{heroName}</p></div>
              <p className="vn-dialog__text">{morning
                ? 'Уже светает. Снег всё ещё падает, а над крышами виднеется вышка.'
                : 'Снег тихо падает на пустой двор… А вдалеке за домами мигает красный огонёк вышки.'}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
