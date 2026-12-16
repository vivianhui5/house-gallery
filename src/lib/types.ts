export type Variant = 'original' | 'display' | 'thumb' | 'tiny'

export type Photo = {
  id: string
  /** Full-quality original, exactly as uploaded. */
  originalKey: string
  /** Large resized copy for normal viewing (falls back to the original). */
  displayKey: string
  /** Small copy for grids (falls back to the display copy). */
  thumbKey: string
  /** Very small copy, only ever shown blurred behind a lock. */
  tinyKey: string | null
  width: number
  height: number
  caption: string
  fileName: string
  /** Extra password for just this photo (on top of any folder password), encrypted. */
  passwordEnc: string | null
  /** Changes whenever the password changes, so old unlocks stop working. */
  passwordVersion: string
}

export type Folder = {
  id: string
  slug: string
  name: string
  coverPhotoId: string | null
  /** Folder password, encrypted with DATA_ENCRYPTION_KEY. Null means public. */
  passwordEnc: string | null
  passwordVersion: string
  photos: Photo[]
}

export type Property = {
  street: string
  cityStateZip: string
  price: string
  beds: string
  baths: string
  sqft: string
  description: string
  contactName: string
  contactEmail: string
  contactPhone: string
  /** Main cover photo for the home page. */
  cover: { folderId: string; photoId: string } | null
  coverCaption: string
}

export type Gallery = {
  property: Property
  /** Photos that aren't in any room. Shown on the main page, above the rooms. */
  loose: Folder
  folders: Folder[]
  /** Order of the home page grid: ids of rooms and main-page photos, mixed, as dragged in the admin. */
  homeOrder: string[]
  updatedAt: string
}

/** The built-in holder for photos outside folders. Its slug is reserved, so no room can take it. */
export const LOOSE_ID = 'loose'
export const LOOSE_SLUG = 'photos'
export const newLooseFolder = (): Folder => ({
  id: LOOSE_ID,
  slug: LOOSE_SLUG,
  name: 'Photos',
  coverPhotoId: null,
  passwordEnc: null,
  passwordVersion: 'loose',
  photos: [],
})

export type HomeItem = { type: 'folder'; id: string; folder: Folder } | { type: 'photo'; id: string; photo: Photo }

/**
 * Rooms and main-page photos in one list, in the order set in the admin.
 * Anything not placed yet (a new room or upload) goes at the end, rooms before photos.
 */
export function homeItems(g: Pick<Gallery, 'folders' | 'loose' | 'homeOrder'>): HomeItem[] {
  const pos = new Map(g.homeOrder.map((id, i) => [id, i]))
  const items: HomeItem[] = [
    ...g.folders.map((folder) => ({ type: 'folder' as const, id: folder.id, folder })),
    ...g.loose.photos.map((photo) => ({ type: 'photo' as const, id: photo.id, photo })),
  ]
  return items
    .map((item, i) => ({ item, key: pos.get(item.id) ?? g.homeOrder.length + i }))
    .sort((a, b) => a.key - b.key)
    .map((x) => x.item)
}

/** Every photo holder: the main-page photos first, then the rooms. */
export const allFolders = (g: Gallery): Folder[] => [g.loose, ...g.folders]

export const emptyGallery = (): Gallery => ({
  property: {
    street: '2507 Northfield Rd',
    cityStateZip: 'Charlottesville, VA 22901',
    price: '',
    beds: '',
    baths: '',
    sqft: '',
    description: '',
    contactName: '',
    contactEmail: 'huikh2r@gmail.com',
    contactPhone: '',
    cover: null,
    coverCaption: '',
  },
  loose: newLooseFolder(),
  folders: [],
  homeOrder: [],
  updatedAt: new Date(0).toISOString(),
})

/** What visitors' browsers receive: never includes passwords. */
export type PublicPhoto = {
  id: string
  n: number
  width: number
  height: number
  caption: string
  /** The visitor can't see this photo yet. */
  locked: boolean
  /** This photo has its own password. */
  ownLock: boolean
}
