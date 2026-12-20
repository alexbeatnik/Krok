import { LIMITS } from './limits.js'
import { nativeImage } from 'electron'

// The VM only sees synthetic data. Never interpret a learner string as a file path.
export class Studio {
  constructor(wc) {
    const onDownload = (event, item, source) => {
      if (source !== wc) return
      const name = item.getFilename()
      event.preventDefault()
      this.pending?.(name)
    }
    const session = wc.session
    session.on('will-download', onDownload)
    wc.once('destroyed', () => {
      this.reset()
      session.off('will-download', onDownload)
    })
  }
  reset() {
    this.pending?.(null)
    this.download = null
  }
  async pageCommand(page, method, args) {
    if (method === 'storageState') {
      // Expose only the demo site's role, never cookies from any other web contents.
      const role = await page.evaluate(() => localStorage.getItem('role'))
      return {
        cookies: [],
        origins: role
          ? [{ origin: new URL(page.url()).origin, localStorage: [{ name: 'role', value: role }] }]
          : [],
      }
    }
    if (method === 'waitForEvent' && args[0] === 'download') {
      if (this.download) throw Error('Заверши попереднє очікування завантаження.')
      this.download = new Promise((resolve) => {
        const timer = setTimeout(() => this.pending?.(null), LIMITS.eventTime)
        this.pending = (name) => {
          clearTimeout(timer)
          this.pending = null
          resolve(name)
        }
      })
      return 0
    }
    if (method === 'download') {
      const name = await this.download
      this.download = null
      if (!name) throw Error('Створи очікування download до кліку й дочекайся його після кліку.')
      return name
    }
    throw Error('У кабінеті доступні лише storageState та очікування download.')
  }
  async attach(locator, value) {
    if (Array.isArray(value) && value.length === 0) return locator.setInputFiles([])
    if (value !== 'demo.csv') throw Error('У тренажері доступний лише навчальний файл demo.csv.')
    return locator.setInputFiles({
      name: value,
      mimeType: 'text/csv',
      buffer: Buffer.from('id,amount\n1,120\n2,80\n'),
    })
  }
  async compare(page, locator, name, neg) {
    if (name !== 'paid.png') throw Error('Вибери навчальний еталон paid.png.')
    const pixels = async (target) =>
      nativeImage.createFromBuffer(await target.screenshot({ animations: 'disabled', scale: 'css' }))
    const reference = await pixels(page.locator('#expected'))
    const actual = await pixels(locator)
    if (reference.isEmpty() || actual.isEmpty()) throw Error('Не вдалося отримати знімок картки.')
    const a = actual.getSize(),
      b = reference.getSize()
    const same =
      a.width === b.width && a.height === b.height && actual.toBitmap().equals(reference.toBitmap())
    if (same === neg)
      throw Error(
        neg
          ? 'Зображення вже збігається з еталоном.'
          : 'Картка відрізняється від paid.png. Зістав колір і напис із еталоном.',
      )
  }
}
