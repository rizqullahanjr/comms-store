/* eslint-disable @typescript-eslint/no-explicit-any */
import AdminLayout from '@/components/layouts/AdminLayout'
import styles from './Dashboard.module.scss'
import convertIDR from '@/utils/currency'
import Link from 'next/link'
import {
    deriveFulfillmentStatus,
    getFulfillmentStatusMeta,
    getPaymentStatusMeta,
    isPaidPaymentStatus
} from '@/utils/orderStatus'

type PropTypes = {
    transactions: any[]
    products: any[]
    users: any[]
    isLoading?: boolean
}

const DashboardAdminView = (props: PropTypes) => {
    const { transactions, products, users, isLoading } = props

    const totalRevenue = (transactions || []).reduce((sum, tx) => {
        return isPaidPaymentStatus(tx.status)
            ? sum + (Number(tx.total) || 0)
            : sum
    }, 0)

    const ordersToProcess = (transactions || []).filter(tx => {
        const effective = deriveFulfillmentStatus(
            tx.status,
            tx.fulfillment_status
        )
        return (
            isPaidPaymentStatus(tx.status) &&
            (effective === 'pending_payment' || effective === 'processing')
        )
    }).length

    const lowStockVariants: Array<{
        productId: string
        productName: string
        variant: string
        qty: number
    }> = []

    ;(products || []).forEach(product => {
        ;(product.stock || []).forEach((s: { type: string; qty: number }) => {
            const qty = Number(s.qty || 0)
            if (qty < 5) {
                lowStockVariants.push({
                    productId: product.id,
                    productName: product.name,
                    variant: s.type,
                    qty
                })
            }
        })
    })

    const recentOrders = (transactions || []).slice(0, 5)

    return (
        <AdminLayout>
            <div className={styles.dashboard}>
                <div className={styles.dashboard__header}>
                    <h1>Admin Dashboard</h1>
                    <p>Store sales, order queue, and inventory alerts.</p>
                </div>

                <div className={styles.dashboard__stats}>
                    <div className={styles.dashboard__card}>
                        <span>Total Revenue (Paid)</span>
                        <strong>{convertIDR(totalRevenue)}</strong>
                    </div>
                    <div className={styles.dashboard__card}>
                        <span>Orders to Process</span>
                        <strong>{ordersToProcess}</strong>
                    </div>
                    <div className={styles.dashboard__card}>
                        <span>Low / Out of Stock (&lt; 5)</span>
                        <strong>{lowStockVariants.length}</strong>
                    </div>
                    <div className={styles.dashboard__card}>
                        <span>Total Customers</span>
                        <strong>{users?.length ?? 0}</strong>
                    </div>
                </div>

                <div className={styles.dashboard__grid}>
                    <div className={styles.dashboard__panel}>
                        <div className={styles.dashboard__panel__header}>
                            <h2>Low Stock Alerts</h2>
                            <Link href='/admin/products'>Manage Products →</Link>
                        </div>
                        {isLoading ? (
                            <p className={styles.dashboard__empty}>Loading...</p>
                        ) : lowStockVariants.length === 0 ? (
                            <p className={styles.dashboard__empty}>
                                All product variants have healthy stock.
                            </p>
                        ) : (
                            <table className={styles.dashboard__table}>
                                <thead>
                                    <tr>
                                        <th>Product</th>
                                        <th>Variant</th>
                                        <th>Remaining</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {lowStockVariants
                                        .slice(0, 8)
                                        .map((item, idx) => (
                                            <tr
                                                key={`${item.productId}-${item.variant}-${idx}`}
                                            >
                                                <td>{item.productName}</td>
                                                <td>{item.variant}</td>
                                                <td>
                                                    <span
                                                        className={`${styles.badge} ${
                                                            item.qty === 0
                                                                ? styles.badge__danger
                                                                : styles.badge__warning
                                                        }`}
                                                    >
                                                        {item.qty === 0
                                                            ? 'Out of stock'
                                                            : `${item.qty} left`}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                </tbody>
                            </table>
                        )}
                    </div>

                    <div className={styles.dashboard__panel}>
                        <div className={styles.dashboard__panel__header}>
                            <h2>Recent Orders</h2>
                            <Link href='/admin/transactions'>
                                View All Orders →
                            </Link>
                        </div>
                        {isLoading ? (
                            <p className={styles.dashboard__empty}>Loading...</p>
                        ) : recentOrders.length === 0 ? (
                            <p className={styles.dashboard__empty}>
                                No transactions yet.
                            </p>
                        ) : (
                            <table className={styles.dashboard__table}>
                                <thead>
                                    <tr>
                                        <th>Customer</th>
                                        <th>Total</th>
                                        <th>Payment</th>
                                        <th>Fulfillment</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recentOrders.map((tx: any) => {
                                        const paymentMeta =
                                            getPaymentStatusMeta(tx.status)
                                        const fulfillmentMeta =
                                            getFulfillmentStatusMeta(
                                                deriveFulfillmentStatus(
                                                    tx.status,
                                                    tx.fulfillment_status
                                                )
                                            )
                                        return (
                                            <tr key={tx.order_id}>
                                                <td>
                                                    {tx.user?.fullname || '-'}
                                                </td>
                                                <td>{convertIDR(tx.total)}</td>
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
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        )}
                    </div>
                </div>
            </div>
        </AdminLayout>
    )
}

export default DashboardAdminView
