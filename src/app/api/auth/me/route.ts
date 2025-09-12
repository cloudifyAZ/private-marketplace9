import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { db } from '@/lib/db'
import bcrypt from 'bcryptjs'

export async function GET(request: NextRequest) {
    try {
        const user = await requireAuth(request)
        if (user instanceof NextResponse) {
            return user
        }

        const userData = await db.user.findUnique({
            where: { id: user.id },
            include: {
                phoneNumbers: true
            }
        })

        if (!userData) {
            return NextResponse.json(
                { error: 'İstifadəçi tapılmadı' },
                { status: 404 }
            )
        }

        return NextResponse.json(userData)
    } catch (error) {
        console.error('Error fetching user:', error)
        return NextResponse.json(
            { error: 'İstifadəçi məlumatları gətirilə bilmədi' },
            { status: 500 }
        )
    }
}

export async function PUT(request: NextRequest) {
    try {
        const user = await requireAuth(request)
        if (user instanceof NextResponse) {
            return user
        }

        const { name, email, currentPassword, newPassword } = await request.json()

        let updateData: any = {
            name: name || null,
            email: email || null
        }

        // If password change is requested
        if (currentPassword && newPassword) {
            const isValid = await bcrypt.compare(currentPassword, user.password)
            if (!isValid) {
                return NextResponse.json(
                    { error: 'Mevcut şifre yanlış' },
                    { status: 400 }
                )
            }
            const hashedPassword = await bcrypt.hash(newPassword, 12)
            updateData.password = hashedPassword
        }

        const updatedUser = await db.user.update({
            where: { id: user.id },
            data: updateData,
            include: {
                phoneNumbers: true
            }
        })

        return NextResponse.json(updatedUser)
    } catch (error) {
        console.error('Error updating user:', error)
        return NextResponse.json(
            { error: 'İstifadəçi məlumatları yenilənə bilmədi' },
            { status: 500 }
        )
    }
}