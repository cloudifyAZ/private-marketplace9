import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import bcrypt from 'bcryptjs'

export async function GET(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        // Check if user is admin
        const user = await requireAdmin(request)
        if (user instanceof NextResponse) {
            return user
        }
        const { id } = await context.params
        // Get user by ID
        const targetUser = await db.user.findUnique({
            where: { id },
            include: {
                phoneNumbers: true
            }
        })
        if (!targetUser) {
            return NextResponse.json(
                { error: 'İstifadəçi tapılmadı' },
                { status: 404 }
            )
        }
        return NextResponse.json(targetUser)
    } catch (error) {
        console.error('Error fetching user:', error)
        return NextResponse.json(
            { error: 'İstifadəçini gətirərkən xəta baş verdi' },
            { status: 500 }
        )
    }
}

export async function PUT(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        // Check if user is admin
        const user = await requireAdmin(request)
        if (user instanceof NextResponse) {
            return user
        }
        const { id } = await context.params
        const { username, password, name, email, role, isActive, phoneNumbers } = await request.json()
        // Validate input
        if (!username) {
            return NextResponse.json(
                { error: 'İstifadəçi adı tələb olunur' },
                { status: 400 }
            )
        }
        // Check if user exists
        const existingUser = await db.user.findUnique({
            where: { id }
        })
        if (!existingUser) {
            return NextResponse.json(
                { error: 'İstifadəçi tapılmadı' },
                { status: 404 }
            )
        }
        // Check if username is unique (excluding current user)
        const usernameExists = await db.user.findUnique({
            where: {
                username,
                NOT: {
                    id: id
                }
            }
        })
        if (usernameExists) {
            return NextResponse.json(
                { error: 'Bu istifadəçi adı artıq istifadə olunur' },
                { status: 400 }
            )
        }
        // Prepare update data
        const updateData: any = {
            username,
            name,
            email,
            role: role || 'USER',
            isActive: isActive !== false
        }
        // Update password if provided
        if (password && password.trim() !== '') {
            updateData.password = await bcrypt.hash(password, 10)
        }
        // Update user and phone numbers
        const updatedUser = await db.user.update({
            where: { id },
            data: {
                ...updateData,
                phoneNumbers: phoneNumbers ? {
                    // Delete existing phone numbers and create new ones
                    deleteMany: {},
                    create: phoneNumbers.map((number: string) => ({
                        number
                    }))
                } : undefined
            },
            include: {
                phoneNumbers: true
            }
        })
        return NextResponse.json(updatedUser)
    } catch (error) {
        console.error('Error updating user:', error)
        return NextResponse.json(
            { error: 'İstifadəçini yeniləyərkən xəta baş verdi' },
            { status: 500 }
        )
    }
}

export async function DELETE(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        // Check if user is admin
        const user = await requireAdmin(request)
        if (user instanceof NextResponse) {
            return user
        }
        const { id } = await context.params
        // Check if user exists
        const existingUser = await db.user.findUnique({
            where: { id }
        })
        if (!existingUser) {
            return NextResponse.json(
                { error: 'İstifadəçi tapılmadı' },
                { status: 404 }
            )
        }
        // Prevent deleting yourself
        const token = request.cookies.get('auth-token')?.value
        if (token) {
            const decoded = Buffer.from(token, 'base64').toString('utf-8')
            const [userId] = decoded.split(':')

            if (userId === id) {
                return NextResponse.json(
                    { error: 'Öz hesabınızı silə bilməzsiniz' },
                    { status: 400 }
                )
            }
        }
        // Delete user (cascade delete will handle related records)
        await db.user.delete({
            where: { id }
        })
        return NextResponse.json({ message: 'İstifadəçi silindi' })
    } catch (error) {
        console.error('Error deleting user:', error)
        return NextResponse.json(
            { error: 'İstifadəçini silərkən xəta baş verdi' },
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