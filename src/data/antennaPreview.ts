const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null
const preview = import.meta.env.DEV || params?.get('dev') === '1' ? params?.get('preview') : null

export const antennaPreview = preview === 'home-wifi' || preview === 'station-tuesday' || preview === 'antenna-monday' || preview === 'antenna-task' || preview === 'antenna-office'
  ? preview : null
