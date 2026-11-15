import { createFileRoute } from '@tanstack/react-router'
import { RestaurantSettingsPage } from '#/features/store-settings/restaurant/restaurant-settings-page'

export const Route = createFileRoute('/settings/restaurant')({
  component: RestaurantSettingsPage,
})
