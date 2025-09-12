import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { db } from '@/lib/db'

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const user = await requireAuth(request)
        if (user instanceof NextResponse) {
            return user
        }

        const { id } = await params

        await db.phoneNumber.delete({
            where: {
                id,
                userId: user.id
            }
        })

        return NextResponse.json({ message: 'Telefon nömrəsi silindi' })
    } catch (error) {
        console.error('Error deleting phone number:', error)
        return NextResponse.json(
            { error: 'Telefon nömrəsi silinə bilmədi' },
            { status: 500 }
        )
    }
}