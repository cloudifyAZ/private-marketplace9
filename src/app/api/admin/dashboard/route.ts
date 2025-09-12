import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    // Check if user is admin
    const user = await requireAdmin(request)
    if (user instanceof NextResponse) {
      return user
    }

    // Get dashboard statistics
    const [
      totalProducts,
      totalUsers,
      totalPendingUsers
    ] = await Promise.all([
      // Total active products
      db.product.count({
        where: {
          isActive: true
        }
      }),
      
      // Total active users
      db.user.count({
        where: {
          isActive: true
        }
      }),

      db.pendingUser.count({
          where: {
              status: {
                  notIn: ['APPROVED', 'REJECTED'],
              },
          },
      })
    ])

    const dashboardStats = {
      totalProducts,
      totalUsers,
      totalPendingUsers
    }

    return NextResponse.json(dashboardStats)
  } catch (error) {
    console.error('Error fetching dashboard stats:', error)
    return NextResponse.json(
      { error: 'Dashboard statistikalarını gətirərkən xəta baş verdi' },
      { status: 500 }
    )
  }
}

// Admin auth check
async function requireAdmin(request: NextRequest) {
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

    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Yalnız adminlər üçün icazə verilir' },
        { status: 403 }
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