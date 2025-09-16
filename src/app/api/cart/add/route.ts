import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
    try {
        const user = await requireAuth(request)
        if (user instanceof NextResponse) {
            return user
        }

        const { productId, quantity = 1 } = await request.json()

        if (!productId) {
            return NextResponse.json(
                { error: 'Məhsul ID tələb olunur' },
                { status: 400 }
            )
        }

        // Check if product exists and is available
        const product = await db.product.findUnique({
            where: { id: productId },
            select: {
                id: true,
                inStock: true,
                price: true,
                hasDiscount: true,
                discountedPrice: true
            }
        })

        if (!product) {
            return NextResponse.json(
                { error: 'Məhsul tapılmadı' },
                { status: 404 }
            )
        }

        if (!product.inStock) {
            return NextResponse.json(
                { error: 'Məhsul stokda yoxdur' },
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

        const currentPrice = product.hasDiscount && product.discountedPrice
            ? product.discountedPrice
            : product.price

        if (pendingOrder) {
            // Add to pending order
            const existingOrderItem = pendingOrder.items.find(item => item.productId === productId)

            if (existingOrderItem) {
                // Update existing item in the order
                await db.orderItem.update({
                    where: { id: existingOrderItem.id },
                    data: {
                        quantity: existingOrderItem.quantity + quantity,
                        price: currentPrice
                    }
                })
            } else {
                // Add new item to the order
                await db.orderItem.create({
                    data: {
                        orderId: pendingOrder.id,
                        productId,
                        quantity,
                        price: currentPrice
                    }
                })
            }

            // Also add to cart for UI consistency
            const existingCartItem = await db.cartItem.findUnique({
                where: {
                    userId_productId: {
                        userId: user.id,
                        productId
                    }
                }
            })

            if (existingCartItem) {
                await db.cartItem.update({
                    where: { id: existingCartItem.id },
                    data: { quantity: existingCartItem.quantity + quantity }
                })
            } else {
                await db.cartItem.create({
                    data: {
                        userId: user.id,
                        productId,
                        quantity
                    }
                })
            }

            // Recalculate and update order total
            const updatedOrderItems = await db.orderItem.findMany({
                where: { orderId: pendingOrder.id }
            })

            const newTotal = updatedOrderItems.reduce((sum, item) => {
                return sum + (item.price * item.quantity)
            }, 0)

            await db.order.update({
                where: { id: pendingOrder.id },
                data: { total: newTotal }
            })

            return NextResponse.json({
                message: 'Məhsul gözləyən sifarişə əlavə edildi',
                addedToPendingOrder: true
            })
        }

        // No pending order - normal cart operation
        const existingCartItem = await db.cartItem.findUnique({
            where: {
                userId_productId: {
                    userId: user.id,
                    productId
                }
            }
        })

        let cartItem

        if (existingCartItem) {
            cartItem = await db.cartItem.update({
                where: { id: existingCartItem.id },
                data: {
                    quantity: existingCartItem.quantity + quantity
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
        } else {
            cartItem = await db.cartItem.create({
                data: {
                    userId: user.id,
                    productId,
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
        }

        return NextResponse.json(cartItem)
    } catch (error) {
        console.error('Error adding to cart:', error)
        return NextResponse.json(
            { error: 'Səbətə əlavə edərkən xəta baş verdi' },
            { status: 500 }
        )
    }
}