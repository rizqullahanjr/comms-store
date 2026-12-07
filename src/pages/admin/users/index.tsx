/* eslint-disable @typescript-eslint/no-explicit-any */
import UsersAdminView from '@/components/views/admin/Users'
import userServices from '@/services/user'
import { useEffect, useState } from 'react'

const AdminUsersPage = () => {
    const [users, setUsers] = useState([])

    useEffect(() => {
        const getAllUsers = async () => {
            try {
                const { data } = await userServices.getAllUsers()
                setUsers(data?.data ?? [])
            } catch (error) {
                console.error('Failed to load users:', error)
                setUsers([])
            }
        }
        getAllUsers()
    }, [])

    return <UsersAdminView users={users} />
}

export default AdminUsersPage
