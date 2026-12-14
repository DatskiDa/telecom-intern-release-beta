import { callsInitialQueue, callsLines, callsRoutes } from '../data/callsCase'
import type { CallsCommand, CallsLineState, CallsRoute, CallsState } from '../types/engine'

export function newCallsState(): CallsState {
  const line = (): CallsLineState => ({
    added: 0, checked: false, loadKnown: false, limitKnown: false, journal: [],
  })
  return { А: line(), Б: line(), В: line(), Г: line(), Д: line(), Е: line() }
}

export function callsQueue(state: CallsState) {
  return callsRoutes.reduce((queue, route) => queue - state[route].added, callsInitialQueue)
}

export function checkCalls(state: CallsState) {
  const remaining = callsQueue(state)
  return { complete: remaining === 0, remaining }
}

function callsLineMetrics(state: CallsState, route: CallsRoute) {
  const line = callsLines[route]
  if (!line) return null
  const load = line.load + state[route].added
  return { load, limit: line.limit, free: line.limit - load }
}

export function commandNeedsNumber(command: CallsCommand | '') {
  return command === 'ДОБАВИТЬ' || command === 'УБРАТЬ'
}

export function runCallsCommand(state: CallsState, route: CallsRoute, command: CallsCommand, input = ''): CallsState {
  const prior = state[route]
  const line = callsLineMetrics(state, route)
  const next = { ...prior }
  const numeric = commandNeedsNumber(command)
  const amount = Number(input)
  const request = numeric && input ? `${command} ${input}` : command
  let response: string
  let error = false
  function reject(reason: string) {
    error = true
    return `Команда отклонена: ${reason}`
  }

  if (command === 'ПРОВЕРИТЬ') {
    next.checked = true
    response = line ? 'Линия исправна.' : 'Линия неисправна.'
  } else if (!prior.checked) {
    response = reject('сначала выполни команду ПРОВЕРИТЬ')
  } else if (!line) {
    next.checked = true
    response = reject('линия неисправна')
  } else if (command === 'НАГРУЗКА') {
    next.loadKnown = true
    response = `Нагрузка: ${line.load}`
  } else if (command === 'ПРЕДЕЛ') {
    next.limitKnown = true
    response = `Предел: ${line.limit}`
  } else if (!/^\d+$/.test(input) || !Number.isSafeInteger(amount) || amount <= 0) {
    response = reject('введи положительное целое число')
  } else if (command === 'ДОБАВИТЬ') {
    if (!prior.loadKnown || !prior.limitKnown) response = reject('сначала выполни команды НАГРУЗКА и ПРЕДЕЛ')
    else if (amount > line.free) response = reject(`свободная ёмкость линии: ${line.free}`)
    else if (amount > callsQueue(state)) response = reject('число больше остатка очереди')
    else {
      next.added += amount
      response = `Команда выполнена. Добавлено: ${amount}`
    }
  } else if (amount > prior.added) {
    response = reject('можно снять только собственную добавленную нагрузку')
  } else {
    next.added -= amount
    response = `Команда выполнена. Убрано: ${amount}`
  }

  next.journal = [...prior.journal, { request, response, error }]
  return { ...state, [route]: next }
}
