import { useEffect, useState } from 'react'
import { BookForm } from './components/BookForm'
import { BookList } from './components/BookList'
import { isItem } from './types'
import type { Item } from './types'

const itemsUrl = '/api/items'

async function fetchBooks(signal?: AbortSignal): Promise<Item[]> {
  const response = await fetch(itemsUrl, { signal })
  if (!response.ok) throw new Error('Не удалось загрузить список книг')

  const data: unknown = await response.json()
  if (!Array.isArray(data) || !data.every(isItem)) throw new Error('Некорректный ответ сервера')
  return data
}

export default function App() {
  const [books, setBooks] = useState<Item[]>([])
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading')
  const [refreshFailed, setRefreshFailed] = useState(false)
  const [query, setQuery] = useState('')
  const normalizedQuery = query.trim().toLowerCase()
  const visibleBooks = books.filter((book) => book.title.toLowerCase().includes(normalizedQuery))

  useEffect(() => {
    const controller = new AbortController()

    async function loadBooks() {
      try {
        const data = await fetchBooks(controller.signal)
        if (controller.signal.aborted) return

        setBooks(data)
        setStatus('loaded')
      } catch {
        if (!controller.signal.aborted) setStatus('error')
      }
    }

    void loadBooks()
    return () => controller.abort()
  }, [])

  async function addBook(title: string) {
    const response = await fetch(itemsUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title }),
    })
    if (!response.ok) throw new Error('Не удалось добавить книгу')

    const book: unknown = await response.json()
    if (!isItem(book)) throw new Error('Некорректный ответ сервера')
    setBooks((current) => [...current.filter((item) => item.id !== book.id), book])

    try {
      setBooks(await fetchBooks())
      setRefreshFailed(false)
    } catch {
      setRefreshFailed(true)
    }
  }

  return (
    <main>
      <h1>План чтения</h1>
      <section aria-labelledby="form-heading">
        <h2 id="form-heading">Добавить книгу</h2>
        <BookForm onAdd={addBook} disabled={status !== 'loaded'} />
      </section>
      <section aria-labelledby="list-heading">
        <h2 id="list-heading">Список книг</h2>
        {status === 'loading' && <p role="status">Загрузка книг…</p>}
        {status === 'error' && (
          <p role="alert" className="error">Не удалось загрузить список книг. Обновите страницу, чтобы повторить запрос.</p>
        )}
        {status === 'loaded' && (
          <>
            <label htmlFor="book-search">Поиск по названию</label>
            <input
              id="book-search"
              type="search"
              className="search-input"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {normalizedQuery && visibleBooks.length === 0
              ? <p role="status">Книги по этому запросу не найдены.</p>
              : <BookList books={visibleBooks} />}
            {refreshFailed && (
              <p role="alert" className="error">Список книг может быть устаревшим. Обновите страницу для синхронизации.</p>
            )}
          </>
        )}
      </section>
    </main>
  )
}
