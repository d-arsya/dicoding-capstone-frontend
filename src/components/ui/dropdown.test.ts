import { isValidElement } from 'react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { DropdownField } from './dropdown'

function findElements(
  node: ReactNode,
  predicate: (props: Record<string, unknown>) => boolean,
): Array<Record<string, unknown>> {
  const matches: Array<Record<string, unknown>> = []
  if (Array.isArray(node)) {
    for (const child of node) matches.push(...findElements(child, predicate))
    return matches
  }
  if (!isValidElement<Record<string, unknown>>(node)) return matches
  const props = node.props
  if (predicate(props)) matches.push(props)
  if ('children' in props) {
    matches.push(...findElements(props.children as ReactNode, predicate))
  }
  return matches
}

describe('DropdownField viewport containment', () => {
  it('configures Select.Positioner and Select.List to stay inside the viewport', () => {
    const tree = DropdownField({
      label: 'Bahan',
      options: [{ label: 'Mie Kuning', value: 'ing-1' }],
    })

    const positioners = findElements(
      tree,
      (props) => props.alignItemWithTrigger === false,
    )
    expect(positioners).toHaveLength(1)
    expect(positioners[0]?.collisionPadding).toBe(12)

    const popups = findElements(
      tree,
      (props) =>
        typeof props.className === 'string' &&
        props.className.includes('--available-width'),
    )
    expect(popups).toHaveLength(1)

    const lists = findElements(
      tree,
      (props) =>
        typeof props.className === 'string' &&
        props.className.includes('--available-height') &&
        props.className.includes('overflow-y-auto'),
    )
    expect(lists).toHaveLength(1)
  })
})
