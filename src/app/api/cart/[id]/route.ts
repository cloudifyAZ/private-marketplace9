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

        // Check if user has a pending order
        const pendingOrder = await db.order.findFirst({
            where: {
                userId: user.id,
                status: 'PENDING',
                orderType: 'INTERNAL'
            },
            include: {
                items: {
                    include: {
                        product: true
                    }
                }
            }
        })

        if (pendingOrder) {
            // If user has pending order, find the cart item's corresponding order item
            const cartItem = await db.cartItem.findUnique({
                where: { id, userId: user.id },
                include: { product: true }
            })

            if (!cartItem) {
                return NextResponse.json(
                    { error: 'Səbət məhsulu tapılmadı' },
                    { status: 404 }
                )
            }

            // Find corresponding order item
            const orderItem = pendingOrder.items.find(item => item.productId === cartItem.productId)

            if (orderItem) {
                // Update the order item quantity
                const currentPrice = cartItem.product.hasDiscount && cartItem.product.discountedPrice
                    ? cartItem.product.discountedPrice
                    : cartItem.product.price

                await db.orderItem.update({
                    where: { id: orderItem.id },
                    data: {
                        quantity,
                        price: currentPrice
                    }
                })

                // Also update cart item to keep UI in sync
                await db.cartItem.update({
                    where: { id },
                    data: { quantity }
                })

                // Recalculate order total
                const allOrderItems = await db.orderItem.findMany({
                    where: { orderId: pendingOrder.id }
                })

                const newTotal = allOrderItems.reduce((sum, item) => {
                    return sum + (item.price * (item.id === orderItem.id ? quantity : item.quantity))
                }, 0)

                await db.order.update({
                    where: { id: pendingOrder.id },
                    data: { total: newTotal }
                })

                return NextResponse.json({
                    message: 'Gözləyən sifariş yeniləndi',
                    pendingOrderUpdated: true
                })
            }
        }

        // Normal cart update if no pending order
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

        // Check if user has a pending order
        const pendingOrder = await db.order.findFirst({
            where: {
                userId: user.id,
                status: 'PENDING',
                orderType: 'INTERNAL'
            },
            include: {
                items: true
            }
        })

        if (pendingOrder) {
            // Find the cart item to get product ID
            const cartItem = await db.cartItem.findUnique({
                where: { id, userId: user.id }
            })

            if (cartItem) {
                // Find corresponding order item and delete it
                const orderItem = pendingOrder.items.find(item => item.productId === cartItem.productId)

                if (orderItem) {
                    await db.orderItem.delete({
                        where: { id: orderItem.id }
                    })

                    // Check if order has any items left
                    const remainingItems = await db.orderItem.findMany({
                        where: { orderId: pendingOrder.id }
                    })

                    if (remainingItems.length === 0) {
                        // Delete the empty order
                        await db.order.delete({
                            where: { id: pendingOrder.id }
                        })
                    } else {
                        // Recalculate order total
                        const newTotal = remainingItems.reduce((sum, item) => {
                            return sum + (item.price * item.quantity)
                        }, 0)

                        await db.order.update({
                            where: { id: pendingOrder.id },
                            data: { total: newTotal }
                        })
                    }
                }
            }
        }

        // Delete from cart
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