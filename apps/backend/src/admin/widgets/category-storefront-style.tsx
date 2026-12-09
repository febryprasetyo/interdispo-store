import { defineWidgetConfig } from "@medusajs/admin-sdk"
import "../styles/interdispo-admin.css"
import { CategoryStyleCard, type CategoryStyleTarget } from "../components/category-style/category-style-card"
import { CategorySeoCard } from "../components/category-style/category-seo-card"

/** Adds storefront icon & accent color controls to the native category detail page. */
const CategoryStorefrontStyleWidget = ({ data }: { data: CategoryStyleTarget }) => {
  if (!data?.id) return null
  return (
    <div className="flex flex-col gap-4">
      <CategoryStyleCard category={data} />
      <CategorySeoCard category={data} />
    </div>
  )
}

export const config = defineWidgetConfig({
  zone: "product_category.details.after",
})

export default CategoryStorefrontStyleWidget
