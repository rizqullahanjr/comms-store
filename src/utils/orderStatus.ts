import { FulfillmentStatus } from '@/types/transaction.type'

export type StatusTone = 'neutral' | 'info' | 'warning' | 'success' | 'danger'

export const FULFILLMENT_OPTIONS: Array<{
    value: FulfillmentStatus
    label: string
}> = [
    { value: 'pending_payment', label: 'Menunggu Pembayaran' },
    { value: 'processing', label: 'Diproses' },
    { value: 'shipped', label: 'Dikirim' },
    { value: 'completed', label: 'Selesai' },
    { value: 'cancelled', label: 'Dibatalkan' }
]

const PAID_PAYMENT_STATUSES = new Set(['settlement', 'capture'])
const CANCELLED_PAYMENT_STATUSES = new Set([
    'expire',
    'cancel',
    'deny',
    'failure'
])

export function isPaidPaymentStatus(status?: string): boolean {
    return PAID_PAYMENT_STATUSES.has((status || '').toLowerCase())
}

export function isCancelledPaymentStatus(status?: string): boolean {
    return CANCELLED_PAYMENT_STATUSES.has((status || '').toLowerCase())
}

/**
 * Derives an effective fulfillment status for both new and legacy transactions.
 */
export function deriveFulfillmentStatus(
    paymentStatus?: string,
    current?: string
): FulfillmentStatus {
    const normalizedPayment = (paymentStatus || '').toLowerCase()
    const normalizedCurrent = (current || '').toLowerCase() as FulfillmentStatus

    if (isCancelledPaymentStatus(normalizedPayment)) {
        return 'cancelled'
    }

    if (
        normalizedCurrent === 'processing' ||
        normalizedCurrent === 'shipped' ||
        normalizedCurrent === 'completed' ||
        normalizedCurrent === 'cancelled'
    ) {
        return normalizedCurrent
    }

    if (isPaidPaymentStatus(normalizedPayment)) {
        return 'processing'
    }

    return 'pending_payment'
}

export function getPaymentStatusMeta(status?: string): {
    label: string
    tone: StatusTone
} {
    const normalized = (status || '').toLowerCase()
    switch (normalized) {
        case 'settlement':
        case 'capture':
            return { label: 'Lunas', tone: 'success' }
        case 'pending':
            return { label: 'Menunggu Bayar', tone: 'warning' }
        case 'expire':
            return { label: 'Kedaluwarsa', tone: 'danger' }
        case 'cancel':
        case 'deny':
        case 'failure':
            return { label: 'Dibatalkan', tone: 'danger' }
        case 'refund':
        case 'partial_refund':
            return { label: 'Refund', tone: 'info' }
        default:
            return { label: status || 'Pending', tone: 'neutral' }
    }
}

export function getFulfillmentStatusMeta(status?: string): {
    label: string
    tone: StatusTone
} {
    switch (status) {
        case 'processing':
            return { label: 'Diproses', tone: 'info' }
        case 'shipped':
            return { label: 'Dikirim', tone: 'info' }
        case 'completed':
            return { label: 'Selesai', tone: 'success' }
        case 'cancelled':
            return { label: 'Dibatalkan', tone: 'danger' }
        case 'pending_payment':
        default:
            return { label: 'Menunggu Bayar', tone: 'warning' }
    }
}
