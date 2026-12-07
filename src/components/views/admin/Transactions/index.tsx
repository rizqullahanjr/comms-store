/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-empty-object-type */

import AdminLayout from '@/components/layouts/AdminLayout'
import styles from './Transactions.module.scss'
import convertIDR from '@/utils/currency'
import Button from '@/components/ui/Button'
import { Dispatch, SetStateAction, useMemo, useState } from 'react'
import ModalDetails from './ModalDetails'
import {
    FULFILLMENT_OPTIONS,
    deriveFulfillmentStatus,
    getFulfillmentStatusMeta,
    getPaymentStatusMeta
} from '@/utils/orderStatus'

type PropTypes = {
    transactions: any[]
    setTransactions: Dispatch<SetStateAction<any[]>>
    refetchTransactions?: () => Promise<void> | void
}

const TransactionsAdminView = (props: PropTypes) => {
    const { transactions, setTransactions, refetchTransactions } = props

    const [detail, setDetail] = useState<any>(null)
    const [searchQuery, setSearchQuery] = useState('')
    const [statusFilter, setStatusFilter] = useState('all')

    const filteredTransactions = useMemo(() => {
        const q = searchQuery.trim().toLowerCase()
        return (transactions || []).filter(tx => {
            const effectiveFulfillment = deriveFulfillmentStatus(
                tx.status,
                tx.fulfillment_status
            )

            if (
                statusFilter !== 'all' &&
                effectiveFulfillment !== statusFilter
            ) {
                return false
            }

            if (q) {
                const haystack = `${tx.user?.fullname || ''} ${tx.order_id || ''}`.toLowerCase()
                if (!haystack.includes(q)) return false
            }

            return true
        })
    }, [transactions, searchQuery, statusFilter])

    const handleUpdatedOrder = (updatedOrder: any) => {
        setTransactions(prev =>
            prev.map(tx =>
                tx.order_id === updatedOrder.order_id
                    ? { ...tx, ...updatedOrder }
                    : tx
            )
        )
        setDetail((prev: any) => (prev ? { ...prev, ...updatedOrder } : null))
        refetchTransactions?.()
    }

    return (
        <>
            <AdminLayout>
                <div className={styles.orders}>
                    <div className={styles.orders__header}>
                        <h1>Transactions Lists ({filteredTransactions.length})</h1>
                        <div className={styles.orders__controls}>
                            <input
                                type='search'
                                placeholder='Search customer or Order ID...'
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                className={styles.orders__controls__search}
                            />
                            <select
                                value={statusFilter}
                                onChange={e => setStatusFilter(e.target.value)}
                                className={styles.orders__controls__filter}
                                aria-label='Filter fulfillment status'
                            >
                                <option value='all'>All Statuses</option>
                                {FULFILLMENT_OPTIONS.map(opt => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                    {filteredTransactions.length === 0 ? (
                        <p className={styles.orders__empty}>
                            No matching transactions found.
                        </p>
                    ) : (
                        <table className={styles.orders__table}>
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Customer</th>
                                    <th>Order Id</th>
                                    <th>Items</th>
                                    <th>Total</th>
                                    <th>Payment</th>
                                    <th>Fulfillment</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredTransactions.map(
                                    (transaction: any, index: number) => {
                                        const items = Array.isArray(
                                            transaction.items
                                        )
                                            ? transaction.items
                                            : []
                                        const itemSummary =
                                            items.length > 1
                                                ? `${items[0]?.name || 'Item'} (+${items.length - 1})`
                                                : items[0]?.name || '-'
                                        const paymentMeta =
                                            getPaymentStatusMeta(
                                                transaction.status
                                            )
                                        const fulfillmentMeta =
                                            getFulfillmentStatusMeta(
                                                deriveFulfillmentStatus(
                                                    transaction.status,
                                                    transaction.fulfillment_status
                                                )
                                            )

                                        return (
                                            <tr key={transaction.order_id}>
                                                <td>{index + 1}</td>
                                                <td>
                                                    {transaction.user?.fullname ||
                                                        '-'}
                                                </td>
                                                <td>{transaction.order_id}</td>
                                                <td>{itemSummary}</td>
                                                <td>
                                                    {convertIDR(
                                                        transaction.total
                                                    )}
                                                </td>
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
                                                                setDetail(
                                                                    transaction
                                                                )
                                                            }
                                                        >
                                                            <i className='bx bx-purchase-tag'></i>
                                                        </Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        )
                                    }
                                )}
                            </tbody>
                        </table>
                    )}
                </div>
                {detail && (
                    <ModalDetails
                        data={detail}
                        onClose={() => setDetail(null)}
                        onUpdated={handleUpdatedOrder}
                    />
                )}
            </AdminLayout>
        </>
    )
}

export default TransactionsAdminView
