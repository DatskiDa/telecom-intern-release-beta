import { DeveloperCaseSkip } from './components/SkipTransitionHint'
import { antennaPreview } from './data/antennaPreview'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

async function start() {
  const antennaDemo = import.meta.env.DEV && new URLSearchParams(location.search).get('preview') === 'antenna'
  const Scene = antennaDemo
    ? (await import('./components/AntennaPreview')).default
    : antennaPreview === 'home-wifi' ? (await import('./components/HomeWifi')).default
    : antennaPreview === 'station-tuesday' ? (await import('./components/StationTuesday')).default
    : antennaPreview
      ? (await import('./components/AntennaMonday')).default
      : (await import('./App')).App

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Scene />
      {(antennaPreview || antennaDemo) && <DeveloperCaseSkip onSkip={() => {
        const url = new URL(location.href)
        url.searchParams.delete('preview')
        location.assign(url)
      }} />}
    </StrictMode>,
  )
}

void start()
