import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// Get user from token
export async function getUserFromToken(request: NextRequest) {
  try {
    const token = request.cookies.get('auth-token')?.value

    if (!token) {
      return null
    }

    // Decode token to get user ID
    const decoded = Buffer.from(token, 'base64').toString('utf-8')
    const [userId, timestamp] = decoded.split(':')

    if (!userId || !timestamp) {
      return null
    }

    // Check if token is expired (7 days)
    const tokenTime = parseInt(timestamp)
    const now = Date.now()
    const sevenDaysInMs = 7 * 24 * 60 * 60 * 1000

    if (now - tokenTime > sevenDaysInMs) {
      return null
    }

    // Get user from database
    const user = await db.user.findUnique({
      where: { id: userId },
      include: {
        phoneNumbers: true,
      },
    })

    if (!user || !user.isActive) {
      return null
    }

    return user
  } catch (error) {
    console.error('Auth error:', error)
    return null
  }
}

// Middleware to check if user is authenticated
export async function requireAuth(request: NextRequest) {
  const user = await getUserFromToken(request)

  if (!user) {
    return NextResponse.json(
      { error: 'İcazə verilmədi' },
      { status: 401 }
    )
  }

  return user
}

// Middleware to check if user is admin
export async function requireAdmin(request: NextRequest) {
  const user = await requireAuth(request)

  if (user instanceof NextResponse) {
    return user // Error response
  }

  if (user.role !== 'ADMIN') {
    return NextResponse.json(
      { error: 'Yalnız adminlər üçün icazə verilir' },
      { status: 403 }
    )
  }

  return user
}