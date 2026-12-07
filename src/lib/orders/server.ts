import { retrieveDataById, updateData } from '@/lib/firebase/service'
import { Product, Stock } from '@/types/product.type'
import { TransactionItem, TransactionRecord } from '@/types/transaction.type'
import {
    deriveFulfillmentStatus,
    isCancelledPaymentStatus
} from '@/utils/orderStatus'

function updateDocAsync(
    collectionName: string,
    id: string,
    data: Record<string, unknown>
): Promise<boolean> {
    return new Promise(resolve => {
        updateData(collectionName, id, data, (result: boolean) => {
            resolve(result)
        })
    })
}

export function validateAndEnrichOrderItems(
    rawItems: Array<{ id?: string; type?: string; qty?: number }>,
    products: Product[]
):
    | { valid: true; enrichedItems: TransactionItem[] }
    | { valid: false; message: string } {
    if (!Array.isArray(rawItems) || rawItems.length === 0) {
        return { valid: false, message: 'Order items cannot be empty' }
    }

    const productMap = new Map(products.map(product => [product.id, product]))
    const requestedTotals = new Map<string, number>()
    const enrichedItems: TransactionItem[] = []

    for (const raw of rawItems) {
        const productId = String(raw?.id || '').trim()
        const variantType = String(raw?.type || '').trim()
        const qty = Math.floor(Number(raw?.qty) || 0)

        if (!productId || !variantType || qty < 1) {
            return { valid: false, message: 'Invalid item or quantity in order' }
        }

        const product = productMap.get(productId)
        if (!product) {
            return { valid: false, message: 'One or more products were not found' }
        }

        const variant = (product.stock || []).find(s => s.type === variantType)
        if (!variant) {
            return {
                valid: false,
                message: `Variant "${variantType}" is unavailable for ${product.name}`
            }
        }

        const key = `${productId}::${variantType}`
        const totalRequestedForVariant = (requestedTotals.get(key) ?? 0) + qty
        if (totalRequestedForVariant > Number(variant.qty || 0)) {
            return {
                valid: false,
                message: `Insufficient stock for ${product.name} (${variantType})`
            }
        }

        requestedTotals.set(key, totalRequestedForVariant)
        enrichedItems.push({
            id: product.id,
            name: product.name,
            image: product.image || '/default-product.png',
            category: product.category,
            type: variantType,
            qty,
            price: Number(product.price) || 0
        })
    }

    return { valid: true, enrichedItems }
}

/**
 * Deducts or restores variant stock quantities for an order's items and refreshes product availability.
 */
export async function adjustProductStocks(
    items: Array<{ id: string; type: string; qty: number }>,
    direction: 'deduct' | 'restore'
): Promise<void> {
    if (!Array.isArray(items) || items.length === 0) return

    const groupedByProduct = new Map<string, Map<string, number>>()

    for (const item of items) {
        const qty = Math.max(0, Math.floor(Number(item.qty) || 0))
        if (!item.id || !item.type || qty === 0) continue

        if (!groupedByProduct.has(item.id)) {
            groupedByProduct.set(item.id, new Map())
        }
        const variantMap = groupedByProduct.get(item.id)!
        variantMap.set(item.type, (variantMap.get(item.type) ?? 0) + qty)
    }

    await Promise.all(
        Array.from(groupedByProduct.entries()).map(async ([productId, variantQtyMap]) => {
            const product = (await retrieveDataById('products', productId)) as
                | Product
                | undefined
            if (!product || !Array.isArray(product.stock)) return

            const updatedStock: Stock[] = product.stock.map(stockItem => {
                const delta = variantQtyMap.get(stockItem.type) ?? 0
                if (delta === 0) return stockItem

                const currentQty = Number(stockItem.qty) || 0
                const nextQty =
                    direction === 'deduct'
                        ? Math.max(0, currentQty - delta)
                        : currentQty + delta

                return {
                    ...stockItem,
                    qty: nextQty
                }
            })

            const hasRemainingStock = updatedStock.some(s => Number(s.qty) > 0)
            let availability = product.availability
            if (!hasRemainingStock) {
                availability = 'Sold'
            } else if (availability === 'Sold' && hasRemainingStock) {
                availability = 'Available'
            }

            await updateDocAsync('products', productId, {
                stock: updatedStock,
                availability,
                updated_at: new Date()
            })
        })
    )
}

export function applyPaymentStatusToTransaction(
    tx: TransactionRecord,
    paymentStatus: string
): { updatedTx: TransactionRecord; shouldRestoreStock: boolean } {
    const shouldRestoreStock =
        isCancelledPaymentStatus(paymentStatus) &&
        Boolean(tx.stock_deducted) &&
        !tx.stock_restored

    const updatedTx: TransactionRecord = {
        ...tx,
        status: paymentStatus,
        fulfillment_status: deriveFulfillmentStatus(
            paymentStatus,
            tx.fulfillment_status
        ),
        updated_at: new Date().toISOString(),
        ...(shouldRestoreStock ? { stock_restored: true } : {})
    }

    return { updatedTx, shouldRestoreStock }
}
