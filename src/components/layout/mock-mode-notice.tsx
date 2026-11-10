import { useTranslation } from 'react-i18next'
import { isMockMode } from '#/mocks/config'

export function MockModeNotice() {
  const { t } = useTranslation('common')

  if (!isMockMode) {
    return null
  }

  return (
    <div
      role="status"
      className="fixed inset-x-0 top-0 z-50 border-b border-warning/30 bg-warning/15 px-4 py-1 text-center text-xs font-medium text-warning-foreground"
    >
      {t('mockMode.notice')}
    </div>
  )
}
