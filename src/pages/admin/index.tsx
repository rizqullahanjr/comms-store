/* eslint-disable @typescript-eslint/no-explicit-any */
import DashboardAdminView from '@/components/views/admin/Dashboard'
import productServices from '@/services/product'
import userServices from '@/services/user'
import { useEffect, useState } from 'react'

const AdminPage = () => {
    const [transactions, setTransactions] = useState<any[]>([])
    const [products, setProducts] = useState<any[]>([])
    const [users, setUsers] = useState<any[]>([])
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        const loadDashboard = async () => {
            try {
                const [txRes, prodRes, userRes] = await Promise.all([
                    userServices.getAllTransactions(),
                    productServices.getAllProducts(),
                    userServices.getAllUsers()
                ])
                setTransactions(txRes?.data?.data ?? [])
                setProducts(prodRes?.data?.data ?? [])
                setUsers(userRes?.data?.data ?? [])
            } catch (error) {
                console.error('Failed to load admin dashboard:', error)
            } finally {
                setIsLoading(false)
            }
        }
        loadDashboard()
    }, [])

    return (
        <DashboardAdminView
            transactions={transactions}
            products={products}
            users={users}
            isLoading={isLoading}
        />
    )
}

export default AdminPage
