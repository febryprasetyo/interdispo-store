import { defineWidgetConfig } from "@medusajs/admin-sdk"
import "../styles/interdispo-admin.css"
import { CategoryStyleCard, type CategoryStyleTarget } from "../components/category-style/category-style-card"

/** Adds storefront icon & accent color controls to the native category detail page. */
const CategoryStorefrontStyleWidget = ({ data }: { data: CategoryStyleTarget }) => {
  if (!data?.id) return null
  return <CategoryStyleCard category={data} />
}

export const config = defineWidgetConfig({
  zone: "product_category.details.after",
})

export default CategoryStorefrontStyleWidget
