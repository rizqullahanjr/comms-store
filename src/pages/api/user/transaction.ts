/* eslint-disable @typescript-eslint/no-explicit-any */
import {
    retrieveData,
    retrieveDataById,
    updateData
} from '@/lib/firebase/service'
import { adjustProductStocks } from '@/lib/orders/server'
import { FulfillmentStatus, TransactionRecord } from '@/types/transaction.type'
import type { NextApiRequest, NextApiResponse } from 'next'
import { verify } from '@/utils/verifyToken'
import { response } from '@/utils/responseApi'

const VALID_FULFILLMENT_STATUSES = new Set<FulfillmentStatus>([
    'pending_payment',
    'processing',
    'shipped',
    'completed',
    'cancelled'
])

export default async function handler(
    req: NextApiRequest,
    res: NextApiResponse
) {
    if (req.method === 'GET') {
        verify(req, res, true, async () => {
            try {
                const users = await retrieveData('users')
                const data: TransactionRecord[] = []

                users.forEach((user: any) =>
                    user.transactions?.forEach((transaction: TransactionRecord) => {
                        data.push({
                            ...transaction,
                            userId: user.id,
                            user: {
                                fullname: user.fullname,
                                email: user.email,
                                image: user.image
                            }
                        })
                    })
                )

                data.sort((a, b) => {
                    const timeA = a.created_at ? Date.parse(a.created_at) : 0
                    const timeB = b.created_at ? Date.parse(b.created_at) : 0
                    return timeB - timeA
                })

                response(res, true, 200, 'success', data)
            } catch (error) {
                console.error('GET /api/user/transaction error:', error)
                response(res, false, 500, 'Internal Server Error', [])
            }
        })
    } else if (req.method === 'PUT') {
        verify(req, res, true, async () => {
            try {
                const {
                    userId,
                    order_id,
                    fulfillment_status,
                    courier,
                    tracking_number
                } = req.body ?? {}

                if (
                    !userId ||
                    !order_id ||
                    !VALID_FULFILLMENT_STATUSES.has(fulfillment_status)
                ) {
                    return response(res, false, 400, 'Invalid update payload')
                }

                const user: any = await retrieveDataById('users', userId)
                if (!user || !Array.isArray(user.transactions)) {
                    return response(res, false, 404, 'Order not found')
                }

                let updatedOrder: TransactionRecord | null = null
                let stockToRestoreItems: TransactionRecord['items'] | null = null

                const updatedTransactions = user.transactions.map(
                    (tx: TransactionRecord) => {
                        if (tx.order_id === order_id) {
                            const shouldRestoreStock =
                                fulfillment_status === 'cancelled' &&
                                Boolean(tx.stock_deducted) &&
                                !tx.stock_restored

                            if (shouldRestoreStock) {
                                stockToRestoreItems = tx.items ?? []
                            }

                            updatedOrder = {
                                ...tx,
                                fulfillment_status,
                                courier:
                                    courier !== undefined
                                        ? String(courier)
                                        : (tx.courier ?? ''),
                                tracking_number:
                                    tracking_number !== undefined
                                        ? String(tracking_number)
                                        : (tx.tracking_number ?? ''),
                                updated_at: new Date().toISOString(),
                                ...(shouldRestoreStock
                                    ? { stock_restored: true }
                                    : {})
                            }
                            return updatedOrder
                        }
                        return tx
                    }
                )

                if (!updatedOrder) {
                    return response(res, false, 404, 'Order not found')
                }

                await updateData(
                    'users',
                    userId,
                    { transactions: updatedTransactions },
                    async (ok: boolean) => {
                        if (!ok) {
                            return response(
                                res,
                                false,
                                400,
                                'Failed to update transaction'
                            )
                        }
                        if (stockToRestoreItems) {
                            await adjustProductStocks(
                                stockToRestoreItems,
                                'restore'
                            )
                        }
                        return response(res, true, 200, 'success', updatedOrder)
                    }
                )
            } catch (error) {
                console.error('PUT /api/user/transaction error:', error)
                response(res, false, 500, 'Internal Server Error')
            }
        })
    } else {
        response(res, false, 405, 'Method Not Allowed')
    }
}
