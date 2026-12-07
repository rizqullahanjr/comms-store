import Head from 'next/head'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import localFont from 'next/font/local'
import styles from '@/styles/Home.module.css'
import productServices from '@/services/product'
import Card from '@/components/views/products/Card'
import { Product } from '@/types/product.type'

const geistSans = localFont({
    src: './fonts/GeistVF.woff',
    variable: '--font-geist-sans',
    weight: '100 900'
})
const geistMono = localFont({
    src: './fonts/GeistMonoVF.woff',
    variable: '--font-geist-mono',
    weight: '100 900'
})

const CATEGORIES = [
    {
        title: 'Keychain',
        description: 'Custom acrylic keychains & collectible charms.',
        href: '/products?category=Keychain',
        icon: 'bx-purchase-tag-alt'
    },
    {
        title: 'Artprint',
        description: 'High-quality illustrated prints for your space.',
        href: '/products?category=Artprint',
        icon: 'bx-image'
    },
    {
        title: 'Services',
        description: 'Digital art commissions tailored to your brief.',
        href: '/products?category=Services',
        icon: 'bx-palette'
    }
]

export default function Home() {
    const [products, setProducts] = useState<Product[]>([])
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        const loadProducts = async () => {
            try {
                const { data } = await productServices.getAllProducts()
                setProducts(Array.isArray(data?.data) ? data.data : [])
            } catch (error) {
                console.error('Failed to load featured products:', error)
                setProducts([])
            } finally {
                setIsLoading(false)
            }
        }
        loadProducts()
    }, [])

    const featuredProducts = products.slice(0, 4)

    return (
        <>
            <Head>
                <title>Welcome to Ness Store</title>
                <meta
                    name='description'
                    content='Ness Store — Art Merch, Keychains, Artprints, and Illustration Commissions'
                />
                <meta
                    name='viewport'
                    content='width=device-width, initial-scale=1'
                />
                <link rel='icon' href='/favicon.ico' />
            </Head>
            <div
                className={`${styles.storefront} ${geistSans.variable} ${geistMono.variable}`}
            >
                <section className={styles.hero}>
                    <span className={styles.badge}>
                        Merchandise &amp; Art Commissions
                    </span>
                    <h1 className={styles.heroTitle}>
                        Original Keychains, Artprints &amp; Custom Commissions
                    </h1>
                    <p className={styles.heroSubtitle}>
                        Explore ready-to-ship physical merch or book a digital
                        illustration commission crafted to your brief.
                    </p>
                    <div className={styles.ctas}>
                        <Link href='/products' className={styles.primary}>
                            Browse Products
                        </Link>
                        <a
                            href='https://yakultnes.carrd.co/'
                            target='_blank'
                            rel='noopener noreferrer'
                            className={styles.secondary}
                        >
                            Check Portfolio
                        </a>
                    </div>
                </section>

                <section className={styles.section}>
                    <div className={styles.sectionHeader}>
                        <h2>Shop by Category</h2>
                    </div>
                    <div className={styles.categoryGrid}>
                        {CATEGORIES.map(category => (
                            <Link
                                key={category.title}
                                href={category.href}
                                className={styles.categoryCard}
                            >
                                <i className={`bx ${category.icon}`} />
                                <h3>{category.title}</h3>
                                <p>{category.description}</p>
                            </Link>
                        ))}
                    </div>
                </section>

                <section className={styles.section}>
                    <div className={styles.sectionHeader}>
                        <h2>Featured Products</h2>
                        <Link href='/products' className={styles.viewAll}>
                            View All Products →
                        </Link>
                    </div>
                    {isLoading ? (
                        <p className={styles.emptyState}>
                            Loading products...
                        </p>
                    ) : featuredProducts.length === 0 ? (
                        <p className={styles.emptyState}>
                            No products available yet. Check back soon!
                        </p>
                    ) : (
                        <div className={styles.productGrid}>
                            {featuredProducts.map(product => (
                                <Link
                                    href={`/products/${product.id}`}
                                    key={product.id}
                                    className={styles.productLink}
                                >
                                    <Card product={product} />
                                </Link>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </>
    )
}
