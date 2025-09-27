'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

interface AdminProtectionProps {
    children: React.ReactNode
}

export function AdminProtection({ children }: AdminProtectionProps) {
    const [loading, setLoading] = useState(true)
    const [isAuthorized, setIsAuthorized] = useState(false)
    const router = useRouter()

    useEffect(() => {
        const checkAuth = async () => {
            try {
                const response = await fetch('/api/auth/me')
                if (!response.ok) {
                    // Not logged in
                    router.push('/')
                    return
                }

                const user = await response.json()
                if (user.role !== 'ADMIN') {
                    // Not admin
                    router.push('/')
                    return
                }

                // Is admin
                setIsAuthorized(true)
            } catch (error) {
                // Error - redirect
                router.push('/')
            } finally {
                setLoading(false)
            }
        }

        checkAuth()
    }, [router])

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
        )
    }

    if (!isAuthorized) {
        return null // Will redirect
    }

    return <>{children}</>
}