import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import fs from 'fs'
import path from 'path'

export async function POST(request: NextRequest) {
    try {
        const user = await requireAdmin(request)
        if (user instanceof NextResponse) {
            return user
        }

        const formData = await request.formData()
        const productId = formData.get('productId') as string
        const image = formData.get('image')

        if (!productId) {
            return NextResponse.json(
                { error: 'Məhsul ID-si tələb olunur' },
                { status: 400 }
            )
        }

        if (!(image instanceof File)) {
            return NextResponse.json(
                { error: 'Şəkil faylı tələb olunur' },
                { status: 400 }
            )
        }

        const product = await db.product.findUnique({ where: { id: productId } })
        if (!product) {
            return NextResponse.json(
                { error: 'Məhsul tapılmadı' },
                { status: 404 }
            )
        }

        const bytes = await image.arrayBuffer()
        const buffer = Buffer.from(bytes)
        const safeName = image.name.replace(/\s+/g, '-')
        const filename = `${Date.now()}-${safeName}`
        const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'products')
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true })
        }
        const filePath = path.join(uploadDir, filename)
        fs.writeFileSync(filePath, buffer)

        const imageUrl = `/uploads/products/${filename}`

        const created = await db.productImage.create({
            data: {
                url: imageUrl,
                productId,
                isMainImage: false,
            },
        })

        return NextResponse.json({ image: created })
    } catch (error) {
        console.error('Error uploading product image:', error)
        return NextResponse.json(
            { error: 'Şəkil yüklənərkən xəta baş verdi' },
            { status: 500 }
        )
    }
}

async function requireAdmin(request: NextRequest) {
    try {
        const token = request.cookies.get('auth-token')?.value
        if (!token) {
            return NextResponse.json(
                { error: 'İcazə verilmədi' },
                { status: 401 }
            )
        }
        const decoded = Buffer.from(token, 'base64').toString('utf-8')
        const [userId, timestamp] = decoded.split(':')
        if (!userId || !timestamp) {
            return NextResponse.json(
                { error: 'İcazə verilmədi' },
                { status: 401 }
            )
        }
        const tokenTime = parseInt(timestamp)
        const now = Date.now()
        const sevenDaysInMs = 7 * 24 * 60 * 60 * 1000
        if (now - tokenTime > sevenDaysInMs) {
            return NextResponse.json(
                { error: 'İcazə verilmədi' },
                { status: 401 }
            )
        }
        const user = await db.user.findUnique({ where: { id: userId } })
        if (!user || !user.isActive || user.role !== 'ADMIN') {
            return NextResponse.json(
                { error: 'İcazə verilmədi' },
                { status: 401 }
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


