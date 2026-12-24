/** Moves an item to the place of another one; everything in between shifts by one. */
export function moveItem<T>(items: T[], item: T, target: T) {
  const from = items.indexOf(item)
  const to = items.indexOf(target)
  if (from < 0 || to < 0 || from === to) return items
  const moved = items.toSpliced(from, 1)
  moved.splice(to, 0, item)
  return moved
}
