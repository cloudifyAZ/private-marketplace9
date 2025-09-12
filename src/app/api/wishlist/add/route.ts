import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request)
    if (user instanceof NextResponse) {
      return user
    }

    const { productId } = await request.json()

    if (!productId) {
      return NextResponse.json(
        { error: 'Məhsul ID tələb olunur' },
        { status: 400 }
      )
    }

    // Check if product exists
    const product = await db.product.findUnique({
      where: { id: productId }
    })

    if (!product) {
      return NextResponse.json(
        { error: 'Məhsul tapılmadı' },
        { status: 404 }
      )
    }

    // Check if item already in wishlist
    const existingWishlistItem = await db.wishlistItem.findUnique({
      where: {
        userId_productId: {
          userId: user.id,
          productId
        }
      }
    })

    if (existingWishlistItem) {
      return NextResponse.json(
        { error: 'Məhsul artıq istək siyahısındadır' },
        { status: 400 }
      )
    }

    // Create new wishlist item
    const wishlistItem = await db.wishlistItem.create({
      data: {
        userId: user.id,
        productId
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

    return NextResponse.json(wishlistItem)
  } catch (error) {
    console.error('Error adding to wishlist:', error)
    return NextResponse.json(
      { error: 'İstək siyahısına əlavə edərkən xəta baş verdi' },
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