
// src/lib/storageHtml.ts
import { getStorage, ref, uploadString, getDownloadURL } from 'firebase/storage'
import { app } from '@/lib/firebase' // tu inicialización web de Firebase

export async function uploadHtmlToStorage(path: string, html: string) {
  const storage = getStorage(app)
  const r = ref(storage, path)
  await uploadString(r, html, 'raw', { contentType: 'text/html; charset=utf-8' })
  const url = await getDownloadURL(r)
  return { path, url }
}
