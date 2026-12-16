'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { lockFolder } from '@/app/actions'

export function LockAgainButton({ folderId }: { folderId: string }) {
  const router = useRouter()
  const [pending, start] = useTransition()
  return (
    <button
      type="button"
      className="link-btn"
      style={{ fontSize: 13, color: '#444' }}
      disabled={pending}
      onClick={() =>
        start(async () => {
          await lockFolder(folderId)
          router.refresh()
        })
      }
    >
      Lock again
    </button>
  )
}
