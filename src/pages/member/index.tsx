/* eslint-disable @typescript-eslint/no-explicit-any */
import DashboardMemberView from '@/components/views/member/Dashboard'
import userServices from '@/services/user'
import { useEffect, useState } from 'react'

const MemberPage = () => {
    const [profile, setProfile] = useState<any>(null)
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        const loadProfile = async () => {
            try {
                const { data } = await userServices.getProfile()
                setProfile(data?.data ?? null)
            } catch (error) {
                console.error('Failed to load member dashboard:', error)
                setProfile(null)
            } finally {
                setIsLoading(false)
            }
        }
        loadProfile()
    }, [])

    return <DashboardMemberView profile={profile} isLoading={isLoading} />
}

export default MemberPage
