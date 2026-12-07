/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-empty-object-type */
import { Product } from '@/types/product.type'
import styles from './detailProduct.module.scss'
import FallbackImage from '@/components/ui/FallbackImage'
import convertIDR from '@/utils/currency'
import Button from '@/components/ui/Button'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/router'
import { useContext, useEffect, useMemo, useState } from 'react'
import userServices from '@/services/user'
import { ToasterContext } from '@/contexts/ToasterContext'

type PropTypes = {
    product: Product | any
    cart: any
    setCart?: (cart: any[]) => void
    productId: string | string[] | undefined
}

const DetailProductView = (props: PropTypes) => {
    const { setToaster } = useContext(ToasterContext)
    const { product, cart, setCart, productId } = props
    const { status }: any = useSession()
    const router = useRouter()
    const [selectedType, setSelectedType] = useState('')
    const [activeImage, setActiveImage] = useState<string>('')
    const [localCart, setLocalCart] = useState<any[]>(cart || [])

    useEffect(() => {
        setLocalCart(Array.isArray(cart) ? cart : [])
    }, [cart])

    const allImages = useMemo(() => {
        const list = [
            product?.image,
            ...(Array.isArray(product?.gallery) ? product.gallery : [])
        ].filter((img): img is string => Boolean(img))
        return Array.from(new Set(list))
    }, [product?.image, product?.gallery])

    useEffect(() => {
        setActiveImage(allImages[0] || '/default-product.png')
    }, [allImages])

    const isServiceProduct = useMemo(() => {
        const cat = (product?.category || '').trim().toLowerCase()
        return cat === 'services' || cat === 'service'
    }, [product?.category])

    const handleAddToCart = async () => {
        if (selectedType === '') {
            setToaster({
                variant: 'danger',
                message: 'Please select a variant first'
            })
            return
        }

        const variantStock = (product?.stock || []).find(
            (s: { type: string; qty: number }) => s.type === selectedType
        )
        const maxStock = Number(variantStock?.qty || 0)

        const existingItem = localCart.find(
            (item: any) =>
                item.id === productId && item.type === selectedType
        )
        const nextQty = existingItem ? Number(existingItem.qty) + 1 : 1

        if (nextQty > maxStock) {
            setToaster({
                variant: 'danger',
                message: `Maximum stock reached (${maxStock} available)`
            })
            return
        }

        let newCart = []
        if (existingItem) {
            newCart = localCart.map((item: any) =>
                item.id === productId && item.type === selectedType
                    ? { ...item, qty: nextQty }
                    : item
            )
        } else {
            newCart = [
                ...localCart,
                {
                    id: productId,
                    name: product.name,
                    image: product?.image || '/default-product.png',
                    type: selectedType,
                    qty: 1,
                    price: product.price
                }
            ]
        }

        try {
            const result = await userServices.addToCart({ carts: newCart })
            if (result.status === 200) {
                setLocalCart(newCart)
                setCart?.(newCart)
                setSelectedType('')
                setToaster({
                    variant: 'success',
                    message: 'Product Added to Cart'
                })
            }
        } catch (error) {
            console.log(error)
            setToaster({
                variant: 'danger',
                message: 'Failed to Add to Cart'
            })
        }
    }

    return (
        <div className={styles.detail}>
            <div className={styles.detail__main}>
                <div className={styles.detail__main__left}>
                    <FallbackImage
                        className={styles.detail__main__left__image}
                        src={activeImage || '/default-product.png'}
                        width={500}
                        height={500}
                        alt={product?.name || 'Product image'}
                    />
                    {allImages.length > 1 && (
                        <div className={styles.detail__main__left__thumbs}>
                            {allImages.map((imgUrl, idx) => (
                                <button
                                    key={`${imgUrl}-${idx}`}
                                    type='button'
                                    onClick={() => setActiveImage(imgUrl)}
                                    className={`${styles.detail__main__left__thumb} ${
                                        activeImage === imgUrl
                                            ? styles.detail__main__left__thumb__active
                                            : ''
                                    }`}
                                >
                                    <FallbackImage
                                        src={imgUrl}
                                        alt={`${product?.name || 'Product'} preview ${idx + 1}`}
                                        width={72}
                                        height={72}
                                    />
                                </button>
                            ))}
                        </div>
                    )}
                </div>
                <div className={styles.detail__main__right}>
                    <h1 className={styles.detail__main__right__title}>
                        {product?.name}
                    </h1>
                    <p className={styles.detail__main__right__category}>
                        {product?.category}
                    </p>
                    <p className={styles.detail__main__right__price}>
                        {convertIDR(product?.price)}
                    </p>
                    {isServiceProduct && (
                        <div className={styles.detail__main__right__serviceNote}>
                            Digital / Commission service — no shipping fee, add
                            your brief or reference link at checkout.
                        </div>
                    )}
                    <p className={styles.detail__main__right__description}>
                        {product?.description || 'No description provided'}
                    </p>
                    <p className={styles.detail__main__right__subtitle}>
                        Variant
                    </p>
                    <div className={styles.detail__main__right__type}>
                        {product?.stock?.map(
                            (item: { type: string; qty: number }) => (
                                <div
                                    className={
                                        styles.detail__main__right__type__item
                                    }
                                    key={item.type}
                                >
                                    <input
                                        className={
                                            styles.detail__main__right__type__item__input
                                        }
                                        type='radio'
                                        id={`type-${item.type}`}
                                        name='type'
                                        disabled={item.qty === 0}
                                        onChange={() =>
                                            setSelectedType(item.type)
                                        }
                                        checked={selectedType === item.type}
                                    />
                                    <label
                                        className={
                                            styles.detail__main__right__type__item__label
                                        }
                                        htmlFor={`type-${item.type}`}
                                    >
                                        {item.qty > 0
                                            ? `${item.type} (${item.qty} left)`
                                            : `${item.type} (Out of stock)`}
                                    </label>
                                </div>
                            )
                        )}
                    </div>
                    <Button
                        className={styles.detail__main__right__add}
                        type={status === 'authenticated' ? 'submit' : 'button'}
                        onClick={() => {
                            if (status === 'unauthenticated') {
                                router.push(
                                    `/auth/login?callbackUrl=${router.asPath}`
                                )
                            } else {
                                handleAddToCart()
                            }
                        }}
                    >
                        Add To Cart
                    </Button>
                </div>
            </div>
        </div>
    )
}

export default DetailProductView
