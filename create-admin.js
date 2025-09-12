const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function createAdmin() {
  try {
    console.log('Creating admin user...')

      // Add this to create-admin.js after creating the admin user:
      const defaultCategory = await prisma.category.upsert({
          where: { slug: 'butun-mehsullar' },
          update: {},
          create: {
              name: 'Bütün məhsullar',
              description: 'Default kateqoriya - silinə bilməz',
              slug: 'butun-mehsullar',
              isActive: true,
              parentId: null
          }
      })
      console.log('Default category created:', defaultCategory)
    
    // Check if admin already exists
    const existingAdmin = await prisma.user.findUnique({
      where: { username: 'admin' }
    })
    
    if (existingAdmin) {
      console.log('Admin user already exists!')
      return
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash('admin123', 10)
    
    // Create admin user
    const admin = await prisma.user.create({
      data: {
        username: 'admin',
        password: hashedPassword,
        name: 'Admin User',
        email: 'admin@private.com',
        role: 'ADMIN',
        isActive: true,
        phoneNumbers: {
          create: [
            {
              number: '+994123456789'
            }
          ]
        }
      }
    })
    
    console.log('Admin user created successfully!')
    console.log('Username: admin')
    console.log('Password: admin123')
    console.log('Please change the password after first login!')
    
  } catch (error) {
    console.error('Error creating admin user:', error)
  } finally {
    await prisma.$disconnect()
  }
}

createAdmin()