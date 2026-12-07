/* eslint-disable @typescript-eslint/no-explicit-any */
import Button from '@/components/ui/Button'
import styles from './Transaction.module.scss'
import { useRouter } from 'next/router'
import convertIDR from '@/utils/currency'
import {
    getPaymentStatusMeta,
    isCancelledPaymentStatus,
    isPaidPaymentStatus
} from '@/utils/orderStatus'

type PropTypes = {
    transaction: any
    isLoading: boolean
    error?: string
    onRefresh: () => void
}

const TransactionView = (props: PropTypes) => {
    const { transaction, isLoading, error, onRefresh } = props
    const router = useRouter()

    const status = transaction?.transaction_status || transaction?.order?.status
    const statusMeta = getPaymentStatusMeta(status)
    const isPaid = isPaidPaymentStatus(status)
    const isCancelled = isCancelledPaymentStatus(status)

    return (
        <div className={styles.transaction}>
            {isLoading ? (
                <div className={styles.transaction__card}>
                    <h1>Checking your transaction status...</h1>
                </div>
            ) : error ? (
                <div className={styles.transaction__card}>
                    <h1>{error}</h1>
                    <div className={styles.transaction__actions}>
                        <Button type='button' onClick={onRefresh}>
                            Retry
                        </Button>
                        <Button
                            type='button'
                            variant='secondary'
                            onClick={() => router.push('/member/orders')}
                        >
                            Go to My Orders
                        </Button>
                    </div>
                </div>
            ) : (
                <div className={styles.transaction__card}>
                    <i
                        className={`bx ${
                            isPaid
                                ? 'bxs-check-circle'
                                : isCancelled
                                  ? 'bxs-x-circle'
                                  : 'bxs-time-five'
                        } ${styles.transaction__icon} ${
                            styles[`transaction__icon__${statusMeta.tone}`]
                        }`}
                    />
                    <h1>
                        {isPaid
                            ? 'Payment Confirmed!'
                            : isCancelled
                              ? 'Payment Cancelled / Expired'
                              : 'Waiting for Payment'}
                    </h1>
                    <p className={styles.transaction__subtitle}>
                        {isPaid
                            ? 'Thank you! Your order is now being processed.'
                            : isCancelled
                              ? 'This transaction was cancelled or expired. Any reserved stock has been released.'
                              : 'Please complete your payment via Midtrans or refresh to check the latest status.'}
                    </p>
                    <div className={styles.transaction__details}>
                        <div>
                            <span>Order ID:</span>{' '}
                            <strong>{transaction?.order_id || '-'}</strong>
                        </div>
                        <div>
                            <span>Payment Status:</span>{' '}
                            <strong>{statusMeta.label}</strong>
                        </div>
                        {transaction?.gross_amount && (
                            <div>
                                <span>Total:</span>{' '}
                                <strong>
                                    {convertIDR(transaction.gross_amount)}
                                </strong>
                            </div>
                        )}
                    </div>
                    <div className={styles.transaction__actions}>
                        {!isPaid && !isCancelled && (
                            <Button
                                type='button'
                                variant='secondary'
                                onClick={onRefresh}
                            >
                                Refresh Status
                            </Button>
                        )}
                        <Button
                            onClick={() => router.push('/member/orders')}
                            className={styles.transaction__button}
                            type='button'
                        >
                            Check Your Orders
                        </Button>
                    </div>
                </div>
            )}
        </div>
    )
}

export default TransactionView
