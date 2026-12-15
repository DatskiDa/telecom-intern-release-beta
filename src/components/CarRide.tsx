import road from '../assets/center/road.webp'
import firstFrame from '../assets/center/car-drive-1.webp'
import secondFrame from '../assets/center/car-drive-2.webp'
import './CenterVisitScene.css'

export const carRideAssets = [road, firstFrame, secondFrame] as const

export function CarRide() {
  return <>
    <div className="center-visit__road" style={{ backgroundImage: `url("${road}")` }} aria-hidden="true" />
    <img className="center-visit__driving-car" src={firstFrame} alt="Машина едет" />
    <img className="center-visit__driving-car center-visit__driving-car--second" src={secondFrame} alt="" aria-hidden="true" />
    <div className="center-visit__travel-dots" aria-hidden="true"><span>...</span></div>
  </>
}
