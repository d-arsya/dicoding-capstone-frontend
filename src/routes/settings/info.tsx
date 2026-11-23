import { createFileRoute } from '@tanstack/react-router'
import { RestaurantInfoPage } from '#/features/store-settings/info/restaurant-info-page'

export const Route = createFileRoute('/settings/info')({
  component: RestaurantInfoPage,
})
