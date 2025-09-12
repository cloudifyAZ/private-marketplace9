import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// Get cart items for current user
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request)
    if (user instanceof NextResponse) {
      return user
    }

    const cartItems = await db.cartItem.findMany({
      where: { userId: user.id },
        include: {
            product: {
                select: {
                    id: true,
                    name: true,
                    price: true,
                    sku: true,
                    hasDiscount: true,        // add
                    discountedPrice: true,    // add
                    imageUrl: true,
                    category: {
                        select: {
                            name: true
                        }
                    }
                }
            }
        }
    })

    return NextResponse.json(cartItems)
  } catch (error) {
    console.error('Error fetching cart:', error)
    return NextResponse.json(
      { error: 'Səbəti gətirərkən xəta baş verdi' },
      { status: 500 }
    )
  }
}

// Add item to cart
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
          where: { id: productId }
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

    // Check if item already in cart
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
      // Update quantity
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
      // Create new cart item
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