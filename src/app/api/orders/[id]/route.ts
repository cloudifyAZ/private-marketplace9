import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { db } from '@/lib/db'

export async function PUT(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const user = await requireAuth(request)
        if (user instanceof NextResponse) {
            return user
        }

        const { id } = await context.params
        const { status } = await request.json()

        // Update order status
        const order = await db.order.update({
            where: {
                id,
                userId: user.id
            },
            data: { status },
            include: {
                items: {
                    include: {
                        product: true
                    }
                }
            }
        })

        // If order is accepted, clear user's cart
        if (status === 'ACCEPTED') {
            await db.cartItem.deleteMany({
                where: { userId: user.id }
            })
        }

        return NextResponse.json(order)
    } catch (error) {
        console.error('Error updating order:', error)
        return NextResponse.json(
            { error: 'Sifarişi yeniləyərkən xəta baş verdi' },
            { status: 500 }
        )
    }
}