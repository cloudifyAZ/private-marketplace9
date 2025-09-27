import { NextRequest, NextResponse } from 'next/server'
import jwt from 'jsonwebtoken'

export async function middleware(request: NextRequest) {
    console.log('MIDDLEWARE RUNNING - Path:', request.nextUrl.pathname)
    // Only run on administrator routes
    if (request.nextUrl.pathname.startsWith('/administrator')) {

        // Get the auth token from cookies
        const token = request.cookies.get('auth-token')?.value

        if (!token) {
            // No token - redirect to main page
            console.log('No auth token found, redirecting from:', request.nextUrl.pathname)
            return NextResponse.redirect(new URL('/', request.url))
        }

        try {
            // Verify the token (you'll need to use the same JWT_SECRET as in your auth)
            const payload = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as any

            if (payload.role !== 'ADMIN') {
                // User is not admin - redirect
                console.log('User is not admin, redirecting from:', request.nextUrl.pathname)
                return NextResponse.redirect(new URL('/', request.url))
            }

            // User is admin - allow access
            return NextResponse.next()

        } catch (error) {
            // Invalid token - redirect
            console.log('Invalid token, redirecting from:', request.nextUrl.pathname)
            return NextResponse.redirect(new URL('/', request.url))
        }
    }

    return NextResponse.next()
}

export const config = {
    matcher: '/administrator/:path*'
}