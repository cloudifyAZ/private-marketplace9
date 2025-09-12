import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const user = await requireAdmin(request)
        if (user instanceof NextResponse) {
            return user
        }

        const { id } = await params

        const category = await db.category.findUnique({
            where: { id },
            include: {
                children: true,
                parent: true,
                _count: {
                    select: {
                        products: true
                    }
                }
            }
        })

        if (!category) {
            return NextResponse.json(
                { error: 'Kateqoriya tapılmadı' },
                { status: 404 }
            )
        }

        return NextResponse.json(category)
    } catch (error) {
        console.error('Error fetching category:', error)
        return NextResponse.json(
            { error: 'Kateqoriyanı gətirərkən xəta baş verdi' },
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
        const { name, description, slug, parentId, isActive } = await request.json()

        if (!name || !slug) {
            return NextResponse.json(
                { error: 'Ad və slug tələb olunur' },
                { status: 400 }
            )
        }

        const existingCategory = await db.category.findUnique({
            where: { id }
        })

        if (!existingCategory) {
            return NextResponse.json(
                { error: 'Kateqoriya tapılmadı' },
                { status: 404 }
            )
        }

        // Protect default category 'btn-mhsullar' from any edits or deactivation
        if (existingCategory.slug === 'btn-mhsullar') {
            return NextResponse.json(
                { error: 'Default kateqoriya redaktə/deaktiv edilə bilməz' },
                { status: 400 }
            )
        }

        // Also prevent changing any category's slug to the reserved one
        if (slug === 'btn-mhsullar') {
            return NextResponse.json(
                { error: 'Bu slug rezerv olunub' },
                { status: 400 }
            )
        }

        const category = await db.category.update({
            where: { id },
            data: {
                name,
                description: description || '',
                slug,
                parentId: existingCategory.parentId,
                isActive
            }
        })

        return NextResponse.json(category)
    } catch (error) {
        console.error('Error updating category:', error)
        return NextResponse.json(
            { error: 'Kateqoriyanı yeniləyərkən xəta baş verdi' },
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

        const category = await db.category.findUnique({
            where: { id },
            include: {
                children: {
                    include: {
                        _count: {
                            select: {
                                products: true
                            }
                        }
                    }
                },
                products: true
            }
        })

        if (!category) {
            return NextResponse.json(
                { error: 'Kateqoriya tapılmadı' },
                { status: 404 }
            )
        }

        // Prevent deletion of default category
        if (category.slug === 'btn-mhsullar') {
            return NextResponse.json(
                { error: 'Default kateqoriyanı silə bilməzsiniz!' },
                { status: 400 }
            )
        }

        // Get default category - FIXED: using correct slug
        const defaultCategory = await db.category.findUnique({
            where: { slug: 'btn-mhsullar' }
        })

        if (!defaultCategory) {
            return NextResponse.json({
                error: 'Default kateqoriya tapılmadı. Zəhmət olmasa "btn-mhsullar" slug-lu default kateqoriya yaradın.',
                status: 500
            })
        }

        // Calculate total products to move
        let totalProducts = category.products.length

        // Move products from subcategories to default
        if (category.children.length > 0) {
            const subcategoryIds = category.children.map(child => child.id)

            // Count products in subcategories
            totalProducts += category.children.reduce((sum, child) => sum + (child._count?.products || 0), 0)

            // Move products from subcategories to default
            await db.product.updateMany({
                where: { categoryId: { in: subcategoryIds } },
                data: { categoryId: defaultCategory.id }
            })

            // Delete all subcategories
            await db.category.deleteMany({
                where: { id: { in: subcategoryIds } }
            })
        }

        // Move products from this category to default
        if (category.products.length > 0) {
            await db.product.updateMany({
                where: { categoryId: id },
                data: { categoryId: defaultCategory.id }
            })
        }

        // Delete the category
        await db.category.delete({
            where: { id }
        })

        return NextResponse.json({
            message: `Kateqoriya silindi və ${totalProducts} məhsul "Bütün məhsullar" kateqoriyasına köçürüldü`
        })
    } catch (error) {
        console.error('Error deleting category:', error)
        return NextResponse.json(
            { error: 'Kateqoriyanı silərkən xəta baş verdi' },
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