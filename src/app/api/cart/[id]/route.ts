import { NextRequest, NextResponse } from 'next/server'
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
        const { quantity } = await request.json()
        if (!quantity || quantity < 1) {
            return NextResponse.json(
                { error: 'Miqdar 1-dən az ola bilməz' },
                { status: 400 }
            )
        }
        // Update cart item
        const cartItem = await db.cartItem.update({
            where: {
                id,
                userId: user.id
            },
            data: {
                quantity
            },
            include: {
                product: {
                    include: {
                        category: {
                            select: {
                                name: true,
                                slug: true
                            }
                        }
                    }
                }
            }
        })
        return NextResponse.json(cartItem)
    } catch (error) {
        console.error('Error updating cart item:', error)
        return NextResponse.json(
            { error: 'Səbət məhsulunu yeniləyərkən xəta baş verdi' },
            { status: 500 }
        )
    }
}

export async function DELETE(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const user = await requireAuth(request)
        if (user instanceof NextResponse) {
            return user
        }
        const { id } = await context.params
        // Delete cart item
        await db.cartItem.delete({
            where: {
                id,
                userId: user.id
            }
        })
        return NextResponse.json({ message: 'Məhsul səbətdən silindi' })
    } catch (error) {
        console.error('Error deleting cart item:', error)
        return NextResponse.json(
            { error: 'Məhsulu silərkən xəta baş verdi' },
            { status: 500 }
        )
    }
}

// Auth helper function
async function requireAuth(request: NextRequest) {
    try {
        const token = request.cookies.get('auth-token')?.value
        if (!token) {
            return NextResponse.json(
                { error: 'İcazə verilmədi' },
                { status: 401 }
            )
        }
        // Decode token to get user ID
        const decoded = Buffer.from(token, 'base64').toString('utf-8')
        const [userId, timestamp] = decoded.split(':')
        if (!userId || !timestamp) {
            return NextResponse.json(
                { error: 'İcazə verilmədi' },
                { status: 401 }
            )
        }
        // Check if token is expired (7 days)
        const tokenTime = parseInt(timestamp)
        const now = Date.now()
        const sevenDaysInMs = 7 * 24 * 60 * 60 * 1000
        if (now - tokenTime > sevenDaysInMs) {
            return NextResponse.json(
                { error: 'İcazə verilmədi' },
                { status: 401 }
            )
        }
        // Get user from database
        const user = await db.user.findUnique({
            where: { id: userId },
            include: {
                phoneNumbers: true,
            },
        })
        if (!user || !user.isActive) {
            return NextResponse.json(
                { error: 'İcazə verilmədi' },
                { status: 401 }
            )
        }
        return user
    } catch (error) {
        console.error('Auth error:', error)
        return NextResponse.json(
            { error: 'İcazə verilmədi' },
            { status: 401 }
        )
    }
}