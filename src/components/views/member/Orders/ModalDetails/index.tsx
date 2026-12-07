/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef } from 'react'
import styles from './Modal.module.scss'
import FallbackImage from '@/components/ui/FallbackImage'
import convertIDR from '@/utils/currency'
import {
    deriveFulfillmentStatus,
    getFulfillmentStatusMeta,
    getPaymentStatusMeta
} from '@/utils/orderStatus'

type PropTypes = {
    onClose: any
    data: any
}

const ModalDetails = (props: PropTypes) => {
    const { onClose, data } = props

    const ref: any = useRef()
    useEffect(() => {
        const handleClickOutside = (event: any) => {
            if (ref.current && !ref.current.contains(event.target)) {
                onClose()
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => {
            document.removeEventListener('mousedown', handleClickOutside)
        }
    }, [onClose])

    const items = Array.isArray(data?.items) ? data.items : []
    const paymentMeta = getPaymentStatusMeta(data?.status)
    const fulfillmentMeta = getFulfillmentStatusMeta(
        deriveFulfillmentStatus(data?.status, data?.fulfillment_status)
    )

    return (
        <div className={styles.modal}>
            <div className={styles.modal__main} ref={ref}>
                <h2>Detail Order</h2>
                <div className={styles.modal__main__meta}>
                    <div>
                        <strong>Order ID:</strong> {data?.order_id}
                    </div>
                    <div>
                        <strong>Payment:</strong> {paymentMeta.label} |{' '}
                        <strong>Progress:</strong> {fulfillmentMeta.label}
                    </div>
                    {(data?.courier || data?.tracking_number) && (
                        <div>
                            <strong>Shipping / Delivery:</strong>{' '}
                            {data?.courier || '-'}{' '}
                            {data?.tracking_number
                                ? `(${data.tracking_number})`
                                : ''}
                        </div>
                    )}
                </div>
                <div className={styles.modal__main__order}>
                    {items.map((v: any, idx: number) => (
                        <div
                            key={`${v.id}-${v.type}-${idx}`}
                            className={styles.modal__main__order__list}
                        >
                            <FallbackImage
                                src={v.image ?? '/default-product.png'}
                                alt={v.name || 'Order item'}
                                height={100}
                                width={100}
                            />
                            <div
                                className={
                                    styles.modal__main__order__list__detail
                                }
                            >
                                <h3>{v.name}</h3>
                                <div>Type: {v.type}</div>
                                <div>Qty: {v.qty}</div>
                                <div>Price: {convertIDR(v.price ?? 0)}</div>
                            </div>
                        </div>
                    ))}
                </div>
                {data?.commission_note && (
                    <div className={styles.modal__main__section}>
                        <h3>Commission / Order Notes</h3>
                        <p>{data.commission_note}</p>
                    </div>
                )}
                {data?.address && (
                    <div className={styles.modal__main__section}>
                        <h3>Shipping Address</h3>
                        <h4>{data.address.recipient}</h4>
                        <div>
                            {data.address.addressline}
                            {data.address.note ? ` (${data.address.note})` : ''}
                        </div>
                        <div>No Telp: {data.address.phone}</div>
                    </div>
                )}
                <div className={styles.modal__main__section}>
                    <h3>Summary</h3>
                    {data?.subtotal !== undefined && (
                        <div>Subtotal: {convertIDR(data.subtotal)}</div>
                    )}
                    {data?.tax !== undefined && (
                        <div>Tax (10%): {convertIDR(data.tax)}</div>
                    )}
                    {data?.shipping_cost !== undefined && (
                        <div>
                            Shipping ({data.shipping_method || 'standard'}):{' '}
                            {convertIDR(data.shipping_cost)}
                        </div>
                    )}
                    <div>
                        <strong>Total: {convertIDR(data?.total ?? 0)}</strong>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default ModalDetails
