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

export async function GET(request: NextRequest) {
    try {
        const user = await requireAdmin(request)
        if (user instanceof NextResponse) return user
        const banners = await db.banner.findMany({
            orderBy: { order: 'asc' }
        })
        return NextResponse.json(banners)
    } catch (error) {
        console.error('Banner fetch error:', error)
        return NextResponse.json({ error: 'Xəta baş verdi' }, { status: 500 })
    }
}

export async function POST(request: NextRequest) {
    try {
        const user = await requireAdmin(request)
        if (user instanceof NextResponse) return user
        // Read form data once
        const formData = await request.formData()
        const title = formData.get('title') as string
        const linkUrl = formData.get('linkUrl') as string
        const order = parseInt((formData.get('order') as string) || '0')
        const file = formData.get('image') as File
        if (!file) {
            return NextResponse.json(
                { error: 'Banner şəkli tələb olunur' },
                { status: 400 }
            )
        }
        // Upload the file directly
        const imageUrl = await uploadFile(file, 'banners')
        const banner = await db.banner.create({
            data: {
                title: title || '',
                imageUrl,
                linkUrl: linkUrl || '',
                order
            }
        })
        return NextResponse.json(banner)
    } catch (error) {
        console.error('Banner creation error:', error)
        // Safely get error message
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
        return NextResponse.json(
            { error: 'Banner yaradılarkən xəta baş verdi: ' + errorMessage },
            { status: 500 }
        )
    }
}

export async function DELETE(request: NextRequest) {
    try {
        const user = await requireAdmin(request)
        if (user instanceof NextResponse) return user

        const url = new URL(request.url)
        const id = url.searchParams.get('id')
        if (!id) {
            return NextResponse.json({ error: 'Banner ID tələb olunur' }, { status: 400 })
        }

        // Get image path before deletion
        const existing = await db.banner.findUnique({
            where: { id },
            select: { imageUrl: true }
        })

        await db.banner.delete({ where: { id } })

        // Best-effort local file cleanup
        try {
            const imageUrl = existing?.imageUrl
            if (imageUrl && imageUrl.startsWith('/uploads/')) {
                const path = require('path')
                const fs = require('fs')
                const absPath = path.join(process.cwd(), 'public', imageUrl.replace(/^\//, ''))
                if (fs.existsSync(absPath)) {
                    fs.unlinkSync(absPath)
                }
            }
        } catch (e) {
            console.warn('Banner file cleanup failed:', e)
        }

        return NextResponse.json({ message: 'Banner silindi' })
    } catch (error) {
        console.error('Banner delete error:', error)
        return NextResponse.json({ error: 'Banner silinərkən xəta baş verdi' }, { status: 500 })
    }
}