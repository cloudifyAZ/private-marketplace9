import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json()

    // Validate input
    if (!username || !password) {
      return NextResponse.json(
        { error: 'İstifadəçi adı və şifrə tələb olunur' },
        { status: 400 }
      )
    }

    // Find user by username
    const user = await db.user.findUnique({
      where: { username },
      include: {
        phoneNumbers: true,
      },
    })

    if (!user) {
      return NextResponse.json(
        { error: 'İstifadəçi adı və ya şifrə yanlışdır' },
        { status: 401 }
      )
    }

    // Check if user is active
    if (!user.isActive) {
      return NextResponse.json(
        { error: 'Hesabınız deaktiv edilmişdir' },
        { status: 401 }
      )
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password)

    if (!isPasswordValid) {
      return NextResponse.json(
        { error: 'İstifadəçi adı və ya şifrə yanlışdır' },
        { status: 401 }
      )
    }

    // Create session (simple token-based authentication)
    const token = Buffer.from(`${user.id}:${Date.now()}`).toString('base64')

    // Return user data and token
    const response = NextResponse.json({
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      token,
    })

    // Set HTTP-only cookie with token
    response.cookies.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
    })

    return response
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json(
      { error: 'Daxil olarkən xəta baş verdi' },
      { status: 500 }
    )
  }
}