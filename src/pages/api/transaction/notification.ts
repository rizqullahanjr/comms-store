/* eslint-disable @typescript-eslint/no-explicit-any */
import crypto from 'crypto'
import type { NextApiRequest, NextApiResponse } from 'next'
import { retrieveData, updateData } from '@/lib/firebase/service'
import {
    adjustProductStocks,
    applyPaymentStatusToTransaction
} from '@/lib/orders/server'
import { TransactionRecord } from '@/types/transaction.type'
import { response } from '@/utils/responseApi'

function verifyMidtransSignature(
    orderId: string,
    statusCode: string,
    grossAmount: string,
    signatureKey: string
): boolean {
    const secretKey =
        process.env.MIDTRANS_SIGNATURE_KEY || process.env.MIDTRANS_SERVER_KEY || ''
    if (!secretKey || !signatureKey) return false

    const expected = crypto
        .createHash('sha512')
        .update(`${orderId}${statusCode}${grossAmount}${secretKey}`)
        .digest('hex')

    const expectedBuf = Buffer.from(expected, 'utf8')
    const providedBuf = Buffer.from(signatureKey, 'utf8')
    if (expectedBuf.length !== providedBuf.length) return false

    return crypto.timingSafeEqual(expectedBuf, providedBuf)
}

export default async function handler(
    req: NextApiRequest,
    res: NextApiResponse
) {
    if (req.method !== 'POST') {
        return response(res, false, 405, 'Method Not Allowed')
    }

    try {
        const {
            order_id,
            status_code,
            gross_amount,
            signature_key,
            transaction_status
        } = req.body ?? {}

        if (
            !order_id ||
            !status_code ||
            !gross_amount ||
            !signature_key ||
            !transaction_status
        ) {
            return response(res, false, 400, 'Invalid notification payload')
        }

        const isValid = verifyMidtransSignature(
            String(order_id),
            String(status_code),
            String(gross_amount),
            String(signature_key)
        )

        if (!isValid) {
            return response(res, false, 403, 'Invalid signature')
        }

        const users = await retrieveData('users')
        const targetUser: any = users.find(
            (user: any) =>
                Array.isArray(user.transactions) &&
                user.transactions.some(
                    (tx: TransactionRecord) => tx.order_id === order_id
                )
        )

        if (!targetUser) {
            return response(res, false, 404, 'Order not found')
        }

        let stockToRestoreItems: TransactionRecord['items'] | null = null
        const updatedTransactions = (targetUser.transactions ?? []).map(
            (tx: TransactionRecord) => {
                if (tx.order_id === order_id) {
                    const { updatedTx, shouldRestoreStock } =
                        applyPaymentStatusToTransaction(tx, transaction_status)
                    if (shouldRestoreStock) {
                        stockToRestoreItems = tx.items ?? []
                    }
                    return updatedTx
                }
                return tx
            }
        )

        await updateData(
            'users',
            targetUser.id,
            { transactions: updatedTransactions },
            async (ok: boolean) => {
                if (!ok) {
                    return response(res, false, 500, 'Failed to update order')
                }
                if (stockToRestoreItems) {
                    await adjustProductStocks(stockToRestoreItems, 'restore')
                }
                return response(res, true, 200, 'Notification processed')
            }
        )
    } catch (error) {
        console.error('POST /api/transaction/notification error:', error)
        return response(res, false, 500, 'Internal Server Error')
    }
}
