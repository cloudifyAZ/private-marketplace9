import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const admin = await requireAdmin(request)
    if (admin instanceof NextResponse) {
      return admin
    }

    const url = new URL(request.url)
    const status = url.searchParams.get('status')

    const where = status ? { status } : {}

    const orders = await db.order.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            name: true,
            phoneNumbers: true
          }
        },
        approvedBy: {  // ADD THIS
          select: {
            id: true,
            username: true,
            name: true
          }
        },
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
    console.error('Error fetching admin orders:', error)
    return NextResponse.json(
      { error: 'Sifarişləri gətirərkən xəta baş verdi' },
      { status: 500 }
    )
  }
}