import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import fs from 'fs'
import path from 'path'

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        // Check if user is admin
        const user = await requireAdmin(request)
        if (user instanceof NextResponse) {
            return user
        }

        const { id } = await params

        // Get the image to be deleted
        const imageToDelete = await db.productImage.findUnique({
            where: { id }
        })

        if (!imageToDelete) {
            return NextResponse.json(
                { error: 'Şəkil tapılmadı' },
                { status: 404 }
            )
        }

        const wasMainImage = imageToDelete.isMainImage
        const productId = imageToDelete.productId

        // Delete the image from database
        await db.productImage.delete({
            where: { id }
        })

        // Delete the file from filesystem
        try {
            const fs = require('fs')
            const path = require('path')
            const filePath = path.join(process.cwd(), 'public', imageToDelete.url)
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath)
            }
        } catch (fileError) {
            console.error('Error deleting file:', fileError)
        }

        // If the deleted image was the main image, set the first remaining image as main
        if (wasMainImage) {
            const firstRemainingImage = await db.productImage.findFirst({
                where: { productId },
                orderBy: { createdAt: 'asc' }
            })

            if (firstRemainingImage) {
                // Set the first remaining image as main
                await db.productImage.update({
                    where: { id: firstRemainingImage.id },
                    data: { isMainImage: true }
                })

                // Update the product's main imageUrl
                await db.product.update({
                    where: { id: productId },
                    data: { imageUrl: firstRemainingImage.url }
                })
            } else {
                // No images left, clear the product's main imageUrl
                await db.product.update({
                    where: { id: productId },
                    data: { imageUrl: null }
                })
            }
        }

        return NextResponse.json({ message: 'Şəkil silindi' })
    } catch (error) {
        console.error('Error deleting image:', error)
        return NextResponse.json(
            { error: 'Şəkil silinərkən xəta baş verdi' },
            { status: 500 }
        )
    }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        // Check if user is admin
        const user = await requireAdmin(request)
        if (user instanceof NextResponse) {
            return user
        }

        const { id } = await params
        const { action } = await request.json()

        if (action === 'setMainImage') {
            // Get the image to set as main
            const image = await db.productImage.findUnique({
                where: { id }
            })

            if (!image) {
                return NextResponse.json(
                    { error: 'Şəkil tapılmadı' },
                    { status: 404 }
                )
            }

            // Remove main image flag from all images of this product
            await db.productImage.updateMany({
                where: { productId: image.productId },
                data: { isMainImage: false }
            })

            // Set this image as main
            await db.productImage.update({
                where: { id },
                data: { isMainImage: true }
            })

            // Update the product's imageUrl to this image's URL
            await db.product.update({
                where: { id: image.productId },
                data: { imageUrl: image.url }
            })

            return NextResponse.json({ message: 'Ana şəkil dəyişdirildi' })
        }

        return NextResponse.json(
            { error: 'Yanlış əməliyyat' },
            { status: 400 }
        )
    } catch (error) {
        console.error('Error updating image:', error)
        return NextResponse.json(
            { error: 'Şəkil yenilənərkən xəta baş verdi' },
            { status: 500 }
        )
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