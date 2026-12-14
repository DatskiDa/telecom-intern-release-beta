const checkpointKey = 'telecom-intern:mobile-calls-complete'

export function hasMobileCallsCheckpoint(): boolean {
  try { return localStorage.getItem(checkpointKey) === '1' }
  catch { return false }
}

export function saveMobileCallsCheckpoint(): boolean {
  try {
    localStorage.setItem(checkpointKey, '1')
    return true
  } catch { return false }
}
