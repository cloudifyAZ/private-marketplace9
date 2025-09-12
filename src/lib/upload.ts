import { writeFile } from 'fs/promises'
import { join } from 'path'
import { NextRequest } from 'next/server'

export async function uploadFile(file: File, subfolder: string = 'products') {
    try {
        const bytes = await file.arrayBuffer()
        const buffer = Buffer.from(bytes)

        // Create a unique filename
        const filename = `${Date.now()}-${file.name.replace(/\s+/g, '-')}`
        const path = join(process.cwd(), 'public', 'uploads', subfolder, filename)

        // Ensure directory exists
        const fs = require('fs')
        const dir = join(process.cwd(), 'public', 'uploads', subfolder)
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true })
        }

        // Write the file
        await writeFile(path, buffer)

        // Return the public URL
        return `/uploads/${subfolder}/${filename}`
    } catch (error) {
        console.error('Error uploading file:', error)
        throw new Error('File upload failed')
    }
}

export async function handleFormUpload(request: NextRequest, subfolder: string = 'banners') {
    try {
        const formData = await request.formData()
        const file = formData.get('image') as File

        if (!file) {
            throw new Error('No file provided')
        }

        const imageUrl = await uploadFile(file, subfolder)
        return imageUrl
    } catch (error) {
        console.error('Error handling form upload:', error)
        throw error
    }
}