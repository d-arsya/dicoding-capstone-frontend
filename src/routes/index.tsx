import { createFileRoute } from '@tanstack/react-router'
import { ComponentCatalogPage } from '#/features/component-catalog/component-catalog-page'

export const Route = createFileRoute('/')({ component: ComponentCatalogPage })
