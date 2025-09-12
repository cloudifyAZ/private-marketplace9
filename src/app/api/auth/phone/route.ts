import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
    try {
        const user = await requireAuth(request)
        if (user instanceof NextResponse) {
            return user
        }

        const { number } = await request.json()

        if (!number) {
            return NextResponse.json(
                { error: 'Telefon nömrəsi tələb olunur' },
                { status: 400 }
            )
        }

        const phoneNumber = await db.phoneNumber.create({
            data: {
                number,
                userId: user.id
            }
        })

        return NextResponse.json(phoneNumber)
    } catch (error) {
        console.error('Error adding phone number:', error)
        return NextResponse.json(
            { error: 'Telefon nömrəsi əlavə edilə bilmədi' },
            { status: 500 }
        )
    }
}