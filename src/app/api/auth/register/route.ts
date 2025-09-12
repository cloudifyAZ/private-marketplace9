import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
    try {
        const { name, surname, username, mobileNumber, password } = await request.json()

        if (!name || !surname || !username || !mobileNumber || !password) {
            return NextResponse.json(
                { error: 'Bütün sahələr tələb olunur' },
                { status: 400 }
            )
        }

        // Check if username exists
        const existingUser = await db.user.findUnique({ where: { username } })
        const existingPending = await db.pendingUser.findUnique({ where: { username } })

        if (existingUser || existingPending) {
            return NextResponse.json(
                { error: 'Bu istifadəçi adı artıq mövcuddur' },
                { status: 400 }
            )
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12)

        // Create pending user
        await db.pendingUser.create({
            data: {
                name,
                surname,
                username,
                mobileNumber,
                password: hashedPassword
            }
        })

        return NextResponse.json({
            message: 'Qeydiyyat sorğunuz göndərildi. Admin təsdiqindən sonra daxil ola biləcəksiniz.'
        })
    } catch (error) {
        console.error('Registration error:', error)
        return NextResponse.json(
            { error: 'Qeydiyyat zamanı xəta baş verdi' },
            { status: 500 }
        )
    }
}