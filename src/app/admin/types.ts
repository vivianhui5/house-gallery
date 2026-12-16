import type { Folder, Photo, Property } from '@/lib/types'

export type AdminPhoto = Omit<Photo, 'passwordEnc'> & { password: string | null }
export type AdminFolder = Omit<Folder, 'passwordEnc' | 'photos'> & { password: string | null; photos: AdminPhoto[] }
export type AdminGallery = { property: Property; loose: AdminFolder; folders: AdminFolder[]; homeOrder: string[] }
