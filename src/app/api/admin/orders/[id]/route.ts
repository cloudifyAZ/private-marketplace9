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
    const { status } = await request.json()

    // Prepare update data
    const updateData: any = { status }

    // If status is being changed to ACCEPTED, record admin info
    if (status === 'ACCEPTED') {
      updateData.approvedById = admin.id
      updateData.approvedAt = new Date()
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
        approvedBy: {  // ADD THIS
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