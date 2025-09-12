const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function createSampleData() {
  try {
    console.log('Creating sample data...')
    
    // Create sample categories
    const categories = await Promise.all([
      prisma.category.create({
        data: {
          name: 'Elektronika',
          slug: 'elektronika',
          description: 'Elektronik məhsullar'
        }
      }),
      prisma.category.create({
        data: {
          name: 'Geyim',
          slug: 'geyim',
          description: 'Geyim və aksessuarlar'
        }
      }),
      prisma.category.create({
        data: {
          name: 'Ev üçün',
          slug: 'ev-ucun',
          description: 'Ev və bağ üçün məhsullar'
        }
      })
    ])
    
    // Create subcategories
    const subcategories = await Promise.all([
      prisma.category.create({
        data: {
          name: 'Telefonlar',
          slug: 'telefonlar',
          description: 'Mobil telefonlar',
          parentId: categories[0].id
        }
      }),
      prisma.category.create({
        data: {
          name: 'Kompüterlər',
          slug: 'komputerler',
          description: 'Notbuk və komputerlər',
          parentId: categories[0].id
        }
      }),
      prisma.category.create({
        data: {
          name: 'Kişi Geyimi',
          slug: 'kisi-geyimi',
          description: 'Kişilər üçün geyim',
          parentId: categories[1].id
        }
      }),
      prisma.category.create({
        data: {
          name: 'Qadın Geyimi',
          slug: 'qadin-geyimi',
          description: 'Qadınlar üçün geyim',
          parentId: categories[1].id
        }
      })
    ])
    
    // Create sample products
    const products = await Promise.all([
      prisma.product.create({
        data: {
          name: 'iPhone 14 Pro',
          description: 'Ən yeni iPhone modeli',
          price: 999.99,
          stock: 10,
          categoryId: subcategories[0].id,
          sku: 'IPHONE14PRO',
          imageUrl: 'https://example.com/iphone14.jpg'
        }
      }),
      prisma.product.create({
        data: {
          name: 'Samsung Galaxy S23',
          description: 'Samsung flagship telefon',
          price: 899.99,
          stock: 15,
          categoryId: subcategories[0].id,
          sku: 'SAMSUNGS23',
          imageUrl: 'https://example.com/galaxys23.jpg'
        }
      }),
      prisma.product.create({
        data: {
          name: 'MacBook Pro 14"',
          description: 'Apple MacBook Pro',
          price: 1999.99,
          stock: 5,
          categoryId: subcategories[1].id,
          sku: 'MACBOOKPRO14',
          imageUrl: 'https://example.com/macbook.jpg'
        }
      }),
      prisma.product.create({
        data: {
          name: 'Dell XPS 13',
          description: 'Dell ultrabook',
          price: 1299.99,
          stock: 8,
          categoryId: subcategories[1].id,
          sku: 'DELLXPS13',
          imageUrl: 'https://example.com/dellxps.jpg'
        }
      }),
      prisma.product.create({
        data: {
          name: 'Kişi Köynəyi',
          description: 'Rəngarəng kişi köynəkləri',
          price: 29.99,
          stock: 50,
          categoryId: subcategories[2].id,
          sku: 'KISIKOYNEK',
          imageUrl: 'https://example.com/shirt.jpg'
        }
      }),
      prisma.product.create({
        data: {
          name: 'Qadın Bluzkası',
          description: 'Stil qadın bluzkası',
          price: 39.99,
          stock: 40,
          categoryId: subcategories[3].id,
          sku: 'QADINBLUZKA',
          imageUrl: 'https://example.com/blouse.jpg'
        }
      })
    ])
    
    // Create sample regular user
    const hashedPassword = await bcrypt.hash('user123', 10)
    const regularUser = await prisma.user.create({
      data: {
        username: 'user',
        password: hashedPassword,
        name: 'Regular User',
        email: 'user@example.com',
        role: 'USER',
        isActive: true,
        phoneNumbers: {
          create: [
            {
              number: '+994123456789'
            },
            {
              number: '+994987654321'
            }
          ]
        }
      }
    })
    
    console.log('Sample data created successfully!')
    console.log('Sample user credentials:')
    console.log('Username: user')
    console.log('Password: user123')
    console.log('')
    console.log('Admin credentials:')
    console.log('Username: admin')
    console.log('Password: admin123')
    
  } catch (error) {
    console.error('Error creating sample data:', error)
  } finally {
    await prisma.$disconnect()
  }
}

createSampleData()