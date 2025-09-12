import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { uploadFile } from '@/lib/upload'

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

        const formData = await request.formData()
        const title = formData.get('title') as string
        const linkUrl = formData.get('linkUrl') as string
        const order = parseInt((formData.get('order') as string) || '0')
        const file = formData.get('image') as File

        const updateData: any = {
            title: title || '',
            linkUrl: linkUrl || '',
            order
        }

        // Only update image if new file provided
        if (file && file.size > 0) {
            const imageUrl = await uploadFile(file, 'banners')
            updateData.imageUrl = imageUrl
        }

        const banner = await db.banner.update({
            where: { id },
            data: updateData
        })

        return NextResponse.json(banner)
    } catch (error) {
        console.error('Banner update error:', error)
        return NextResponse.json(
            { error: 'Banner yenilənərkən xəta baş verdi' },
            { status: 500 }
        )
    }
}