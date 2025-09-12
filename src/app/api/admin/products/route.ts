import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import fs from 'fs'
import path from 'path'

export async function GET(request: NextRequest) {
    try {
        // Get all active products with category information and images
        const products = await db.product.findMany({
            include: {
                category: {
                    select: {
                        name: true,
                        slug: true
                    }
                },
                images: true
            },
            orderBy: {
                createdAt: 'desc'
            }
        })

        return NextResponse.json(products)
    } catch (error) {
        console.error('Error fetching products:', error)
        return NextResponse.json(
            { error: 'Məhsulları gətirərkən xəta baş verdi' },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
    try {
        // Auth check first
        const user = await requireAdmin(request)
        if (user instanceof NextResponse) {
            return user
        }

        const formData = await request.formData()
        const name = formData.get('name') as string;
        const description = formData.get('description') as string;
        const price = formData.get('price') as string;
        const hasDiscount = formData.get('hasDiscount') as string;
        const discountedPrice = formData.get('discountedPrice') as string;
        const categoryId = formData.get('categoryId') as string;
        const inStock = formData.get('inStock') as string;
        const videoUrl = formData.get('videoUrl') as string;
        const sku = formData.get('sku') as string;

        // Validate required fields
        if (!name || !price || !categoryId) {
            return NextResponse.json(
                { error: 'Ad, qiymət və kateqoriya tələb olunur' },
                { status: 400 }
            )
        }

        // Check if category exists
        const category = await db.category.findUnique({
            where: { id: categoryId }
        })

        if (!category) {
            return NextResponse.json(
                { error: 'Kateqoriya tapılmadı' },
                { status: 404 }
            )
        }

        // Handle image uploads - Fix: Explicitly type as File[]
        const imageFiles: File[] = []
        let index = 0
        while (formData.get(`image${index}`)) {
            const file = formData.get(`image${index}`)
            if (file instanceof File) {
                imageFiles.push(file)
            }
            index++
        }

        // Validate at least one image
        if (imageFiles.length === 0) {
            return NextResponse.json(
                { error: 'Ən azı bir şəkil tələb olunur' },
                { status: 400 }
            )
        }

        // Create product
        const product = await db.product.create({
            data: {
                name,
                description,
                price: parseFloat(price),
                hasDiscount: hasDiscount === 'true',
                discountedPrice: discountedPrice ? parseFloat(discountedPrice) : null,
                categoryId,
                ...(sku && sku.trim() !== '' ? { sku } : {}),
                videoUrl,
                inStock: inStock !== 'false'
            }
        });

        // Upload images - Fix: Explicitly type as ProductImage[]
        const uploadedImages: any[] = []
        for (const imageFile of imageFiles) {
            try {
                const imageUrl = await uploadImage(imageFile)
                const productImage = await db.productImage.create({
                    data: {
                        url: imageUrl,
                        productId: product.id,
                        isMainImage: uploadedImages.length === 0 // First image is main
                    }
                })
                uploadedImages.push(productImage)
            } catch (error) {
                console.error('Error uploading image:', error)
            }
        }

        // Update product with main image URL
        if (uploadedImages.length > 0) {
            await db.product.update({
                where: { id: product.id },
                data: { imageUrl: uploadedImages[0].url }
            })
        }

        // Return the created product with relations
        const createdProduct = await db.product.findUnique({
            where: { id: product.id },
            include: {
                category: true,
                images: true
            }
        })

        return NextResponse.json(createdProduct)
    } catch (error) {
        console.error('Error creating product:', error)
        return NextResponse.json(
            { error: 'Məhsul yaradılarkən xəta baş verdi' },
            { status: 500 }
        )
    }
}

// Helper function to upload image
async function uploadImage(file: File): Promise<string> {
    const buffer = Buffer.from(await file.arrayBuffer())
    const filename = `${Date.now()}-${file.name}`
    const uploadDir = path.join(process.cwd(), 'public/uploads/products')

    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true })
    }

    const filepath = path.join(uploadDir, filename)
    fs.writeFileSync(filepath, buffer)

    return `/uploads/products/${filename}`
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