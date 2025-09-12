import { NextRequest, NextResponse } from 'next/server'
import { handleFormUpload } from '@/lib/upload'

export async function POST(request: NextRequest) {
    try {
        const imageUrl = await handleFormUpload(request)
        return NextResponse.json({ imageUrl })
    } catch (error) {
        console.error('Error uploading image:', error)
        return NextResponse.json(
            { error: 'Şəkli yükləmək mümkün olmadı' },
            { status: 500 }
        )
    }
}