export interface CheckoutFormErrors {
  customerName?: string
  customerPhone?: string
  customerEmail?: string
  area?: string
  streetAddress?: string
  postalCode?: string
  rate?: string
  acceptedTerms?: string
}

export interface AvailablePromoOption {
  code: string
  title: string
  discountLabel: string
}

export interface AppliedPromo {
  code: string
  title: string
  discountAmount: number
}
