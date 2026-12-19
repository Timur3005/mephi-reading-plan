import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { setTimeout as sleep } from 'node:timers/promises'

const directApi = 'http://127.0.0.1:3010/items'
const proxyApi = 'http://127.0.0.1:5173/api/items'

const start = (cwd, script, args = []) =>
  spawn(process.execPath, [script, ...args], { cwd, stdio: 'inherit' })

async function stop(process) {
  if (process && process.exitCode === null && process.signalCode === null) {
    const exited = once(process, 'exit')
    process.kill()
    await exited
  }
}

async function request(url, body) {
  const options = { signal: AbortSignal.timeout(2500) }
  if (body !== undefined) {
    options.method = 'POST'
    options.headers = { 'Content-Type': 'application/json' }
    options.body = JSON.stringify(body)
  }
  return fetch(url, options)
}

async function ready(process, url) {
  for (let attempt = 0; attempt < 30; attempt++) {
    assert.equal(process.exitCode, null, 'Сервер завершился при запуске')
    assert.equal(process.signalCode, null, 'Сервер прерван при запуске')
    try {
      const response = await request(url)
      if (response.ok) return
    } catch {}
    await sleep(250)
  }
  throw new Error('Сервер не ответил: ' + url)
}

async function list(url) {
  const result = await request(url)
  assert.equal(result.status, 200)
  return result.json()
}

async function create(title) {
  const result = await request(proxyApi, { title })
  assert.equal(result.status, 201)
  return result.json()
}

function startBackend() {
  return start('server', 'dist/main.js')
}

let backend
let frontend
try {
  backend = startBackend()
  await ready(backend, directApi)

  frontend = start('client', 'node_modules/vite/bin/vite.js', [
    '--host', '127.0.0.1',
    '--port', '5173',
    '--strictPort',
  ])
  await ready(frontend, proxyApi)

  assert.deepEqual(await list(proxyApi), [])
  const first = await create('  Мастер и Маргарита  ')
  assert.equal(first.title, 'Мастер и Маргарита')
  assert.equal(typeof first.id, 'number')
  assert.deepEqual(await list(proxyApi), [first])
  console.log('PASS: GET, POST 201, повторный GET')

  for (const body of [{ title: '' }, { title: '   ' }, { title: 12 }, {}]) {
    const result = await request(directApi, body)
    assert.equal(result.status, 400)
    assert.deepEqual(await list(proxyApi), [first])
  }
  console.log('PASS: валидация POST и сохранность списка')

  const second = await create('Алгоритмы')
  assert.notEqual(second.id, first.id)
  assert.deepEqual(await list(directApi), [first, second])
  console.log('PASS: уникальные ID и порядок добавления')

  await stop(backend)
  const offline = await request(proxyApi, { title: 'Пропущенная запись' })
  assert.equal(offline.ok, false)
  const offlineGet = await request(proxyApi)
  assert.equal(offlineGet.ok, false)

  backend = startBackend()
  await ready(backend, directApi)
  assert.deepEqual(await list(proxyApi), [])
  const recovered = await create('Восстановленная запись')
  assert.deepEqual(await list(proxyApi), [recovered])
  console.log('PASS: отказ сервера и повторная работа через proxy')
} finally {
  await stop(frontend)
  await stop(backend)
}
