import { useEffect } from 'react'
import { APP_NAME } from '../config'

export function usePageTitle(title: string): void {
  useEffect(() => {
    document.title = title === 'Home' ? APP_NAME : `${title} · ${APP_NAME}`
  }, [title])
}
