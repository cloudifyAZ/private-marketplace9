import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { db } from '@/lib/db'

// Update quantities in pending order
export async function PUT(request: NextRequest) {
    try {
        const user = await requireAuth(request)
        if (user instanceof NextResponse) {
            return user
        }

        const { itemId, quantity } = await request.json()

        if (!itemId || !quantity || quantity < 1) {
            return NextResponse.json(
                { error: 'Keçərli məhsul ID və miqdar tələb olunur' },
                { status: 400 }
            )
        }

        // Get the order item and verify it belongs to user's pending order
        const orderItem = await db.orderItem.findFirst({
            where: {
                id: itemId,
                order: {
                    userId: user.id,
                    status: 'PENDING',
                    orderType: 'INTERNAL'
                }
            },
            include: {
                order: true,
                product: {
                    select: {
                        price: true,
                        hasDiscount: true,
                        discountedPrice: true
                    }
                }
            }
        })

        if (!orderItem) {
            return NextResponse.json(
                { error: 'Məhsul tapılmadı və ya gözləyən sifarişdə deyil' },
                { status: 404 }
            )
        }

        // Update the item quantity and price (in case price changed)
        const currentPrice = orderItem.product.hasDiscount && orderItem.product.discountedPrice
            ? orderItem.product.discountedPrice
            : orderItem.product.price

        await db.orderItem.update({
            where: { id: itemId },
            data: {
                quantity,
                price: currentPrice
            }
        })

        // Recalculate order total
        const allOrderItems = await db.orderItem.findMany({
            where: { orderId: orderItem.order.id }
        })

        const newTotal = allOrderItems.reduce((sum, item) => {
            return sum + (item.price * (item.id === itemId ? quantity : item.quantity))
        }, 0)

        await db.order.update({
            where: { id: orderItem.order.id },
            data: { total: newTotal }
        })

        return NextResponse.json({
            message: 'Gözləyən sifariş yeniləndi',
            newTotal
        })
    } catch (error) {
        console.error('Error updating pending order item:', error)
        return NextResponse.json(
            { error: 'Gözləyən sifarişi yeniləyərkən xəta baş verdi' },
            { status: 500 }
        )
    }
}

// Remove item from pending order
export async function DELETE(request: NextRequest) {
    try {
        const user = await requireAuth(request)
        if (user instanceof NextResponse) {
            return user
        }

        const { itemId } = await request.json()

        // Get the order item and verify it belongs to user's pending order
        const orderItem = await db.orderItem.findFirst({
            where: {
                id: itemId,
                order: {
                    userId: user.id,
                    status: 'PENDING',
                    orderType: 'INTERNAL'
                }
            },
            include: {
                order: true
            }
        })

        if (!orderItem) {
            return NextResponse.json(
                { error: 'Məhsul tapılmadı və ya gözləyən sifarişdə deyil' },
                { status: 404 }
            )
        }

        // Delete the item
        await db.orderItem.delete({
            where: { id: itemId }
        })

        // Check if order has any items left
        const remainingItems = await db.orderItem.findMany({
            where: { orderId: orderItem.order.id }
        })

        if (remainingItems.length === 0) {
            // Delete the empty order
            await db.order.delete({
                where: { id: orderItem.order.id }
            })

            return NextResponse.json({
                message: 'Gözləyən sifariş silindi (boş idi)',
                orderDeleted: true
            })
        } else {
            // Recalculate order total
            const newTotal = remainingItems.reduce((sum, item) => {
                return sum + (item.price * item.quantity)
            }, 0)

            await db.order.update({
                where: { id: orderItem.order.id },
                data: { total: newTotal }
            })

            return NextResponse.json({
                message: 'Məhsul gözləyən sifarişdən silindi',
                newTotal
            })
        }
    } catch (error) {
        console.error('Error removing item from pending order:', error)
        return NextResponse.json(
            { error: 'Məhsulu gözləyən sifarişdən silərkən xəta baş verdi' },
            { status: 500 }
        )
    }
}