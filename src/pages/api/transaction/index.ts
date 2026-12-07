/* eslint-disable @typescript-eslint/no-explicit-any */
import {
    retrieveData,
    retrieveDataById,
    updateData
} from '@/lib/firebase/service'
import { createTransaction, getTransaction } from '@/lib/midtrans/transaction'
import { calculateOrderSummary } from '@/lib/orders/pricing'
import {
    adjustProductStocks,
    applyPaymentStatusToTransaction,
    validateAndEnrichOrderItems
} from '@/lib/orders/server'
import { Product } from '@/types/product.type'
import { ShippingMethod, TransactionRecord } from '@/types/transaction.type'
import { response } from '@/utils/responseApi'
import { verify } from '@/utils/verifyToken'
import { randomUUID } from 'crypto'
import { arrayUnion } from 'firebase/firestore'
import { NextApiRequest, NextApiResponse } from 'next'

type Data = {
    status: boolean
    statusCode: number
    message: string
}

export default function handler(
    req: NextApiRequest,
    res: NextApiResponse<Data>
) {
    if (req.method === 'GET') {
        const order_id = req.query.order_id?.toString()
        if (!order_id) {
            return response(res, false, 400, 'Order ID is required', {})
        }

        verify(req, res, false, async (decoded: { id: string }) => {
            await getTransaction(order_id, async (resT: any) => {
                if (!resT) {
                    return response(res, false, 500, 'Failed to get transaction', {})
                }
                try {
                    const user: any = await retrieveDataById('users', decoded.id)
                    if (!user) {
                        return response(res, false, 404, 'User not found', {})
                    }

                    let matchedOrder: TransactionRecord | null = null
                    let stockToRestoreItems: TransactionRecord['items'] | null = null

                    const transactions = (user.transactions ?? []).map(
                        (data: TransactionRecord) => {
                            if (data.order_id === order_id) {
                                const { updatedTx, shouldRestoreStock } =
                                    applyPaymentStatusToTransaction(
                                        data,
                                        resT.transaction_status
                                    )
                                matchedOrder = updatedTx
                                if (shouldRestoreStock) {
                                    stockToRestoreItems = data.items ?? []
                                }
                                return updatedTx
                            }
                            return data
                        }
                    )

                    await updateData(
                        'users',
                        decoded.id,
                        { transactions },
                        async (result: boolean) => {
                            if (result) {
                                if (stockToRestoreItems) {
                                    await adjustProductStocks(
                                        stockToRestoreItems,
                                        'restore'
                                    )
                                }
                                return response(res, true, 200, 'success', {
                                    ...resT,
                                    order: matchedOrder
                                })
                            }
                            return response(res, false, 400, 'failed', {})
                        }
                    )
                } catch (error) {
                    console.error('GET /api/transaction error:', error)
                    response(res, false, 500, 'Internal Server Error', {})
                }
            })
        })
    } else if (req.method === 'POST') {
        const payload = req.body
        const orderId = randomUUID()

        verify(req, res, false, async (decoded: { id: string }) => {
            try {
                const user: any = await retrieveDataById('users', decoded.id)
                if (!user) {
                    return response(res, false, 404, 'User not found', {})
                }

                const products = (await retrieveData('products')) as Product[]
                const validation = validateAndEnrichOrderItems(
                    payload?.transaction?.items ?? [],
                    products
                )

                if (!validation.valid) {
                    return response(res, false, 400, validation.message, {})
                }

                const requestedShipping = (payload?.transaction?.shipping_method ||
                    'standard') as ShippingMethod
                const summary = calculateOrderSummary(
                    validation.enrichedItems,
                    products,
                    requestedShipping
                )

                if (summary.grandTotal <= 0) {
                    return response(res, false, 400, 'Invalid order total', {})
                }

                const rawAddress = payload?.transaction?.address
                if (
                    !summary.isDigitalOnly &&
                    (!rawAddress ||
                        !rawAddress.recipient ||
                        !rawAddress.addressline ||
                        !rawAddress.phone)
                ) {
                    return response(
                        res,
                        false,
                        400,
                        'Shipping address is required for physical items',
                        {}
                    )
                }

                const trasactionData = {
                    transaction_details: {
                        order_id: orderId,
                        gross_amount: summary.grandTotal
                    },
                    credit_card: {
                        secure: true
                    },
                    customer_details: {
                        first_name: user.fullname,
                        email: user.email,
                        phone: user.phone ?? ''
                    }
                }

                await createTransaction(trasactionData, async (transaction: any) => {
                    if (!transaction) {
                        return response(
                            res,
                            false,
                            500,
                            'Failed to create transaction',
                            {}
                        )
                    }

                    const cleanAddress = rawAddress ? { ...rawAddress } : null
                    if (cleanAddress) {
                        delete cleanAddress.isMain
                    }

                    const newTransaction: TransactionRecord = {
                        items: validation.enrichedItems,
                        address: cleanAddress,
                        subtotal: summary.subtotal,
                        tax: summary.tax,
                        shipping_cost: summary.shippingCost,
                        shipping_method: summary.resolvedShippingMethod,
                        total: summary.grandTotal,
                        commission_note:
                            payload?.transaction?.commission_note || '',
                        token: transaction.token,
                        redirect_url: transaction.redirect_url,
                        status: 'pending',
                        fulfillment_status: 'pending_payment',
                        courier: summary.isDigitalOnly ? 'Digital Delivery' : '',
                        tracking_number: '',
                        order_id: orderId,
                        created_at: new Date().toISOString(),
                        stock_deducted: true,
                        stock_restored: false
                    }

                    const data = {
                        carts: [],
                        transactions: arrayUnion(newTransaction)
                    }

                    await updateData(
                        'users',
                        decoded.id,
                        data,
                        async (result: boolean) => {
                            if (result) {
                                await adjustProductStocks(
                                    validation.enrichedItems,
                                    'deduct'
                                )
                                return response(res, true, 200, 'success', {
                                    ...transaction,
                                    order_id: orderId
                                })
                            }
                            return response(res, false, 400, 'failed', {})
                        }
                    )
                })
            } catch (error) {
                console.error('POST /api/transaction error:', error)
                response(res, false, 500, 'Internal Server Error', {})
            }
        })
    } else {
        response(res, false, 405, 'Method Not Allowed')
    }
}
