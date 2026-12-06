import { useEffect } from 'react'

export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} | SuiteSync Admin` : 'SuiteSync Admin'
  }, [title])
}
