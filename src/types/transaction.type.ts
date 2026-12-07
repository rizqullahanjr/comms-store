export type FulfillmentStatus =
    | 'pending_payment'
    | 'processing'
    | 'shipped'
    | 'completed'
    | 'cancelled'

export type ShippingMethod = 'digital' | 'standard' | 'express'

export type TransactionAddress = {
    recipient: string
    addressline: string
    phone: string
    note?: string
    isMain?: boolean
}

export type TransactionItem = {
    id: string
    name: string
    image?: string
    category?: string
    type: string
    qty: number
    price: number
}

export type TransactionUserSummary = {
    fullname: string
    email?: string
    image?: string
}

export type TransactionRecord = {
    order_id: string
    items: TransactionItem[]
    address?: TransactionAddress | null
    subtotal?: number
    tax?: number
    shipping_cost?: number
    shipping_method?: ShippingMethod
    total: number | string
    commission_note?: string
    token?: string
    redirect_url?: string
    status: string
    fulfillment_status?: FulfillmentStatus
    courier?: string
    tracking_number?: string
    created_at?: string
    updated_at?: string
    stock_deducted?: boolean
    stock_restored?: boolean
    userId?: string
    user?: TransactionUserSummary
}
