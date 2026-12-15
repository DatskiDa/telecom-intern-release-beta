import firstFrame from '../assets/case-01/van-1.png'
import secondFrame from '../assets/case-01/van-2.png'

export function AntennaJourneyVan() {
  return (
    <svg className="antenna-journey__service-van" viewBox="30 270 842 408" role="img" aria-label="Служебный фургон едет по дороге">
      <image href={firstFrame} width="887" height="887" />
      <image className="antenna-journey__van-frame" href={secondFrame} width="887" height="887" />
    </svg>
  )
}
