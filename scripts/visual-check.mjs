import { chromium } from 'playwright-core'
import { existsSync, mkdirSync } from 'node:fs'
import { createServer } from 'vite'
const server = await createServer({ server: { host: '127.0.0.1', port: 4173, strictPort: true } })
await server.listen()
mkdirSync('artifacts', { recursive: true })
const candidates = [process.env.BROWSER_PATH, 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].filter(Boolean)
const executablePath = candidates.find(existsSync)
if (!executablePath) throw new Error('Defina BROWSER_PATH para um navegador Chromium instalado.')
const browser = await chromium.launch({ executablePath, headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
const errors = []
page.on('pageerror', e => errors.push(e.message))
await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' })
await page.screenshot({ path: 'artifacts/dashboard-check.png', fullPage: true })
for (const route of ['tutores','animais','agendamentos','atendimentos','prontuarios','catalogo','financeiro','agenda','relatorios','configuracoes']) {
  await page.goto('http://127.0.0.1:4173/'+route, { waitUntil: 'networkidle' })
  console.log(route, await page.locator('h1').innerText())
}
await page.goto('http://127.0.0.1:4173/tutores')
await page.getByRole('button', {name:'Cadastrar tutor'}).click()
await page.getByLabel('Nome completo').fill('Tutor de teste')
await page.getByRole('button', {name:'Salvar', exact:true}).click()
await page.reload()
await page.getByText('Tutor de teste', {exact:true}).waitFor()
await page.setViewportSize({width:390,height:844})
await page.goto('http://127.0.0.1:4173/')
await page.screenshot({path:'artifacts/mobile-check.png',fullPage:true})
await page.getByRole('button',{name:'Abrir menu'}).click()
await page.getByRole('link',{name:'Animais',exact:true}).click()
console.log('Erros de página', errors)
await browser.close()
await server.close()
if (errors.length) process.exitCode=1
