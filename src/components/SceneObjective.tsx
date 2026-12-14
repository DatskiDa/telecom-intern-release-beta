import './SceneObjective.css'

export function SceneObjective({ goal, step }: { goal: string; step?: string }) {
  return (
    <aside className="scene-objective" aria-label="Текущая цель">
      <div role="status">
        <span className="scene-objective__label">Главная цель</span>
        <p className="scene-objective__goal">{goal}</p>
        {step && <p className="scene-objective__step">{step}</p>}
      </div>
    </aside>
  )
}
