// components/views/cart/index.tsx
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-empty-object-type */
import { Product } from '@/types/product.type'
import styles from './Cart.module.scss'
import FallbackImage from '@/components/ui/FallbackImage'
import convertIDR from '@/utils/currency'
import Select from '@/components/ui/Select'
import Input from '@/components/ui/Input'
import { Fragment, useContext } from 'react'
import Button from '@/components/ui/Button'
import userServices from '@/services/user'
import { ToasterContext } from '@/contexts/ToasterContext'
import { useRouter } from 'next/router'
import Link from 'next/link'
import { calculateOrderSummary } from '@/lib/orders/pricing'

type Proptypes = {
    cart: any[]
    products: Product[]
    setCart: (cart: any) => void
}

const CartView = (props: Proptypes) => {
    const { setToaster } = useContext(ToasterContext)
    const { cart, products, setCart } = props
    const router = useRouter()

    const getProduct = (id: string) => {
        return products.find(product => product.id === id)
    }

    const getVariantStock = (id: string, type: string): number => {
        const product = getProduct(id)
        const variant = product?.stock?.find(s => s.type === type)
        return Number(variant?.qty || 0)
    }

    const getOptionType = (id: string, selected: string) => {
        const product = getProduct(id)
        if (!product || !product.stock) return []

        return product.stock
            .filter(stock => Number(stock.qty) > 0 || stock.type === selected)
            .map(stock => ({
                label:
                    Number(stock.qty) > 0
                        ? `${stock.type} (${stock.qty})`
                        : `${stock.type} (Sold out)`,
                value: stock.type,
                selected: stock.type === selected
            }))
    }

    const persistCart = async (updatedCart: any[], successMessage?: string) => {
        const previousCart = cart
        setCart(updatedCart)
        try {
            await userServices.updateCart({ carts: updatedCart })
            window.dispatchEvent(new Event('cart-updated'))
            if (successMessage) {
                setToaster({
                    variant: 'success',
                    message: successMessage
                })
            }
        } catch (error) {
            console.error('Failed to update cart:', error)
            setCart(previousCart)
            setToaster({
                variant: 'danger',
                message: 'Failed to update cart'
            })
        }
    }

    const handleVariantChange = async (
        id: string,
        oldType: string,
        newType: string
    ) => {
        if (!newType || newType === oldType) return
        const targetMax = getVariantStock(id, newType)
        if (targetMax <= 0) {
            setToaster({
                variant: 'danger',
                message: 'Selected variant is out of stock'
            })
            return
        }

        const currentItem = cart.find(
            item => item.id === id && item.type === oldType
        )
        if (!currentItem) return

        const existingTarget = cart.find(
            item => item.id === id && item.type === newType
        )

        let updatedCart: any[]
        if (existingTarget) {
            const mergedQty = Math.min(
                targetMax,
                Number(existingTarget.qty) + Number(currentItem.qty)
            )
            updatedCart = cart
                .filter(item => !(item.id === id && item.type === oldType))
                .map(item =>
                    item.id === id && item.type === newType
                        ? { ...item, qty: mergedQty }
                        : item
                )
        } else {
            const clampedQty = Math.min(targetMax, Number(currentItem.qty) || 1)
            updatedCart = cart.map(item =>
                item.id === id && item.type === oldType
                    ? { ...item, type: newType, qty: clampedQty }
                    : item
            )
        }

        await persistCart(updatedCart)
    }

    const handleQtyChange = async (
        id: string,
        type: string,
        rawValue: string
    ) => {
        const maxStock = getVariantStock(id, type)
        const parsed = Math.floor(Number(rawValue))
        if (!Number.isFinite(parsed) || parsed < 1) return

        const clamped = maxStock > 0 ? Math.min(parsed, maxStock) : 1
        if (maxStock > 0 && parsed > maxStock) {
            setToaster({
                variant: 'danger',
                message: `Only ${maxStock} item(s) available in stock`
            })
        }

        const updatedCart = cart.map(item =>
            item.id === id && item.type === type
                ? { ...item, qty: clamped }
                : item
        )

        await persistCart(updatedCart)
    }

    const handleDelete = async (id: string, type: string) => {
        const updatedCart = cart.filter(
            item => !(item.id === id && item.type === type)
        )
        await persistCart(updatedCart, 'Product removed from cart')
    }

    const { subtotal, tax, shippingCost, grandTotal, isDigitalOnly } =
        calculateOrderSummary(cart || [], products || [], 'standard')

    const hasOutOfStockItem =
        products.length > 0 &&
        (cart || []).some(item => {
            const stock = getVariantStock(item.id, item.type)
            return stock <= 0 || Number(item.qty) > stock
        })

    return (
        <div className={styles.cart}>
            <div className={styles.cart__main}>
                <h1 className={styles.cart__main__title}>Cart Page</h1>
                {!cart || cart.length === 0 ? (
                    <div className={styles.cart__main__empty}>
                        <p>Your cart is currently empty.</p>
                        <Link href='/products'>
                            <Button type='button'>Browse Products</Button>
                        </Link>
                    </div>
                ) : (
                    <div className={styles.cart__main__list}>
                        {cart.map(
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
                                const maxStock = getVariantStock(
                                    item.id,
                                    item.type
                                )

                                return (
                                    <Fragment key={`${item.id}-${item.type}`}>
                                        <div
                                            className={
                                                styles.cart__main__list__item
                                            }
                                        >
                                            <div
                                                className={
                                                    styles.cart__main__list__item__image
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
                                                    styles.cart__main__list__item__info
                                                }
                                            >
                                                <h3
                                                    className={
                                                        styles.cart__main__list__item__info__title
                                                    }
                                                >
                                                    {product?.name || item.name}
                                                </h3>
                                                <p
                                                    className={
                                                        styles.cart__main__list__item__info__category
                                                    }
                                                >
                                                    {product?.category}
                                                </p>
                                                <div
                                                    className={
                                                        styles.cart__main__list__item__info__data
                                                    }
                                                >
                                                    <div
                                                        className={
                                                            styles.cart__main__list__item__info__data__variant
                                                        }
                                                    >
                                                        <h4>Variant</h4>
                                                        <Select
                                                            name={`type-${item.id}-${item.type}`}
                                                            value={item.type}
                                                            onChange={e =>
                                                                handleVariantChange(
                                                                    item.id,
                                                                    item.type,
                                                                    e.target
                                                                        .value
                                                                )
                                                            }
                                                            options={getOptionType(
                                                                item.id,
                                                                item.type
                                                            )}
                                                        />
                                                    </div>
                                                    <div
                                                        className={
                                                            styles.cart__main__list__item__info__data__qty
                                                        }
                                                    >
                                                        <h4>Quantity</h4>
                                                        <Input
                                                            type='number'
                                                            name={`qty-${item.id}-${item.type}`}
                                                            value={item.qty}
                                                            min={1}
                                                            max={
                                                                maxStock > 0
                                                                    ? maxStock
                                                                    : undefined
                                                            }
                                                            onChange={e =>
                                                                handleQtyChange(
                                                                    item.id,
                                                                    item.type,
                                                                    e.target
                                                                        .value
                                                                )
                                                            }
                                                        />
                                                        {maxStock <= 0 &&
                                                            products.length >
                                                                0 && (
                                                                <span
                                                                    className={
                                                                        styles.cart__main__list__item__info__stockWarn
                                                                    }
                                                                >
                                                                    Out of stock
                                                                </span>
                                                            )}
                                                    </div>
                                                </div>
                                                <button
                                                    type='button'
                                                    className={
                                                        styles.cart__main__list__item__info__delete
                                                    }
                                                    onClick={() =>
                                                        handleDelete(
                                                            item.id,
                                                            item.type
                                                        )
                                                    }
                                                >
                                                    <i className='bx bx-trash' />
                                                </button>
                                            </div>
                                            <h4
                                                className={
                                                    styles.cart__main__list__item__price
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
            <div className={styles.cart__summary}>
                <h1 className={styles.cart__summary__title}>Summary</h1>
                <div className={styles.cart__summary__details}>
                    <div className={styles.cart__summary__details__item}>
                        <span>Total Price</span>
                        <span>{convertIDR(subtotal)}</span>
                    </div>
                    <div className={styles.cart__summary__details__item}>
                        <span>Tax (10%)</span>
                        <span>{convertIDR(tax)}</span>
                    </div>
                    <div className={styles.cart__summary__details__item}>
                        <span>
                            {isDigitalOnly
                                ? 'Shipping (Digital)'
                                : 'Est. Shipping'}
                        </span>
                        <span>{convertIDR(shippingCost)}</span>
                    </div>
                    <div className={styles.cart__summary__details__item}>
                        <span>Grand Total</span>
                        <span>{convertIDR(grandTotal)}</span>
                    </div>
                </div>
                <Button
                    type='button'
                    disabled={
                        !cart || cart.length === 0 || hasOutOfStockItem
                    }
                    onClick={() => {
                        router.push('/checkout')
                    }}
                    variant='primary'
                    className={styles.cart__summary__checkout}
                >
                    Checkout
                </Button>
            </div>
        </div>
    )
}

export default CartView
