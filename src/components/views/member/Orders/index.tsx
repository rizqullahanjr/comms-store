/* eslint-disable @typescript-eslint/no-explicit-any */
import MemberLayout from '@/components/layouts/MemberLayout'
import styles from './Orders.module.scss'
import Button from '@/components/ui/Button'
import Script from 'next/script'
import { useContext, useState } from 'react'
import ModalDetails from './ModalDetails'
import convertIDR from '@/utils/currency'
import transactionService from '@/services/transaction'
import { ToasterContext } from '@/contexts/ToasterContext'
import {
    deriveFulfillmentStatus,
    getFulfillmentStatusMeta,
    getPaymentStatusMeta,
    isCancelledPaymentStatus,
    isPaidPaymentStatus
} from '@/utils/orderStatus'
import { useRouter } from 'next/router'

type PropType = {
    users: any
    refetchOrders?: () => Promise<void> | void
}

const OrdersMemberView = (props: PropType) => {
    const { users, refetchOrders } = props
    const { setToaster } = useContext(ToasterContext)
    const router = useRouter()
    const [detail, setDetail] = useState<any>(null)
    const [refreshingOrderId, setRefreshingOrderId] = useState<string | null>(
        null
    )

    const handlePayment = (token: string, orderId: string) => {
        if (!window.snap || !token) return
        window.snap.pay(token, {
            onSuccess: () => router.push(`/transaction?order_id=${orderId}`),
            onPending: () => router.push(`/transaction?order_id=${orderId}`),
            onClose: () => {
                refetchOrders?.()
            }
        })
    }

    const handleRefreshStatus = async (orderId: string) => {
        setRefreshingOrderId(orderId)
        try {
            const { data } = await transactionService.getTransaction(orderId)
            const status = data?.data?.transaction_status
            await refetchOrders?.()
            setToaster({
                variant: 'success',
                message: `Status updated: ${getPaymentStatusMeta(status).label}`
            })
        } catch (error) {
            console.error('Failed to refresh status:', error)
            setToaster({
                variant: 'danger',
                message: 'Failed to refresh payment status'
            })
        } finally {
            setRefreshingOrderId(null)
        }
    }

    const transactions = [...(users?.transactions ?? [])].sort((a: any, b: any) => {
        const tA = a?.created_at ? Date.parse(a.created_at) : 0
        const tB = b?.created_at ? Date.parse(b.created_at) : 0
        return tB - tA
    })

    return (
        <MemberLayout>
            <Script
                src='https://app.sandbox.midtrans.com/snap/snap.js'
                data-client-key={
                    process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY ?? ''
                }
            />
            <div className={styles.orders}>
                <h1>My Orders</h1>
                {transactions.length === 0 ? (
                    <p className={styles.orders__empty}>
                        You have no orders yet.
                    </p>
                ) : (
                    <table className={styles.orders__table}>
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Items</th>
                                <th>Qty</th>
                                <th>Total</th>
                                <th>Payment</th>
                                <th>Progress</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {transactions.map((data: any, i: number) => {
                                const items = Array.isArray(data?.items)
                                    ? data.items
                                    : []
                                const firstItemName = items[0]?.name || 'Order'
                                const itemLabel =
                                    items.length > 1
                                        ? `${firstItemName} (+${items.length - 1} more)`
                                        : firstItemName
                                const totalQty = items.reduce(
                                    (sum: number, item: any) =>
                                        sum + (Number(item?.qty) || 0),
                                    0
                                )
                                const paymentMeta = getPaymentStatusMeta(
                                    data.status
                                )
                                const effectiveFulfillment =
                                    deriveFulfillmentStatus(
                                        data.status,
                                        data.fulfillment_status
                                    )
                                const fulfillmentMeta =
                                    getFulfillmentStatusMeta(
                                        effectiveFulfillment
                                    )
                                const isPaid = isPaidPaymentStatus(data.status)
                                const isCancelled = isCancelledPaymentStatus(
                                    data.status
                                )

                                return (
                                    <tr key={data.order_id}>
                                        <td>{i + 1}</td>
                                        <td>{itemLabel}</td>
                                        <td>{totalQty}</td>
                                        <td>{convertIDR(data.total)}</td>
                                        <td>
                                            <span
                                                className={`${styles.badge} ${styles[`badge__${paymentMeta.tone}`]}`}
                                            >
                                                {paymentMeta.label}
                                            </span>
                                        </td>
                                        <td>
                                            <span
                                                className={`${styles.badge} ${styles[`badge__${fulfillmentMeta.tone}`]}`}
                                            >
                                                {fulfillmentMeta.label}
                                            </span>
                                            {data.tracking_number && (
                                                <div
                                                    className={
                                                        styles.orders__tracking
                                                    }
                                                >
                                                    {data.courier
                                                        ? `${data.courier}: `
                                                        : 'Resi: '}
                                                    {data.tracking_number}
                                                </div>
                                            )}
                                        </td>
                                        <td>
                                            <div
                                                className={
                                                    styles.orders__table__actions
                                                }
                                            >
                                                <Button
                                                    type='button'
                                                    className={
                                                        styles.orders__table__actions__detail
                                                    }
                                                    onClick={() =>
                                                        setDetail(data)
                                                    }
                                                >
                                                    <i className='bx bx-purchase-tag'></i>
                                                </Button>
                                                {!isPaid && !isCancelled && (
                                                    <Button
                                                        type='button'
                                                        className={
                                                            styles.orders__table__actions__refresh
                                                        }
                                                        disabled={
                                                            refreshingOrderId ===
                                                            data.order_id
                                                        }
                                                        onClick={() =>
                                                            handleRefreshStatus(
                                                                data.order_id
                                                            )
                                                        }
                                                    >
                                                        <i
                                                            className={`bx bx-refresh ${
                                                                refreshingOrderId ===
                                                                data.order_id
                                                                    ? 'bx-spin'
                                                                    : ''
                                                            }`}
                                                        ></i>
                                                    </Button>
                                                )}
                                                <Button
                                                    type='button'
                                                    className={
                                                        styles.orders__table__actions__pay
                                                    }
                                                    onClick={() =>
                                                        !isPaid &&
                                                        !isCancelled &&
                                                        handlePayment(
                                                            data.token,
                                                            data.order_id
                                                        )
                                                    }
                                                    disabled={
                                                        isPaid || isCancelled
                                                    }
                                                >
                                                    <i className='bx bx-money'></i>
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                )}
            </div>
            {detail && (
                <ModalDetails data={detail} onClose={() => setDetail(null)} />
            )}
        </MemberLayout>
    )
}

export default OrdersMemberView
