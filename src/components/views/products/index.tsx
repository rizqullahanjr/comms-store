import { Product } from '@/types/product.type'
import styles from './products.module.scss'
import Card from './Card'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/router'
import Button from '@/components/ui/Button'

type PropTypes = {
    products: Product[]
}

const CATEGORY_OPTIONS = ['Keychain', 'Artprint', 'Services']

function normalizeCategory(category?: string): string {
    const lower = (category || '').trim().toLowerCase()
    if (lower === 'service') return 'services'
    return lower
}

const ProductsView = (props: PropTypes) => {
    const { products } = props
    const { query, isReady } = useRouter()

    const [selectedCategories, setSelectedCategories] = useState<string[]>([])
    const [searchQuery, setSearchQuery] = useState('')
    const [onlyInStock, setOnlyInStock] = useState(false)
    const [sortBy, setSortBy] = useState('default')

    useEffect(() => {
        if (!isReady) return
        const queryCategory = query.category?.toString()
        if (queryCategory) {
            const matched = CATEGORY_OPTIONS.find(
                c => normalizeCategory(c) === normalizeCategory(queryCategory)
            )
            if (matched) {
                setSelectedCategories([matched])
            }
        }
    }, [isReady, query.category])

    const toggleCategory = (category: string) => {
        setSelectedCategories(prev =>
            prev.includes(category)
                ? prev.filter(item => item !== category)
                : [...prev, category]
        )
    }

    const resetFilters = () => {
        setSelectedCategories([])
        setSearchQuery('')
        setOnlyInStock(false)
        setSortBy('default')
    }

    const filteredProducts = useMemo(() => {
        const normalizedSearch = searchQuery.trim().toLowerCase()

        const list = (products || []).filter(product => {
            if (selectedCategories.length > 0) {
                const productCat = normalizeCategory(product.category)
                const matchesCat = selectedCategories.some(
                    cat => normalizeCategory(cat) === productCat
                )
                if (!matchesCat) return false
            }

            if (normalizedSearch) {
                const haystack = `${product.name || ''} ${product.description || ''}`.toLowerCase()
                if (!haystack.includes(normalizedSearch)) return false
            }

            if (onlyInStock) {
                const totalStock = (product.stock || []).reduce(
                    (sum, s) => sum + Number(s.qty || 0),
                    0
                )
                if (
                    product.availability === 'Sold' ||
                    product.availability === 'Unavailable' ||
                    totalStock <= 0
                ) {
                    return false
                }
            }

            return true
        })

        if (sortBy === 'price-asc') {
            return [...list].sort((a, b) => Number(a.price) - Number(b.price))
        }
        if (sortBy === 'price-desc') {
            return [...list].sort((a, b) => Number(b.price) - Number(a.price))
        }
        if (sortBy === 'name-asc') {
            return [...list].sort((a, b) =>
                (a.name || '').localeCompare(b.name || '')
            )
        }
        return list
    }, [products, selectedCategories, searchQuery, onlyInStock, sortBy])

    return (
        <div className={styles.product}>
            <div className={styles.product__header}>
                <h1 className={styles.product__title}>
                    All Products ({filteredProducts.length})
                </h1>
                <div className={styles.product__controls}>
                    <input
                        type='search'
                        placeholder='Search products...'
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className={styles.product__controls__search}
                    />
                    <select
                        value={sortBy}
                        onChange={e => setSortBy(e.target.value)}
                        className={styles.product__controls__sort}
                        aria-label='Sort products'
                    >
                        <option value='default'>Sort: Default</option>
                        <option value='price-asc'>Price: Low to High</option>
                        <option value='price-desc'>Price: High to Low</option>
                        <option value='name-asc'>Name: A to Z</option>
                    </select>
                </div>
            </div>
            <div className={styles.product__main}>
                <div className={styles.product__main__filter}>
                    <div className={styles.product__main__filter__data}>
                        <h4
                            className={
                                styles.product__main__filter__data__title
                            }
                        >
                            Filter by Category
                        </h4>
                        <div
                            className={styles.product__main__filter__data__list}
                        >
                            {CATEGORY_OPTIONS.map(category => (
                                <div
                                    key={category}
                                    className={
                                        styles.product__main__filter__data__list__item
                                    }
                                >
                                    <input
                                        type='checkbox'
                                        id={category.toLowerCase()}
                                        checked={selectedCategories.includes(
                                            category
                                        )}
                                        onChange={() =>
                                            toggleCategory(category)
                                        }
                                    />
                                    <label
                                        className={
                                            styles.product__main__filter__data__list__item__label
                                        }
                                        htmlFor={category.toLowerCase()}
                                    >
                                        {category}
                                    </label>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className={styles.product__main__filter__data}>
                        <h4
                            className={
                                styles.product__main__filter__data__title
                            }
                        >
                            Availability
                        </h4>
                        <div
                            className={styles.product__main__filter__data__list}
                        >
                            <div
                                className={
                                    styles.product__main__filter__data__list__item
                                }
                            >
                                <input
                                    type='checkbox'
                                    id='in-stock-only'
                                    checked={onlyInStock}
                                    onChange={e =>
                                        setOnlyInStock(e.target.checked)
                                    }
                                />
                                <label
                                    className={
                                        styles.product__main__filter__data__list__item__label
                                    }
                                    htmlFor='in-stock-only'
                                >
                                    In Stock Only
                                </label>
                            </div>
                        </div>
                    </div>

                    {(selectedCategories.length > 0 ||
                        searchQuery ||
                        onlyInStock ||
                        sortBy !== 'default') && (
                        <Button
                            type='button'
                            variant='secondary'
                            onClick={resetFilters}
                            className={styles.product__main__filter__reset}
                        >
                            Reset Filters
                        </Button>
                    )}
                </div>

                <div className={styles.product__main__content}>
                    {filteredProducts.length === 0 ? (
                        <div className={styles.product__empty}>
                            <p>No products match your filter criteria.</p>
                            <Button type='button' onClick={resetFilters}>
                                Reset Filters
                            </Button>
                        </div>
                    ) : (
                        filteredProducts.map(product => (
                            <Link
                                href={`/products/${product.id}`}
                                key={product.id}
                            >
                                <Card product={product} />
                            </Link>
                        ))
                    )}
                </div>
            </div>
        </div>
    )
}

export default ProductsView
