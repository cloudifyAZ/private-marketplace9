import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import bcrypt from 'bcryptjs'

export async function GET(request: NextRequest) {
  try {
    // Check if user is admin
    const user = await requireAdmin(request)
    if (user instanceof NextResponse) {
      return user
    }

    // Get all users with their phone numbers
    const users = await db.user.findMany({
      include: {
        phoneNumbers: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    return NextResponse.json(users)
  } catch (error) {
    console.error('Error fetching users:', error)
    return NextResponse.json(
      { error: 'İstifadəçiləri gətirərkən xəta baş verdi' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    // Check if user is admin
    const user = await requireAdmin(request)
    if (user instanceof NextResponse) {
      return user
    }

    const { username, password, name, email, role, isActive, phoneNumbers } = await request.json()

    // Validate input
    if (!username || !password) {
      return NextResponse.json(
        { error: 'İstifadəçi adı və şifrə tələb olunur' },
        { status: 400 }
      )
    }

    // Check if username already exists
    const existingUser = await db.user.findUnique({
      where: { username }
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'Bu istifadəçi adı artıq istifadə olunur' },
        { status: 400 }
      )
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10)

    // Create user with phone numbers
    const newUser = await db.user.create({
      data: {
        username,
        password: hashedPassword,
        name,
        email,
        role: role || 'USER',
        isActive: isActive !== false,
        phoneNumbers: phoneNumbers && phoneNumbers.length > 0 ? {
          create: phoneNumbers.map((number: string) => ({
            number
          }))
        } : undefined
      },
      include: {
        phoneNumbers: true
      }
    })

    return NextResponse.json(newUser)
  } catch (error) {
    console.error('Error creating user:', error)
    return NextResponse.json(
      { error: 'İstifadəçi yaradarkən xəta baş verdi' },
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