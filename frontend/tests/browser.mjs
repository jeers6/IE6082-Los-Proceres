import assert from 'node:assert/strict'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, createReadStream, readFileSync } from 'node:fs'

const browser = [
  process.env.CAMPUS_BROWSER,
  ...[process.env.ProgramFiles, process.env['ProgramFiles(x86)']].filter(Boolean)
    .flatMap(directory => ['Google/Chrome/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe'].map(executable => path.join(directory, executable))),
  '/usr/bin/chromium', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find(file => file && existsSync(file))
if (!browser) throw Error('Configura CAMPUS_BROWSER con la ruta a Chromium.')
const temporary = mkdtempSync(path.join(os.tmpdir(), 'campus-test-'))
const dist = path.join(temporary, 'dist')
const build = spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--outDir', dist], {
  env: { ...process.env, VITE_CAMPUS_DEMO: 'true', VITE_SUPABASE_URL: 'https://campus-test.invalid', VITE_SUPABASE_ANON_KEY: 'campus-fixture', VITE_GOOGLE_AUTH_ENABLED: 'false' },
  encoding: 'utf8',
})
if (build.status !== 0) throw Error(build.stderr || build.stdout)
const server = http.createServer((request, response) => {
  const route = new URL(request.url, 'http://localhost').pathname
  const file = path.join(dist, path.extname(route) ? route : 'index.html')
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' }
  if (!file.startsWith(dist + path.sep) || !existsSync(file)) { response.writeHead(404).end(); return }
  response.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream')
  createReadStream(file).pipe(response)
})
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
async function until(check, context) {
  for (let attempt = 0; attempt < 100; attempt++) {
    try { if (await check()) return } catch { /* Puede estar cambiando el documento. */ }
    await sleep(75)
  }
  throw Error('Tiempo de espera: ' + context)
}

await new Promise((resolve, reject) => {
  server.once('error', reject)
  server.listen(0, '127.0.0.1', resolve)
})
const origin = 'http://127.0.0.1:' + server.address().port
const chrome = spawn(browser, ['--headless=new','--remote-debugging-port=0','--user-data-dir=' + path.join(temporary,'profile'),'--no-first-run','--disable-background-networking','about:blank'], { stdio: 'ignore', windowsHide: true })
let socket
try {
  const devtools = path.join(temporary, 'profile', 'DevToolsActivePort')
  await until(() => existsSync(devtools), 'Chrome')
  const port = readFileSync(devtools,'utf8').split(/\r?\n/)[0]
  const targets = await fetch('http://127.0.0.1:' + port + '/json/list').then((response) => response.json())
  socket = new WebSocket(targets.find((item) => item.type === 'page').webSocketDebuggerUrl)
  await new Promise((resolve, reject) => { socket.addEventListener('open', resolve); socket.addEventListener('error', reject) })
  const requests = new Map()
  const exceptions = []
  const newsId = '37eab08f-c6c2-4cac-987b-c2a29553351e'
  const created_at = '2026-11-17T12:00:00Z'
  const fixtures = {
    news: [{ id: newsId, created_at, title: 'Feria científica de prueba', category: 'evento', published: true, publish_date: '2026-11-17', content: 'Detalle de la feria.' }],
    announcements: [],
    school_events: [{ id: 'event-test', created_at, published: true, title: 'Jornada de prueba', event_on: '2099-11-17', description: 'Actividad de prueba' }],
    portal_settings: [{ show_events: true, show_announcements: true }],
    gallery_images: [{ id: 'image-test', created_at, published: true, title: 'Instalaciones de prueba', category: 'infraestructura', storage_path: 'fixture.webp', description: 'Descripción de prueba' }],
    profiles: { full_name: 'Cuenta de prueba', role: 'estudiante' },
    class_assignments: [],
    student_tasks: [],
    student_subjects: [],
    student_preferences: [],
  }
  const user = { id: 'aceab08f-c6c2-4cac-987b-c2a29553351e', email: 'student@example.invalid', email_confirmed_at: '2026-11-17T12:00:00Z', aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '2026-11-17T12:00:00Z' }
  const jwtPart = (item) => Buffer.from(JSON.stringify(item)).toString('base64url')
  const accessToken = [jwtPart({ alg: 'HS256', typ: 'JWT' }), jwtPart({ sub: user.id, exp: Math.floor(Date.now() / 1000) + 3600, role: 'authenticated' }), 'signed'].join('.')
  const writes = []
  let offline = false
  let next = 0
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++next
    requests.set(id, { resolve, reject })
    socket.send(JSON.stringify({ id, method, params }))
  })
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data)
    if (message.id) {
      const pending = requests.get(message.id)
      requests.delete(message.id)
      if (message.error) pending.reject(Error(message.error.message))
      else pending.resolve(message.result)
    }
    if (message.method === 'Runtime.exceptionThrown') exceptions.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text)
    if (message.method === 'Page.javascriptDialogOpening') call('Page.handleJavaScriptDialog', { accept: true })
    if (message.method !== 'Fetch.requestPaused') return
    const { request, requestId } = message.params
    if (offline) {
      call('Fetch.failRequest', { requestId, errorReason: 'InternetDisconnected' }).catch(error => exceptions.push(error.message))
      return
    }
    const url = new URL(request.url)
    const table = url.pathname.split('/').at(-1)
    const header = (key) => Object.entries(request.headers).find(([name]) => name.toLowerCase() === key)?.[1] || ''
    const accept = header('accept')
    let payload = fixtures[table] || []
    const allowed = ['news', 'announcements', 'school_events', 'gallery_images']
    if (url.pathname.includes('/rest/v1/') && allowed.includes(table)) {
      if (request.method === 'POST') {
        const data = JSON.parse(request.postData)
        const row = { id: crypto.randomUUID(), created_at, ...(Array.isArray(data) ? data[0] : data) }
        fixtures[table].push(row)
        writes.push(table)
        payload = accept.includes('object') ? row : [row]
      } else if (request.method === 'GET') {
        payload = fixtures[table].filter((item) => url.searchParams.get('published') !== 'eq.true' || item.published)
      }
    }
    if (table === 'profiles' && !accept.includes('object')) {
      payload = [{ ...fixtures.profiles, id: user.id }]
    }
    if (url.pathname.startsWith('/storage/v1/object/gallery/') && request.method === 'POST') writes.push('storage_gallery')
    if (table === 'token') payload = { access_token: accessToken, refresh_token: 'fixture-refresh', user, token_type: 'bearer', expires_in: 3600 }
    if (table === 'user') payload = user
    if (table === 'signup') payload = { ...user, identities: [] }
    if (url.pathname.endsWith('/object/sign/gallery') && request.postData) payload = JSON.parse(request.postData).paths.map((item) => ({ path: item, signedURL: '/object/sign/gallery/' + item }))
    if (url.pathname.includes('/object/sign/gallery/') && request.method === 'POST') payload = { signedURL: url.pathname.replace('/storage/v1', '') }
    const status = request.method === 'OPTIONS' || table === 'logout' ? 204 : 200
    call('Fetch.fulfillRequest', { requestId, responseCode: status,
      responseHeaders: [
        { name: 'Content-Type', value: 'application/json' },
        { name: 'Access-Control-Expose-Headers', value: 'content-range' },
        { name: 'Content-Range', value: '0-0/1' },
        { name: 'Access-Control-Allow-Origin', value: '*' },
        { name: 'Access-Control-Allow-Headers', value: header('access-control-request-headers') || 'authorization,apikey,x-client-info,content-type,accept-profile,content-profile,x-supabase-api-version' },
        { name: 'Access-Control-Allow-Methods', value: 'GET,POST,PATCH,DELETE,OPTIONS' },
      ],
      body: status === 204 ? '' : Buffer.from(JSON.stringify(payload)).toString('base64'),
    }).catch((error) => exceptions.push(error.message))
  })
  await call('Runtime.enable')
  await call('Page.enable')
  await call('Fetch.enable', { patterns: [{ urlPattern: 'https://campus-test.invalid/*' }] })
  async function evaluate(expression) {
    const result = await call('Runtime.evaluate', { expression, returnByValue: true })
    if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text)
    return result.result.value
  }
  const inspect = (text) => evaluate('document.body.innerText.includes(' + JSON.stringify(text) + ')')
  const expectText = async (text) => {
    try { await until(() => inspect(text), text) } catch (error) { throw Error(error.message + '\n' + (await evaluate('document.body.innerText')).slice(0,900)) }
  }
  const button = (text) => evaluate('Array.from(document.querySelectorAll("button")).find(b=>b.textContent.trim()===' + JSON.stringify(text) + ').click()')
  const set = (selector, value) => evaluate('(() => {const node=document.querySelector(' + JSON.stringify(selector) + '); Object.getOwnPropertyDescriptor(Object.getPrototypeOf(node),"value").set.call(node,' + JSON.stringify(value) + '); node.dispatchEvent(new Event("input",{bubbles:true})); node.dispatchEvent(new Event("change",{bubbles:true}));})()')
  async function open(route, label) {
    await call('Page.navigate', { url: origin + route })
    try { await expectText(label) } catch (error) { throw Error(route + ': ' + error.message + '\n' + (await evaluate('document.body.innerText')).slice(0, 800)) }
  }
  await open('/', 'Jornada de prueba')
  await open('/noticias/' + newsId, 'Detalle de la feria.')
  await open('/galeria', 'Instalaciones de prueba')
  await button('Infraestructura')
  await evaluate("document.querySelector('.gallery-item').click()")
  await until(() => evaluate("Boolean(document.querySelector('[role=dialog]'))"), 'visor')
  await evaluate("window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))")
  await until(() => evaluate("!document.querySelector('[role=dialog]')"), 'cerrar visor')
  await open('/contacto', 'Cómo llegar a Los Próceres')
  assert(await evaluate("document.querySelector('iframe').src.includes('maps.google.com')"))
  await open('/admin', 'Bienvenido de nuevo')
  assert(await evaluate("location.pathname==='/iniciar-sesion'"))
  await open('/restablecer-contrasena', 'Enlace inválido o expirado')
  await open('/recuperar-contrasena', '¿Olvidaste tu contraseña?')
  await set('#forgot-email', user.email)
  await button('Enviar enlace de recuperación')
  await expectText('Si hay una cuenta asociada')
  await open('/registrarse', 'Tipo de usuario')
  assert(await evaluate("Array.from(document.querySelector('#role').options).every(option=>['estudiante','familia'].includes(option.value))"))
  await open('/iniciar-sesion', 'Bienvenido de nuevo')
  await set('#login-email', user.email)
  await set('#login-password', 'PruebaSegura123')
  await evaluate("document.querySelector('form').requestSubmit()")
  await expectText('Mi día')
  assert(await evaluate("location.pathname==='/campus'"))
  await open('/admin', 'Mi día')
  assert(await evaluate("location.pathname==='/campus'"))
  await button('Cerrar sesión')
  await expectText('Bienvenido de nuevo')
  fixtures.profiles.role = 'administrador'
  await set('#login-email', user.email)
  await set('#login-password', 'PruebaSegura123')
  await evaluate("document.querySelector('form').requestSubmit()")
  await expectText('Resumen de gestión')
  await button('Eventos')
  await button('Nuevo evento')
  await set('[name=title]', 'Acto de prueba')
  await set('[name=event_on]', '2099-11-20')
  await evaluate("document.querySelector('[name=published]').click()")
  await button('Guardar')
  await expectText('Acto de prueba')
  await button('Noticias')
  await set('#news-title', 'Noticia desde administración')
  await evaluate("document.querySelector('#news-title').form.querySelector('[type=checkbox]').click()")
  await button('Crear')
  await expectText('Noticia creada correctamente.')
  await button('Comunicados')
  await set('#ann-title', 'Comunicado de prueba')
  await set('#ann-content', 'Contenido de prueba')
  await evaluate("document.querySelector('#ann-title').form.querySelector('[type=checkbox]').click()")
  await button('Crear')
  await expectText('Comunicado creado correctamente.')
  await button('Galería')
  await set('#gallery-title', 'Imagen de prueba')
  await evaluate(`void (async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 32; canvas.height = 32;
    const blob = await new Promise(resolve => canvas.toBlob(resolve));
    const transfer = new DataTransfer();
    transfer.items.add(new File([blob], 'fixture.png', {type: 'image/png'}));
    const field = document.querySelector('#gallery-file');
    field.files = transfer.files;
    field.dispatchEvent(new Event('change',{bubbles:true}));
  })()`)
  await until(() => evaluate("document.querySelector('#gallery-file').files.length === 1"), 'seleccionar imagen')
  await button('Subir imagen')
  await expectText('Imagen subida correctamente.')
  assert.deepEqual(writes.filter((item) => ['school_events','news','announcements','storage_gallery','gallery_images'].includes(item)), ['school_events','news','announcements','storage_gallery','gallery_images'])
  await button('Cerrar sesión')
  await expectText('Bienvenido de nuevo')
  await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
  await open('/campus-demo', 'Prioridad de hoy')
  await expectText('18 pendientes')
  await set('select', 'familia')
  await expectText('Revisión de agenda en familia')
  assert.equal(await evaluate('document.body.textContent.includes("Planificación por grupos")'), false)
  await set('select', 'docente')
  await button('Mis grupos')
  await expectText('Informe de germinación')
  await button('Nueva actividad')
  await set('input[name=title]', 'Actividad publicada desde el modo demo')
  await evaluate('document.querySelector("[name=published]").click()')
  await button('Guardar')
  await expectText('Cambios guardados.')
  await set('select', 'estudiante')
  await button('Mis tareas')
  await expectText('Actividad publicada desde el modo demo')
  assert.equal(await evaluate('document.body.textContent.includes("Afiches de ciencias")'), false)
  await set('select', 'administrador')
  await expectText('Noticias del archivo')
  await button('Gestionar eventos')
  await expectText('Control de lectura')
  await evaluate('localStorage.setItem("proceres-demo-v1", "{}")')
  await open('/campus-demo', 'Prioridad de hoy')
  await button('Mis materias')
  await set('input[name=name]', 'Matemática')
  await button('Añadir materia')
  await expectText('Cambios guardados.')
  await until(() => evaluate('Array.from(document.querySelectorAll("strong")).some(e=>e.textContent==="Matemática")'), 'materia creada')
  await button('+ Crear tarea')
  await set('[name=title]', 'Practicar fracciones')
  await evaluate("document.querySelector('[name=subject_id]').selectedIndex=1; document.querySelector('[name=due_on]').value=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Lima',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())")
  await button('Guardar tarea')
  await expectText('Practicar fracciones')
  await button('Editar')
  await set('[name=title]', 'Resolver fracciones')
  await button('Guardar tarea')
  await expectText('Resolver fracciones')
  await button('Mi semana')
  await expectText('Resolver fracciones')
  await button('Mis tareas')
  await set('.campus-main .campus-filters label:last-child select', 'completada')
  await expectText('No hay tareas para esta vista.')
  await button('Mi día')
  await expectText('Resolver fracciones')
  await button('Mis tareas')
  await button('Completar tarea')
  await expectText('Reabrir tarea')
  await button('Mi progreso')
  await expectText('100%')
  await open('/campus-demo', 'Prioridad de hoy')
  await button('Mis tareas')
  await expectText('Resolver fracciones')
  await button('Eliminar')
  await expectText('No hay tareas para esta vista.')
  assert(await evaluate('document.documentElement.scrollWidth <= 390'))
  offline = true
  await open('/', 'Ficha de la renovación de Los Próceres')
  await expectText('[Demo] Bienvenida al Campus')
  await open('/noticias/60820000-0000-4000-8000-000000000010', 'Consultar la fuente original')
  await open('/campus-demo', 'Prioridad de hoy')
  await expectText('[Demo] Bienvenida al Campus')
  assert.deepEqual(exceptions, [])
  console.log('Chrome: rutas, noticias, galería, mapa, sesión simulada, protección, administración, subida WebP, tareas, materias, calendario, progreso y persistencia local OK.')
} finally {
  socket?.close()
  chrome.kill()
  server.close()
}
