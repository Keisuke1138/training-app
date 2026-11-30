import { db } from '../db/db'

export async function resetDb(): Promise<void> {
  await db.delete()
  await db.open()
}
