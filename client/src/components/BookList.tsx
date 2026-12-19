import type { Item } from '../types'

export function BookList({ books }: { books: Item[] }) {
  if (books.length === 0) {
    return <p role="status">Список книг пока пуст.</p>
  }

  return (
    <ul>
      {books.map((book) => <li key={book.id}>{book.title}</li>)}
    </ul>
  )
}
