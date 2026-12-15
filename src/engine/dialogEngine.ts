import type { DialogGraph, DialogNode, DialogStep } from '../types/engine'

export function getDialogNode(graph: DialogGraph, nodeId: string): DialogNode | undefined {
  return Object.hasOwn(graph, nodeId) ? graph[nodeId] : undefined
}

export function resolveDialogStep(graph: DialogGraph, nodeId: string, choiceId?: string): DialogStep {
  const node = getDialogNode(graph, nodeId)
  if (!node) return { kind: 'blocked' }

  if (node.onCompleteMode !== undefined) {
    return { kind: 'complete', mode: node.onCompleteMode }
  }

  const nextId = node.choices
    ? node.choices.find((choice) => choice.id === choiceId)?.nextId
    : node.nextId

  if (nextId === undefined || !getDialogNode(graph, nextId)) return { kind: 'blocked' }
  return { kind: 'advance', nodeId: nextId }
}
