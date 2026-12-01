import { useParams } from "react-router-dom"
import ProductForm from "../../../components/product-form"

export default function EditProductPage() {
  const params = useParams<{ id?: string }>()
  const fallbackId =
    typeof window !== "undefined"
      ? window.location.pathname
          .split("/")
          .filter(Boolean)
          .pop()
      : undefined

  const productId = params.id || fallbackId

  return <ProductForm mode="edit" productId={productId} />
}
