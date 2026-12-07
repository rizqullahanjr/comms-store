import OrdersMemberView from '@/components/views/member/Orders'
import userServices from '@/services/user'
import { useCallback, useEffect, useState } from 'react'

const OrdersMemberPage = () => {
    const [users, setUsers] = useState<Record<string, unknown>>({})

    const getUsers = useCallback(async () => {
        try {
            const { data } = await userServices.getProfile()
            setUsers(data?.data ?? {})
        } catch (error) {
            console.error('Failed to load orders:', error)
            setUsers({})
        }
    }, [])

    useEffect(() => {
        getUsers()
    }, [getUsers])

    return <OrdersMemberView users={users} refetchOrders={getUsers} />
}

export default OrdersMemberPage
