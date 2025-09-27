import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { db } from '@/lib/db'

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin(request)
    if (admin instanceof NextResponse) {
      return admin
    }

    const { id } = await context.params
    const { status, cancellationReason } = await request.json()

    // Validate status
    const allowedStatuses = ['ACCEPTED', 'CANCELLED']
    if (!allowedStatuses.includes(status)) {
      return NextResponse.json(
        { error: 'Yalnız QƏBUL EDİLDİ və ya LƏĞV EDİLDİ statusları mümkündür' },
        { status: 400 }
      )
    }

    // Check if order exists and is in PENDING status
    const existingOrder = await db.order.findUnique({
      where: { id },
      select: { status: true }
    })

    if (!existingOrder || existingOrder.status !== 'PENDING') {
      return NextResponse.json(
        { error: 'Yalnız GÖZLƏYƏN statuslu sifarişlər yenilənə bilər' },
        { status: 400 }
      )
    }

    // Prepare update data
    const updateData: any = { status }

    // If status is being changed to ACCEPTED, record admin info
    if (status === 'ACCEPTED') {
      updateData.approvedById = admin.id
      updateData.approvedAt = new Date()
    }

    // If status is being changed to CANCELLED, record cancellation info
    if (status === 'CANCELLED') {
      updateData.cancelledById = admin.id
      updateData.cancelledAt = new Date()
      if (cancellationReason) {
        updateData.cancellationReason = cancellationReason
      }
    }

    const order = await db.order.update({
      where: { id },
      data: updateData,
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
            product: true
          }
        }
      }
    })

    // If order is accepted, clear the user's cart
    if (status === 'ACCEPTED') {
      await db.cartItem.deleteMany({
        where: { userId: order.userId }
      })
    }

    return NextResponse.json(order)
  } catch (error) {
    console.error('Error updating order status:', error)
    return NextResponse.json(
      { error: 'Sifariş statusunu yeniləyərkən xəta baş verdi' },
      { status: 500 }
    )
  }
}