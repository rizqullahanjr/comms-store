import { Product } from '@/types/product.type'
import { ShippingMethod } from '@/types/transaction.type'

export const SHIPPING_OPTIONS: Record<
    ShippingMethod,
    { value: ShippingMethod; label: string; cost: number }
> = {
    digital: {
        value: 'digital',
        label: 'Digital Delivery (Commission / Services)',
        cost: 0
    },
    standard: {
        value: 'standard',
        label: 'Standard Shipping (3-5 days)',
        cost: 15000
    },
    express: {
        value: 'express',
        label: 'Express Shipping (1-2 days)',
        cost: 30000
    }
}

function isServiceCategory(category?: string): boolean {
    const normalized = (category || '').trim().toLowerCase()
    return normalized === 'services' || normalized === 'service'
}

export function isServicesOnlyOrder(
    items: Array<{ id: string }>,
    products: Product[]
): boolean {
    if (!items || items.length === 0) return false
    const matched = items
        .map(item => products.find(product => product.id === item.id))
        .filter((product): product is Product => Boolean(product))

    if (matched.length === 0) return false
    return matched.every(product => isServiceCategory(product.category))
}

export function hasServiceItem(
    items: Array<{ id: string }>,
    products: Product[]
): boolean {
    if (!items || items.length === 0) return false
    return items.some(item => {
        const product = products.find(p => p.id === item.id)
        return product ? isServiceCategory(product.category) : false
    })
}

export function calculateOrderSummary(
    items: Array<{ id: string; qty: number }>,
    products: Product[],
    shippingMethod: ShippingMethod = 'standard'
) {
    const subtotal = (items || []).reduce((acc, item) => {
        const product = products.find(p => p.id === item.id)
        const qty = Math.max(0, Number(item.qty) || 0)
        return acc + (product ? (Number(product.price) || 0) * qty : 0)
    }, 0)

    const tax = Math.round(subtotal * 0.1)
    const isDigitalOnly =
        items.length > 0 && isServicesOnlyOrder(items, products)

    let resolvedShippingMethod: ShippingMethod = shippingMethod
    let shippingCost = 0

    if (!items || items.length === 0 || isDigitalOnly) {
        resolvedShippingMethod = 'digital'
        shippingCost = 0
    } else {
        const selectedOption =
            SHIPPING_OPTIONS[shippingMethod] ?? SHIPPING_OPTIONS.standard
        resolvedShippingMethod = selectedOption.value
        shippingCost = selectedOption.cost
    }

    return {
        subtotal,
        tax,
        shippingCost,
        grandTotal: subtotal + tax + shippingCost,
        isDigitalOnly,
        resolvedShippingMethod
    }
}
