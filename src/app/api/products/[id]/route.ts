import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        // Await the params Promise
        const { id } = await params
        console.log("Fetching product with ID:", id)

        // Get product by ID with images
        const product = await db.product.findUnique({
            where: { id },
            include: {
                category: {
                    include: {
                        parent: true
                    }
                },
                images: true
            }
        })

        if (!product) {
            console.log("Product not found")
            return NextResponse.json(
                { error: 'Məhsul tapılmadı' },
                { status: 404 }
            )
        }

        console.log("Product found:", product)
        return NextResponse.json(product)
    } catch (error) {
        console.error('Error fetching product:', error)
        return NextResponse.json(
            { error: 'Məhsulu gətirərkən xəta baş verdi' },
            { status: 500 }
        )
    }
}