import { albumRows } from '../ContentManagementPage'
import { SHELTER_DEMO_ALBUM } from './topicDemo'

const STORAGE_KEY = 'aw-agent-created-albums'
let created = []

try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
  if (Array.isArray(saved)) created = saved.filter((item) => item?.title)
} catch { /* Local storage can be unavailable. */ }

export const loadCreatedAlbums = () => [...created]

export function albumChoices() {
  return [...new Set([...albumRows, ...created, SHELTER_DEMO_ALBUM].map((item) => item.title))]
}

export function findAlbum(title) {
  return albumRows.find((item) => item.title === title) || created.find((item) => item.title === title)
    || (title === SHELTER_DEMO_ALBUM.title ? SHELTER_DEMO_ALBUM : undefined)
}

export function registerAlbum(album) {
  created = [album, ...created.filter((item) => item.title !== album.title)]
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(created)) } catch { /* Keep the workspace usable. */ }
  return album
}
