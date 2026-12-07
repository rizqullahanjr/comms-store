/* eslint-disable @typescript-eslint/no-explicit-any */
import { FormEvent, useContext, useEffect, useRef, useState } from 'react'
import styles from './Modal.module.scss'
import FallbackImage from '@/components/ui/FallbackImage'
import convertIDR from '@/utils/currency'
import Select from '@/components/ui/Select'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import userServices from '@/services/user'
import { ToasterContext } from '@/contexts/ToasterContext'
import {
    FULFILLMENT_OPTIONS,
    deriveFulfillmentStatus,
    getPaymentStatusMeta
} from '@/utils/orderStatus'

type PropTypes = {
    onClose: any
    data: any
    onUpdated?: (updatedOrder: any) => void
}

const ModalDetails = (props: PropTypes) => {
    const { onClose, data, onUpdated } = props
    const { setToaster } = useContext(ToasterContext)

    const [fulfillmentStatus, setFulfillmentStatus] = useState(
        deriveFulfillmentStatus(data?.status, data?.fulfillment_status)
    )
    const [courier, setCourier] = useState(data?.courier ?? '')
    const [trackingNumber, setTrackingNumber] = useState(
        data?.tracking_number ?? ''
    )
    const [isSaving, setIsSaving] = useState(false)

    useEffect(() => {
        setFulfillmentStatus(
            deriveFulfillmentStatus(data?.status, data?.fulfillment_status)
        )
        setCourier(data?.courier ?? '')
        setTrackingNumber(data?.tracking_number ?? '')
    }, [data])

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

    const handleSaveFulfillment = async (e: FormEvent) => {
        e.preventDefault()
        if (!data?.userId) {
            setToaster({
                variant: 'danger',
                message: 'Missing customer ID on order'
            })
            return
        }

        setIsSaving(true)
        try {
            const res = await userServices.updateTransactionStatus({
                userId: data.userId,
                order_id: data.order_id,
                fulfillment_status: fulfillmentStatus,
                courier,
                tracking_number: trackingNumber
            })

            if (res.status === 200) {
                onUpdated?.(res.data.data)
                setToaster({
                    variant: 'success',
                    message: 'Order fulfillment updated'
                })
            }
        } catch (error) {
            console.error('Failed to update fulfillment:', error)
            setToaster({
                variant: 'danger',
                message: 'Failed to update order fulfillment'
            })
        } finally {
            setIsSaving(false)
        }
    }

    const items = Array.isArray(data?.items) ? data.items : []
    const paymentMeta = getPaymentStatusMeta(data?.status)

    return (
        <div className={styles.modal}>
            <div className={styles.modal__main} ref={ref}>
                <h2>Detail Order</h2>
                <div className={styles.modal__main__section}>
                    <div>
                        <strong>Order ID:</strong> {data?.order_id}
                    </div>
                    <div>
                        <strong>Customer:</strong> {data?.user?.fullname || '-'}
                        {data?.user?.email ? ` (${data.user.email})` : ''}
                    </div>
                    <div>
                        <strong>Payment Status:</strong> {paymentMeta.label}
                    </div>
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

                <form
                    onSubmit={handleSaveFulfillment}
                    className={styles.modal__main__form}
                >
                    <h3>Order Fulfillment Management</h3>
                    <Select
                        label='Fulfillment Status'
                        name='fulfillment_status'
                        value={fulfillmentStatus}
                        onChange={e =>
                            setFulfillmentStatus(e.target.value as any)
                        }
                        options={FULFILLMENT_OPTIONS}
                    />
                    <Input
                        label='Courier / Delivery Method'
                        name='courier'
                        type='text'
                        placeholder='e.g. JNE, J&T, SiCepat, Digital Delivery'
                        value={courier}
                        onChange={e => setCourier(e.target.value)}
                    />
                    <Input
                        label='Tracking Number / Delivery Link'
                        name='tracking_number'
                        type='text'
                        placeholder='Nomor Resi or Drive/Result link'
                        value={trackingNumber}
                        onChange={e => setTrackingNumber(e.target.value)}
                    />
                    <Button type='submit' disabled={isSaving}>
                        {isSaving ? 'Saving...' : 'Save Fulfillment'}
                    </Button>
                </form>
            </div>
        </div>
    )
}

export default ModalDetails
