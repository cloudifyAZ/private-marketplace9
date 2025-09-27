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

    // Validate status parameter
    const allowedStatuses = ['PENDING', 'ACCEPTED', 'CANCELLED', 'DELIVERED', 'SHIPPED']
    if (status && !allowedStatuses.includes(status)) {
      return NextResponse.json(
        { error: 'Yanlış status parametri' },
        { status: 400 }
      )
    }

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
        approvedBy: {
          select: {
            id: true,
            username: true,
            name: true
          }
        },
        cancelledBy: {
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