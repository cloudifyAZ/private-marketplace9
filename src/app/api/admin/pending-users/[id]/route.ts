import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

async function requireAdmin(request: NextRequest) {
    try {
        const token = request.cookies.get('auth-token')?.value
        if (!token) {
            return NextResponse.json({ error: 'İcazə verilmədi' }, { status: 401 })
        }
        const decoded = Buffer.from(token, 'base64').toString('utf-8')
        const [userId, timestamp] = decoded.split(':')
        if (!userId || !timestamp) {
            return NextResponse.json({ error: 'İcazə verilmədi' }, { status: 401 })
        }
        const tokenTime = parseInt(timestamp)
        const now = Date.now()
        const sevenDaysInMs = 7 * 24 * 60 * 60 * 1000
        if (now - tokenTime > sevenDaysInMs) {
            return NextResponse.json({ error: 'İcazə verilmədi' }, { status: 401 })
        }
        const user = await db.user.findUnique({
            where: { id: userId },
            include: { phoneNumbers: true }
        })
        if (!user || !user.isActive || user.role !== 'ADMIN') {
            return NextResponse.json({ error: 'İcazə verilmədi' }, { status: 401 })
        }
        return user
    } catch (error) {
        return NextResponse.json({ error: 'İcazə verilmədi' }, { status: 401 })
    }
}

export async function PUT(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const user = await requireAdmin(request)
        if (user instanceof NextResponse) return user

        // Await the params promise
        const { id } = await context.params

        const { action } = await request.json()

        const pendingUser = await db.pendingUser.findUnique({ where: { id } })
        if (!pendingUser) {
            return NextResponse.json({ error: 'İstifadəçi tapılmadı' }, { status: 404 })
        }

        if (action === 'approve') {
            const newUser = await db.user.create({
                data: {
                    username: pendingUser.username,
                    password: pendingUser.password,
                    name: `${pendingUser.name} ${pendingUser.surname}`,
                    role: 'USER'
                }
            })
            await db.phoneNumber.create({
                data: {
                    number: pendingUser.mobileNumber,
                    userId: newUser.id
                }
            })
        }

        await db.pendingUser.update({
            where: { id },
            data: { status: action === 'approve' ? 'APPROVED' : 'REJECTED' }
        })

        return NextResponse.json({ message: 'Status yeniləndi' })
    } catch (error) {
        console.error('Error:', error)
        return NextResponse.json({ error: 'Xəta baş verdi' }, { status: 500 })
    }
}