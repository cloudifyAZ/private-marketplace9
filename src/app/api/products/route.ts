import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
    try {
        console.log("Fetching products...")

        const products = await db.product.findMany({
            include: {
                category: {
                    include: {
                        parent: true
                    }
                },
                images: true,
                _count: {
                    select: {
                        cart: true,
                        wishlist: true
                    }
                }
            },
            where: {
                isActive: true,
                category: {
                    isActive: true // Only products from active categories
                }
            },
            orderBy: {
                createdAt: 'desc'
            }
        })

        console.log("Fetched products:", products.length)
        return NextResponse.json(products)
    } catch (error) {
        console.error('Error fetching products:', error)
        return NextResponse.json(
            { error: 'Məhsulları gətirərkən xəta baş verdi' },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
  try {
    // Check if user is admin
    const user = await requireAuth(request)
    if (user instanceof NextResponse) {
      return user
    }

    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Yalnız adminlər məhsul əlavə edə bilər' },
        { status: 403 }
      )
    }

    const { name, description, price, inStock, categoryId, imageUrl, sku } = await request.json()

    // Validate input
    if (!name || !price || !categoryId) {
      return NextResponse.json(
        { error: 'Ad, qiymət və kateqoriya tələb olunur' },
        { status: 400 }
      )
    }

    // Check if category exists
    const category = await db.category.findUnique({
      where: { id: categoryId }
    })

    if (!category) {
      return NextResponse.json(
        { error: 'Kateqoriya tapılmadı' },
        { status: 404 }
      )
    }

    // Create product
    const product = await db.product.create({
      data: {
        name,
        description,
        price: parseFloat(price),
        inStock: inStock === 'true' || inStock === true,
        categoryId,
        imageUrl,
        sku
      },
      include: {
        category: {
          select: {
            name: true,
            slug: true
          }
        }
      }
    })

    return NextResponse.json(product)
  } catch (error) {
    console.error('Error creating product:', error)
    return NextResponse.json(
      { error: 'Məhsul yaradarkən xəta baş verdi' },
      { status: 500 }
    )
  }
}

// Import auth function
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