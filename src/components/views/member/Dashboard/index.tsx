/* eslint-disable @typescript-eslint/no-explicit-any */
import MemberLayout from '@/components/layouts/MemberLayout'
import styles from './Dashboard.module.scss'
import Link from 'next/link'
import Button from '@/components/ui/Button'
import convertIDR from '@/utils/currency'
import {
    deriveFulfillmentStatus,
    getFulfillmentStatusMeta,
    getPaymentStatusMeta,
    isCancelledPaymentStatus,
    isPaidPaymentStatus
} from '@/utils/orderStatus'

type PropTypes = {
    profile: any
    isLoading?: boolean
}

const DashboardMemberView = (props: PropTypes) => {
    const { profile, isLoading } = props
    const transactions: any[] = [...(profile?.transactions ?? [])].sort(
        (a: any, b: any) => {
            const tA = a?.created_at ? Date.parse(a.created_at) : 0
            const tB = b?.created_at ? Date.parse(b.created_at) : 0
            return tB - tA
        }
    )

    const pendingCount = transactions.filter(
        tx =>
            !isPaidPaymentStatus(tx.status) &&
            !isCancelledPaymentStatus(tx.status)
    ).length
    const inProgressCount = transactions.filter(tx => {
        const f = deriveFulfillmentStatus(tx.status, tx.fulfillment_status)
        return f === 'processing' || f === 'shipped'
    }).length
    const completedCount = transactions.filter(
        tx =>
            deriveFulfillmentStatus(tx.status, tx.fulfillment_status) ===
            'completed'
    ).length

    const recentOrders = transactions.slice(0, 5)

    return (
        <MemberLayout>
            <div className={styles.dashboard}>
                <div className={styles.dashboard__header}>
                    <div>
                        <h1>
                            Welcome back
                            {profile?.fullname ? `, ${profile.fullname}` : ''}
                        </h1>
                        <p>Track your orders, payments, and shipping updates.</p>
                    </div>
                    <div className={styles.dashboard__actions}>
                        <Link href='/products'>
                            <Button type='button'>Browse Products</Button>
                        </Link>
                        <Link href='/cart'>
                            <Button type='button' variant='secondary'>
                                View Cart ({profile?.carts?.length ?? 0})
                            </Button>
                        </Link>
                    </div>
                </div>

                <div className={styles.dashboard__stats}>
                    <div className={styles.dashboard__card}>
                        <span>Total Orders</span>
                        <strong>{transactions.length}</strong>
                    </div>
                    <div className={styles.dashboard__card}>
                        <span>Pending Payment</span>
                        <strong>{pendingCount}</strong>
                    </div>
                    <div className={styles.dashboard__card}>
                        <span>In Progress / Shipped</span>
                        <strong>{inProgressCount}</strong>
                    </div>
                    <div className={styles.dashboard__card}>
                        <span>Completed</span>
                        <strong>{completedCount}</strong>
                    </div>
                </div>

                <div className={styles.dashboard__recent}>
                    <div className={styles.dashboard__recent__header}>
                        <h2>Recent Orders</h2>
                        <Link href='/member/orders'>See All Orders →</Link>
                    </div>
                    {isLoading ? (
                        <p className={styles.dashboard__empty}>Loading...</p>
                    ) : recentOrders.length === 0 ? (
                        <p className={styles.dashboard__empty}>
                            No orders placed yet.
                        </p>
                    ) : (
                        <table className={styles.dashboard__table}>
                            <thead>
                                <tr>
                                    <th>Order ID</th>
                                    <th>Total</th>
                                    <th>Payment</th>
                                    <th>Progress</th>
                                    <th>Tracking</th>
                                </tr>
                            </thead>
                            <tbody>
                                {recentOrders.map((tx: any) => {
                                    const paymentMeta = getPaymentStatusMeta(
                                        tx.status
                                    )
                                    const fulfillmentMeta =
                                        getFulfillmentStatusMeta(
                                            deriveFulfillmentStatus(
                                                tx.status,
                                                tx.fulfillment_status
                                            )
                                        )
                                    return (
                                        <tr key={tx.order_id}>
                                            <td>{tx.order_id}</td>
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
                                            <td>
                                                {tx.tracking_number
                                                    ? `${tx.courier ? `${tx.courier}: ` : ''}${tx.tracking_number}`
                                                    : '-'}
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    )}
                </div>

                <div className={styles.dashboard__quick}>
                    <Link href='/member/orders'>Manage Orders</Link>
                    <Link href='/member/profile'>Edit Profile &amp; Password</Link>
                </div>
            </div>
        </MemberLayout>
    )
}

export default DashboardMemberView
