export interface Item {
  id: number
  title: string
}

export function isItem(value: unknown): value is Item {
  return typeof value === 'object' && value !== null
    && 'id' in value && typeof value.id === 'number'
    && 'title' in value && typeof value.title === 'string'
}
