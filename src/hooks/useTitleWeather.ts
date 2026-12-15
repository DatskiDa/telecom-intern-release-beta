import { useEffect, useMemo, useState } from 'react'

const rainCodes = new Set([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99])
const snowCodes = new Set([71, 73, 75, 77, 85, 86])
export function useTitleWeather() {
  const [now, setNow] = useState(() => new Date())
  const [weatherCode, setWeatherCode] = useState<number>()

  useEffect(() => {
    const update = () => setNow(new Date())
    const timer = window.setInterval(update, 1000)
    document.addEventListener('visibilitychange', update)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const params = new URLSearchParams({
      latitude: '55.75',
      longitude: '37.62',
      current: 'weather_code',
    })
    let loading = false

    async function refresh() {
      if (loading || document.hidden) return
      loading = true
      try {
        const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, { signal: controller.signal })
        if (!response.ok) throw new Error('Weather request failed')
        const data = await response.json()
        const code = data.current?.weather_code
        if (!Number.isInteger(code)) throw new Error('Weather response incomplete')
        if (!controller.signal.aborted) setWeatherCode(code)
      } catch {
        if (!controller.signal.aborted) setWeatherCode(undefined)
      } finally {
        loading = false
      }
    }

    void refresh()
    const timer = window.setInterval(refresh, 5 * 60 * 1000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      controller.abort()
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])

  const formatter = useMemo(() => new Intl.DateTimeFormat('ru-RU', {
    hour: '2-digit', minute: '2-digit',
  }), [])
  const daylight = now.getHours() >= 7 && now.getHours() < 19
  const code = weatherCode
  const precipitation = code !== undefined && snowCodes.has(code) ? 'snow'
    : code !== undefined && rainCodes.has(code) ? 'rain' : 'none'
  const cloudy = code !== undefined && code >= 2

  return {
    time: formatter.format(now), daylight, precipitation, cloudy,
  }
}
