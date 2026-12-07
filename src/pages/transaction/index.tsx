/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-explicit-any */
import TransactionView from '@/components/views/transaction'
import transactionService from '@/services/transaction'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { useCallback, useEffect, useState } from 'react'

const TransactionsPage = () => {
    const { query, isReady } = useRouter()
    const [transactionData, setTransactionData] = useState<any>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState('')

    const getTransaction = useCallback(async () => {
        const orderId = query.order_id?.toString()
        if (!orderId) {
            setIsLoading(false)
            setError('Order ID not found')
            return
        }

        setIsLoading(true)
        setError('')
        try {
            const { data } = await transactionService.getTransaction(orderId)
            setTransactionData(data?.data ?? null)
        } catch (err) {
            console.error('Failed to load transaction:', err)
            setError('Failed to check transaction status')
        } finally {
            setIsLoading(false)
        }
    }, [query.order_id])

    useEffect(() => {
        if (isReady) {
            getTransaction()
        }
    }, [isReady, getTransaction])

    return (
        <>
            <Head>
                <title>Transaction | Comms Store</title>
            </Head>

            <TransactionView
                transaction={transactionData}
                isLoading={isLoading}
                error={error}
                onRefresh={getTransaction}
            />
        </>
    )
}

export default TransactionsPage
