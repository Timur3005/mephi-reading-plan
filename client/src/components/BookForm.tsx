import { useState } from 'react'
import type { FormEvent } from 'react'

interface BookFormProps {
  onAdd: (title: string) => Promise<void>
  disabled: boolean
}

export function BookForm({ onAdd, disabled }: BookFormProps) {
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const title = draft.trim()
    if (!title) {
      setError('Введите название книги.')
      return
    }

    setError('')
    setSubmitting(true)
    try {
      await onAdd(title)
      setDraft('')
    } catch {
      setError('Не удалось добавить книгу. Попробуйте ещё раз.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor="book-title">Название книги</label>
      <div className="form-controls">
        <input
          id="book-title"
          name="title"
          type="text"
          required
          value={draft}
          disabled={disabled || submitting}
          onChange={(event) => {
            setDraft(event.target.value)
            setError('')
          }}
          aria-describedby={error ? 'form-error' : undefined}
        />
        <button type="submit" disabled={disabled || submitting}>
          {submitting ? 'Добавление…' : 'Добавить'}
        </button>
      </div>
      {error && <p id="form-error" role="alert" className="error">{error}</p>}
    </form>
  )
}
