import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { db } from '@/lib/db'

// GET user orders
export async function GET(request: NextRequest) {
    try {
        const user = await requireAuth(request)
        if (user instanceof NextResponse) {
            return user
        }

        const orders = await db.order.findMany({
            where: { userId: user.id },
            include: {
                items: {
                    include: {
                        product: {
                            select: {
                                id: true,
                                name: true,
                                price: true,
                                imageUrl: true,
                                hasDiscount: true,
                                discountedPrice: true
                            }
                        }
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        })

        return NextResponse.json(orders)
    } catch (error) {
        console.error('Error fetching orders:', error)
        return NextResponse.json(
            { error: 'Sifarişləri gətirərkən xəta baş verdi' },
            { status: 500 }
        )
    }
}

// POST create new order
export async function POST(request: NextRequest) {
    try {
        const user = await requireAuth(request)
        if (user instanceof NextResponse) {
            return user
        }

        const { orderType = 'INTERNAL' } = await request.json()

        // Get user's cart items
        const cartItems = await db.cartItem.findMany({
            where: { userId: user.id },
            include: {
                product: {
                    select: {
                        id: true,
                        name: true,
                        price: true,
                        hasDiscount: true,
                        discountedPrice: true,
                        inStock: true
                    }
                }
            }
        })

        if (cartItems.length === 0) {
            return NextResponse.json(
                { error: 'Səbətdə məhsul yoxdur' },
                { status: 400 }
            )
        }

        // Calculate total
        const total = cartItems.reduce((sum, item) => {
            const price = item.product.hasDiscount && item.product.discountedPrice
                ? item.product.discountedPrice
                : item.product.price
            return sum + (price * item.quantity)
        }, 0)

        // Create order with items
        const order = await db.order.create({
            data: {
                userId: user.id,
                total,
                orderType,
                status: orderType === 'WHATSAPP' ? 'ACCEPTED' : 'PENDING',
                items: {
                    create: cartItems.map(item => ({
                        productId: item.productId,
                        quantity: item.quantity,
                        price: item.product.hasDiscount && item.product.discountedPrice
                            ? item.product.discountedPrice
                            : item.product.price
                    }))
                }
            },
            include: {
                items: {
                    include: {
                        product: true
                    }
                }
            }
        })

        // Clear cart only if WHATSAPP order or order is ACCEPTED
        if (orderType === 'WHATSAPP') {
            await db.cartItem.deleteMany({
                where: { userId: user.id }
            })
        }

        return NextResponse.json(order)
    } catch (error) {
        console.error('Error creating order:', error)
        return NextResponse.json(
            { error: 'Sifariş yaradarkən xəta baş verdi' },
            { status: 500 }
        )
    }
}