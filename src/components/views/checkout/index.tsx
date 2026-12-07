/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-empty-object-type */
import { Product } from '@/types/product.type'
import styles from './Checkout.module.scss'
import FallbackImage from '@/components/ui/FallbackImage'
import convertIDR from '@/utils/currency'
import {
    Dispatch,
    Fragment,
    SetStateAction,
    useContext,
    useEffect,
    useState
} from 'react'
import Button from '@/components/ui/Button'
import TextArea from '@/components/ui/TextArea'
import Modal from './Modal'
import Script from 'next/script'
import transactionService from '@/services/transaction'
import { ToasterContext } from '@/contexts/ToasterContext'
import { CartContext } from '@/contexts/CartContext'
import { useRouter } from 'next/router'
import {
    SHIPPING_OPTIONS,
    calculateOrderSummary,
    hasServiceItem
} from '@/lib/orders/pricing'
import { ShippingMethod } from '@/types/transaction.type'
import Link from 'next/link'

declare global {
    interface Window {
        snap: any
    }
}

type Proptypes = {
    profile: any
    products: Product[]
    setProfile: Dispatch<SetStateAction<any>>
}

const CheckoutView = (props: Proptypes) => {
    const { profile, products, setProfile } = props
    const { setToaster } = useContext(ToasterContext)
    const { setCart } = useContext(CartContext)
    const router = useRouter()

    const [modalAddress, setModalAddress] = useState(false)
    const [selectedAddress, setSelectedAddress] = useState(0)
    const [shippingMethod, setShippingMethod] =
        useState<ShippingMethod>('standard')
    const [commissionNote, setCommissionNote] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)

    useEffect(() => {
        if (!profile?.address || profile.address.length === 0) {
            setSelectedAddress(0)
            return
        }
        const mainIdx = profile.address.findIndex((v: any) => v.isMain)
        if (mainIdx >= 0) {
            setSelectedAddress(mainIdx)
        } else if (selectedAddress >= profile.address.length) {
            setSelectedAddress(0)
        }
    }, [profile, selectedAddress])

    const getProduct = (id: string) => {
        return products.find(product => product.id === id)
    }

    const cartItems = profile?.carts ?? []
    const {
        subtotal,
        tax,
        shippingCost,
        grandTotal,
        isDigitalOnly,
        resolvedShippingMethod
    } = calculateOrderSummary(cartItems, products, shippingMethod)
    const includesService = hasServiceItem(cartItems, products)

    const handleCheckout = async () => {
        if (!cartItems || cartItems.length === 0) {
            setToaster({
                variant: 'danger',
                message: 'Your cart is empty'
            })
            return
        }

        const chosenAddress = profile?.address?.[selectedAddress]
        if (!isDigitalOnly && !chosenAddress) {
            setToaster({
                variant: 'danger',
                message: 'Please add a shipping address first'
            })
            setModalAddress(true)
            return
        }

        if (includesService && !commissionNote.trim()) {
            setToaster({
                variant: 'danger',
                message: 'Please provide your commission brief or notes'
            })
            return
        }

        setIsSubmitting(true)
        try {
            const { data } = await transactionService.generateTransaction({
                transaction: {
                    items: cartItems,
                    address: chosenAddress ?? null,
                    shipping_method: resolvedShippingMethod,
                    commission_note: commissionNote.trim(),
                    total: grandTotal.toFixed(0)
                }
            })

            const snapToken = data?.data?.token
            const orderId = data?.data?.order_id
            setCart([])

            if (snapToken && window.snap) {
                window.snap.pay(snapToken, {
                    onSuccess: () => {
                        router.push(`/transaction?order_id=${orderId}`)
                    },
                    onPending: () => {
                        router.push(`/transaction?order_id=${orderId}`)
                    },
                    onError: () => {
                        setToaster({
                            variant: 'danger',
                            message: 'Payment failed, please retry from My Orders'
                        })
                        router.push('/member/orders')
                    },
                    onClose: () => {
                        router.push('/member/orders')
                    }
                })
            } else {
                router.push('/member/orders')
            }
        } catch (error: any) {
            console.error('Checkout error:', error)
            const msg =
                error?.response?.data?.message || 'Failed to create transaction'
            setToaster({
                variant: 'danger',
                message: msg
            })
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <>
            <Script
                src='https://app.sandbox.midtrans.com/snap/snap.js'
                data-client-key={
                    process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY ?? ''
                }
            />
            {profile && (
                <div className={styles.checkout}>
                    <div className={styles.checkout__main}>
                        <h1 className={styles.checkout__main__title}>
                            Checkout Page
                        </h1>
                        {isDigitalOnly ? (
                            <div className={styles.checkout__main__address}>
                                <h3
                                    className={
                                        styles.checkout__main__address__title
                                    }
                                >
                                    Digital Delivery (Commission / Services)
                                </h3>
                                <p>
                                    No physical shipping address required.
                                    Please include your commission brief below.
                                </p>
                            </div>
                        ) : profile?.address && profile.address.length > 0 ? (
                            <div className={styles.checkout__main__address}>
                                <h3
                                    className={
                                        styles.checkout__main__address__title
                                    }
                                >
                                    {
                                        profile.address[selectedAddress]
                                            ?.addressline
                                    }{' '}
                                    (
                                    {profile.address[selectedAddress]?.note ||
                                        '-'}
                                    )
                                </h3>
                                <div
                                    className={
                                        styles.checkout__main__address__selected
                                    }
                                >
                                    <h4>
                                        {
                                            profile.address[selectedAddress]
                                                ?.recipient
                                        }{' '}
                                        -{' '}
                                        {
                                            profile.address[selectedAddress]
                                                ?.phone
                                        }
                                    </h4>
                                </div>
                                <Button
                                    className={
                                        styles.checkout__main__address__button
                                    }
                                    type='button'
                                    onClick={() => setModalAddress(true)}
                                >
                                    Change Address
                                </Button>
                            </div>
                        ) : (
                            <div className={styles.checkout__main__address}>
                                <p>No shipping address added yet.</p>
                                <Button
                                    className={
                                        styles.checkout__main__address__button
                                    }
                                    type='button'
                                    onClick={() => setModalAddress(true)}
                                >
                                    Add Address
                                </Button>
                            </div>
                        )}

                        {!isDigitalOnly && cartItems.length > 0 && (
                            <div className={styles.checkout__main__shipping}>
                                <h3>Shipping Method</h3>
                                <div
                                    className={
                                        styles.checkout__main__shipping__options
                                    }
                                >
                                    {(['standard', 'express'] as const).map(
                                        methodKey => {
                                            const option =
                                                SHIPPING_OPTIONS[methodKey]
                                            return (
                                                <label
                                                    key={option.value}
                                                    className={`${styles.checkout__main__shipping__option} ${
                                                        shippingMethod ===
                                                        option.value
                                                            ? styles.checkout__main__shipping__option__active
                                                            : ''
                                                    }`}
                                                >
                                                    <input
                                                        type='radio'
                                                        name='shippingMethod'
                                                        value={option.value}
                                                        checked={
                                                            shippingMethod ===
                                                            option.value
                                                        }
                                                        onChange={() =>
                                                            setShippingMethod(
                                                                option.value
                                                            )
                                                        }
                                                    />
                                                    <span>{option.label}</span>
                                                    <strong>
                                                        {convertIDR(option.cost)}
                                                    </strong>
                                                </label>
                                            )
                                        }
                                    )}
                                </div>
                            </div>
                        )}

                        {cartItems.length > 0 && (
                            <div className={styles.checkout__main__notes}>
                                <TextArea
                                    label={
                                        includesService
                                            ? 'Commission Brief / Reference Link (Required for Services)'
                                            : 'Order Notes (Optional)'
                                    }
                                    name='commission_note'
                                    placeholder={
                                        includesService
                                            ? 'Describe character details, pose, mood, or paste reference image link...'
                                            : 'Any note for the seller...'
                                    }
                                    value={commissionNote}
                                    onChange={(e: any) =>
                                        setCommissionNote(e.target.value)
                                    }
                                />
                            </div>
                        )}

                        {cartItems.length === 0 ? (
                            <div className={styles.checkout__main__empty}>
                                <p>No items in cart to checkout.</p>
                                <Link href='/products'>
                                    <Button type='button'>
                                        Browse Products
                                    </Button>
                                </Link>
                            </div>
                        ) : (
                            <div className={styles.checkout__main__list}>
                                {cartItems.map(
                                    (item: {
                                        id: string
                                        type: string
                                        qty: number
                                        name: string
                                    }) => {
                                        const product = getProduct(item.id)
                                        const itemTotal = product
                                            ? product.price * item.qty
                                            : 0

                                        return (
                                            <Fragment
                                                key={`${item.id}-${item.type}`}
                                            >
                                                <div
                                                    className={
                                                        styles.checkout__main__list__item
                                                    }
                                                >
                                                    <div
                                                        className={
                                                            styles.checkout__main__list__item__image
                                                        }
                                                    >
                                                        <FallbackImage
                                                            src={
                                                                product?.image ??
                                                                '/default-product.png'
                                                            }
                                                            alt={`${item.id}-${item.type}`}
                                                            width={150}
                                                            height={150}
                                                        />
                                                    </div>
                                                    <div
                                                        className={
                                                            styles.checkout__main__list__item__info
                                                        }
                                                    >
                                                        <h3
                                                            className={
                                                                styles.checkout__main__list__item__info__title
                                                            }
                                                        >
                                                            {product?.name ||
                                                                item.name}
                                                        </h3>
                                                        <p
                                                            className={
                                                                styles.checkout__main__list__item__info__category
                                                            }
                                                        >
                                                            {product?.category}
                                                        </p>
                                                        <div
                                                            className={
                                                                styles.checkout__main__list__item__info__data
                                                            }
                                                        >
                                                            <div
                                                                className={
                                                                    styles.checkout__main__list__item__info__data__variant
                                                                }
                                                            >
                                                                <h4>Variant</h4>
                                                                {item.type}
                                                            </div>
                                                            <div
                                                                className={
                                                                    styles.checkout__main__list__item__info__data__qty
                                                                }
                                                            >
                                                                <h4>
                                                                    Quantity
                                                                </h4>
                                                                {item.qty}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <h4
                                                        className={
                                                            styles.checkout__main__list__item__price
                                                        }
                                                    >
                                                        {convertIDR(itemTotal)}
                                                    </h4>
                                                </div>
                                            </Fragment>
                                        )
                                    }
                                )}
                            </div>
                        )}
                    </div>
                    <div className={styles.checkout__summary}>
                        <h1 className={styles.checkout__summary__title}>
                            Summary
                        </h1>
                        <div className={styles.checkout__summary__details}>
                            <div
                                className={
                                    styles.checkout__summary__details__item
                                }
                            >
                                <span>Total Price</span>
                                <span>{convertIDR(subtotal)}</span>
                            </div>
                            <div
                                className={
                                    styles.checkout__summary__details__item
                                }
                            >
                                <span>Tax (10%)</span>
                                <span>{convertIDR(tax)}</span>
                            </div>
                            <div
                                className={
                                    styles.checkout__summary__details__item
                                }
                            >
                                <span>Shipping Cost</span>
                                <span>{convertIDR(shippingCost)}</span>
                            </div>
                            <div
                                className={
                                    styles.checkout__summary__details__item
                                }
                            >
                                <span>Grand Total</span>
                                <span>{convertIDR(grandTotal)}</span>
                            </div>
                        </div>
                        <Button
                            type='button'
                            onClick={handleCheckout}
                            disabled={isSubmitting || cartItems.length === 0}
                            variant='primary'
                            className={styles.checkout__summary__checkout}
                        >
                            {isSubmitting ? 'Processing...' : 'Payment'}
                        </Button>
                    </div>
                </div>
            )}
            {modalAddress && (
                <Modal
                    profile={profile}
                    selectedAddress={selectedAddress}
                    setModalAddress={setModalAddress}
                    setSelectedAddress={setSelectedAddress}
                    setProfile={setProfile}
                />
            )}
        </>
    )
}

export default CheckoutView
