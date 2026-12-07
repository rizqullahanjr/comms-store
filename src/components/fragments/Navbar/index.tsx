import { signIn, signOut, useSession } from 'next-auth/react'
import styles from './Navbar.module.scss'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import FallbackImage from '@/components/ui/FallbackImage'
import { useRouter } from 'next/router'
import userServices from '@/services/user'

const Navbar = () => {
    const { data } = useSession()
    const [isDropdownOpen, setIsDropdownOpen] = useState(false)
    const [cartCount, setCartCount] = useState(0)
    const { pathname } = useRouter()

    const fetchCartCount = useCallback(async () => {
        if (!data) {
            setCartCount(0)
            return
        }
        try {
            const res = await userServices.getCart()
            const carts = Array.isArray(res?.data?.data) ? res.data.data : []
            const total = carts.reduce(
                (sum: number, item: { qty?: number }) =>
                    sum + (Number(item?.qty) || 0),
                0
            )
            setCartCount(total)
        } catch {
            setCartCount(0)
        }
    }, [data])

    useEffect(() => {
        fetchCartCount()
    }, [fetchCartCount])

    useEffect(() => {
        const handleCartUpdated = () => {
            fetchCartCount()
        }
        window.addEventListener('cart-updated', handleCartUpdated)
        return () => {
            window.removeEventListener('cart-updated', handleCartUpdated)
        }
    }, [fetchCartCount])

    const toggleDropdown = () => {
        setIsDropdownOpen(!isDropdownOpen)
    }

    return (
        <div className={styles.navbar}>
            <h1>
                <Link href='/'>Ness Store</Link>
            </h1>
            <div className={styles.navbar__nav}>
                <Link
                    href='/products'
                    className={`${styles.navbar__link} ${
                        pathname.startsWith('/products') ? styles.active : ''
                    }`}
                >
                    <i className='bx bxs-box' /> Products
                </Link>
                <Link
                    href='/'
                    className={`${styles.navbar__link} ${pathname === '/' ? styles.active : ''}`}
                >
                    <i className='bx bxs-info-circle' /> About
                </Link>
            </div>
            {data ? (
                <div className={styles.navbar__right}>
                    <Link
                        href='/cart'
                        className={styles.navbar__cart}
                        aria-label='Shopping cart'
                    >
                        <i className='bx bxs-cart' />
                        {cartCount > 0 && (
                            <span className={styles.navbar__cart__badge}>
                                {cartCount}
                            </span>
                        )}
                    </Link>
                    <div className={styles.navbar__profile}>
                        <div
                            className={styles.navbar__profile__container}
                            onClick={toggleDropdown}
                        >
                            <div className={styles.navbar__profile__image}>
                                <FallbackImage
                                    src={
                                        data.user?.image ||
                                        '/default-profile.svg'
                                    }
                                    fallbackSrc='/default-profile.svg'
                                    alt='Profile'
                                    width={40}
                                    height={40}
                                    className={styles.navbar__profile__image}
                                />
                            </div>
                            <i
                                className={`bx bx-chevron-down ${styles.navbar__profile__arrow} ${
                                    isDropdownOpen ? styles.rotate : ''
                                }`}
                            />
                        </div>
                        {isDropdownOpen && (
                            <div className={styles.navbar__profile__dropdown}>
                                <Link href='/member'>
                                    <i className='bx bxs-user' /> Member
                                </Link>
                                <Link href='/cart'>
                                    <i className='bx bxs-cart' /> Cart
                                    {cartCount > 0 ? ` (${cartCount})` : ''}
                                </Link>
                                {(data?.user as { role: string })?.role ===
                                    'admin' && (
                                    <Link href='/admin'>
                                        <i className='bx bxs-cog' /> Admin
                                    </Link>
                                )}
                                <button onClick={() => signOut()}>
                                    <i className='bx bx-log-out' /> Logout
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                <button
                    className={styles.navbar__button}
                    onClick={() => signIn()}
                >
                    <i className='bx bx-log-in' /> Login
                </button>
            )}
        </div>
    )
}

export default Navbar
