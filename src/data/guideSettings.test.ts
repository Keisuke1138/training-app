import { resetDb } from '../test/resetDb'
import { getSettings, setSetting } from './settings'
import { exportData, importData } from './backup'

beforeEach(resetDb)

test('guide settings validate and round trip', async () => {
  await setSetting('guideTempo', 'slow')
  await setSetting('guideVoice', false)
  await expect(setSetting('guideTempo', 'invalid' as never)).rejects.toThrow()
  await expect(setSetting('guideVoice', 'false' as never)).rejects.toThrow()
  const backup = JSON.stringify(await exportData())
  await resetDb()
  await importData(backup)
  expect(await getSettings()).toMatchObject({ guideTempo: 'slow', guideVoice: false })
})
