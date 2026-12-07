/* eslint-disable @typescript-eslint/no-explicit-any */
import TransactionsAdminView from '@/components/views/admin/Transactions'
import userServices from '@/services/user'
import { useCallback, useEffect, useState } from 'react'

const AdminTransactionsPage = () => {
    const [transactions, setTransactions] = useState<any[]>([])

    const getAllTransactions = useCallback(async () => {
        try {
            const { data } = await userServices.getAllTransactions()
            setTransactions(data?.data ?? [])
        } catch (error) {
            console.error('Failed to load transactions:', error)
            setTransactions([])
        }
    }, [])

    useEffect(() => {
        getAllTransactions()
    }, [getAllTransactions])

    return (
        <TransactionsAdminView
            transactions={transactions}
            setTransactions={setTransactions}
            refetchTransactions={getAllTransactions}
        />
    )
}

export default AdminTransactionsPage
