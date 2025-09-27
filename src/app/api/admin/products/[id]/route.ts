import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        // Check if user is admin
        const user = await requireAdmin(request)
        if (user instanceof NextResponse) {
            return user
        }
        // Await the params Promise
        const { id } = await params
        // Get product by ID
        const product = await db.product.findUnique({
            where: { id },
            include: {
                category: {
                    select: {
                        name: true,
                        slug: true
                    }
                },
                images: true
            }
        })
        if (!product) {
            return NextResponse.json(
                { error: 'Məhsul tapılmadı' },
                { status: 404 }
            )
        }
        return NextResponse.json(product)
    } catch (error) {
        console.error('Error fetching product:', error)
        return NextResponse.json(
            { error: 'Məhsulu gətirərkən xəta baş verdi' },
            { status: 500 }
        )
    }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const user = await requireAdmin(request)
        if (user instanceof NextResponse) {
            return user
        }
        const { id } = await params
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

        // Check if product exists
        const existingProduct = await db.product.findUnique({
            where: { id }
        })

        if (!existingProduct) {
            return NextResponse.json(
                { error: 'Məhsul tapılmadı' },
                { status: 404 }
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

        // Check that there will be at least one image after update
        const currentImages = await db.productImage.findMany({
            where: { productId: id }
        });

        const totalImagesAfterUpdate = currentImages.length + imageFiles.length;
        if (totalImagesAfterUpdate === 0) {
            return NextResponse.json(
                { error: 'Ən azı bir şəkil tələb olunur' },
                { status: 400 }
            )
        }

        // Update product
        const updatedProduct = await db.product.update({
            where: { id },
            data: {
                name,
                description,
                price: parseFloat(price),
                hasDiscount: hasDiscount === 'true',
                discountedPrice: discountedPrice ? parseFloat(discountedPrice) : null,
                categoryId,
                ...(sku && sku.trim() !== '' ? { sku } : {}),
                videoUrl,
                inStock: inStock !== 'false',
            }
        });

        // Upload new images
        for (const imageFile of imageFiles) {
            try {
                const imageUrl = await uploadImage(imageFile)
                await db.productImage.create({
                    data: {
                        url: imageUrl,
                        productId: id,
                        isMainImage: false
                    }
                })
            } catch (error) {
                console.error('Error uploading image:', error)
            }
        }

        // Return the updated product with relations
        const productWithRelations = await db.product.findUnique({
            where: { id },
            include: {
                category: true,
                images: true
            }
        })

        return NextResponse.json(productWithRelations)
    } catch (error) {
        console.error('Error updating product:', error)
        return NextResponse.json(
            { error: 'Məhsul yenilənərkən xəta baş verdi' },
            { status: 500 }
        )
    }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const user = await requireAdmin(request)
        if (user instanceof NextResponse) {
            return user
        }

        const { id } = await params

        // Ensure product exists
        const existingProduct = await db.product.findUnique({
            where: { id },
            select: { id: true, imageUrl: true }
        })
        if (!existingProduct) {
            return NextResponse.json(
                { error: 'Məhsul tapılmadı' },
                { status: 404 }
            )
        }

        // Gather image urls before deleting DB rows
        const images = await db.productImage.findMany({
            where: { productId: id },
            select: { url: true }
        })
        const urlsToDelete = [
            ...images.map(i => i.url),
            ...(existingProduct.imageUrl ? [existingProduct.imageUrl] : [])
        ]

        // Delete dependents and product atomically
        await db.$transaction([
            db.orderItem.deleteMany({ where: { productId: id } }),
            db.wishlistItem.deleteMany({ where: { productId: id } }),
            db.cartItem.deleteMany({ where: { productId: id } }),
            db.productImage.deleteMany({ where: { productId: id } }),
            db.product.delete({ where: { id } })
        ])

        // Best-effort filesystem cleanup (non-fatal if it fails)
        try {
            const path = require('path')
            const fs = require('fs')
            const publicDir = path.join(process.cwd(), 'public')

            for (const url of urlsToDelete) {
                // Only delete local uploaded files
                if (!url || !url.startsWith('/uploads/')) continue
                const absPath = path.join(publicDir, url.replace(/^\//, ''))
                try {
                    if (fs.existsSync(absPath)) {
                        fs.unlinkSync(absPath)
                    }
                } catch (e) {
                    console.warn('Failed to delete file:', absPath, e)
                }
            }
        } catch (e) {
            console.warn('Filesystem cleanup failed:', e)
        }

        return NextResponse.json({ message: 'Məhsul silindi' })
    } catch (error) {
        console.error('Error deleting product:', error)
        return NextResponse.json(
            { error: 'Məhsulu silərkən xəta baş verdi' },
            { status: 500 }
        )
    }
}

// Helper function to upload image
async function uploadImage(image: File) {
    try {
        const bytes = await image.arrayBuffer()
        const buffer = Buffer.from(bytes)

        // Create a unique filename
        const filename = `${Date.now()}-${image.name.replace(/\s+/g, '-')}`
        const path = require('path')
        const fs = require('fs')
        const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'products')

        // Ensure directory exists
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true })
        }

        // Write the file
        const filePath = path.join(uploadDir, filename)
        fs.writeFileSync(filePath, buffer)

        // Return the public URL
        return `/uploads/products/${filename}`
    } catch (error) {
        console.error('Error uploading image:', error)
        // Fix: Check if error is an instance of Error before accessing message property
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        throw new Error('Image upload failed: ' + errorMessage)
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