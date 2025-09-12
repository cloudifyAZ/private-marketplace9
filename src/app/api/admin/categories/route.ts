import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
    try {
        console.log("Fetching categories...")
        // Check if user is admin
        const user = await requireAdmin(request)
        if (user instanceof NextResponse) {
            return user
        }
        
        // Fetch all categories with parent-child relationships
        // Admin view: fetch all categories regardless of isActive
        const categories = await db.category.findMany({
            orderBy: { name: 'asc' },
            include: { children: true, parent: true },
        });
        
        // Get direct product counts by categoryId
        const groups = await db.product.groupBy({
            by: ['categoryId'],
            _count: { _all: true },
        });
        
        // Create a map of category IDs to their direct product counts
        const directCount = new Map(groups.map(g => [g.categoryId, g._count._all]));
        
        // Build a map of category IDs to category nodes
        const byId = new Map<string, any>();
        categories.forEach(c => {
            byId.set(c.id, { 
                ...c, 
                productCount: directCount.get(c.id) || 0, 
                totalProductCount: 0, 
                children: [] 
            });
        });
        
        // Reattach children arrays to their parents
        byId.forEach((node) => {
            if (node.parentId && byId.has(node.parentId)) {
                byId.get(node.parentId).children.push(node);
            }
        });
        
        // Post-order traversal to compute total product counts
        const visited = new Set<string>();
        const computeTotalCount = (node: any): number => {
            if (visited.has(node.id)) return node.totalProductCount;
            
            let sum = node.productCount;
            for (const child of node.children) {
                sum += computeTotalCount(child);
            }
            
            node.totalProductCount = sum;
            visited.add(node.id);
            return sum;
        };
        
        // Process root categories (those without a parent)
        const roots: any[] = [];
        byId.forEach((node) => { 
            if (!node.parentId) roots.push(node); 
        });
        
        // Compute total counts for all categories
        roots.forEach(r => computeTotalCount(r));
        
        // Return flat list with counts
        const result = Array.from(byId.values());
        console.log("Fetched categories with counts:", result)
        return NextResponse.json(result)
    } catch (error) {
        console.error('Error fetching categories:', error)
        return NextResponse.json(
            { error: 'Kateqoriyaları gətirərkən xəta baş verdi' },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
    try {
        const user = await requireAdmin(request)
        if (user instanceof NextResponse) {
            return user
        }
        const { name, description, slug, parentId, isActive } = await request.json()
        if (!name || !slug) {
            return NextResponse.json(
                { error: 'Ad və slug tələb olunur' },
                { status: 400 }
            )
        }
        const category = await db.category.create({
            data: {
                name,
                description: description || '',
                slug,
                parentId: parentId === 'none' || !parentId ? null : parentId,
                isActive: isActive !== false // Default to true if not specified
            }
        })
        return NextResponse.json(category)
    } catch (error) {
        console.error('Error creating category:', error)
        return NextResponse.json(
            { error: 'Kateqoriya yaradılarkən xəta baş verdi' },
            { status: 500 }
        )
    }
}

// Admin auth check
async function requireAdmin(request: NextRequest) {
    try {
        console.log("Checking admin auth...")
        const token = request.cookies.get('auth-token')?.value
        if (!token) {
            console.log("No token found")
            return NextResponse.json(
                { error: 'İcazə verilmədi' },
                { status: 401 }
            )
        }
        // Decode token to get user ID
        const decoded = Buffer.from(token, 'base64').toString('utf-8')
        const [userId, timestamp] = decoded.split(':')
        if (!userId || !timestamp) {
            console.log("Invalid token format")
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
            console.log("Token expired")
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
            console.log("User not found or inactive")
            return NextResponse.json(
                { error: 'İcazə verilmədi' },
                { status: 401 }
            )
        }
        if (user.role !== 'ADMIN') {
            console.log("User is not admin")
            return NextResponse.json(
                { error: 'Yalnız adminlər üçün icazə verilir' },
                { status: 403 }
            )
        }
        console.log("Admin auth successful")
        return user
    } catch (error) {
        console.error('Auth error:', error)
        return NextResponse.json(
            { error: 'İcazə verilmədi' },
            { status: 401 }
        )
    }
}