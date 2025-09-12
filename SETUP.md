# Private E-commerce Website Setup

This is a complete private e-commerce website built with Next.js 15, TypeScript, Prisma, and MySQL.

## Features

### User Side
- **Login System**: Username and password authentication
- **Registration**: WhatsApp-based registration (redirects to WhatsApp)
- **Marketplace**: Product browsing with categories
- **Shopping Cart**: Add/remove products from cart
- **Wishlist**: Save favorite products
- **Responsive Design**: Works on all devices

### Admin Panel (/administrator)
- **Dashboard**: Overview of products, users, orders, and revenue
- **Products Management**: Create, edit, delete products
- **Categories Management**: Create categories and subcategories
- **Users Management**: Add, edit, delete users with multiple phone numbers
- **Marketplace View**: View the marketplace from user perspective

## Database Schema

The system includes the following models:
- **Users**: Authentication with username, password, phone numbers
- **Products**: E-commerce items with categories
- **Categories**: Hierarchical categories with parent-child relationships
- **Orders**: Purchase tracking
- **Cart Items**: Shopping cart functionality
- **Wishlist Items**: User wishlist functionality

## Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Database Configuration
The project is configured to use MySQL. Make sure your `.env` file contains:
```
DATABASE_URL="mysql://mxodvytv_test_user:2t9k51hP@109.70.148.68:3306/mxodvytv_test"
```

### 3. Generate Prisma Client
```bash
npm run db:generate
```

### 4. Push Database Schema
```bash
npm run db:push -- --accept-data-loss
```

### 5. Create Admin User
```bash
node create-admin.js
```
This will create an admin user with:
- Username: `admin`
- Password: `admin123`

### 6. Start Development Server
```bash
npm run dev
```

### 7. Access the Application
- **Main Site**: http://localhost:3000
- **Admin Panel**: http://localhost:3000/administrator

## Usage

### For Users
1. Visit the main site
2. Use the login section with your username and password
3. If you don't have an account, use the WhatsApp button in the register section
4. Browse products and add them to cart or wishlist

### For Admins
1. Go to /administrator
2. Login with admin credentials
3. Use the dashboard to manage:
   - Products (add, edit, delete)
   - Categories (create hierarchies)
   - Users (manage with multiple phone numbers)
   - View marketplace as user would see it

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user

### Products
- `GET /api/products` - Get all products
- `POST /api/products` - Create product (admin only)
- `PUT /api/admin/products/[id]` - Update product (admin only)
- `DELETE /api/admin/products/[id]` - Delete product (admin only)

### Categories
- `GET /api/admin/categories` - Get all categories
- `POST /api/admin/categories` - Create category (admin only)
- `PUT /api/admin/categories/[id]` - Update category (admin only)
- `DELETE /api/admin/categories/[id]` - Delete category (admin only)

### Users
- `GET /api/admin/users` - Get all users (admin only)
- `POST /api/admin/users` - Create user (admin only)
- `PUT /api/admin/users/[id]` - Update user (admin only)
- `DELETE /api/admin/users/[id]` - Delete user (admin only)

### Cart & Wishlist
- `GET /api/cart` - Get user cart
- `POST /api/cart/add` - Add item to cart
- `POST /api/wishlist/add` - Add item to wishlist

## Security Features

- Password hashing with bcrypt
- Token-based authentication
- Admin role protection
- Input validation
- SQL injection prevention with Prisma ORM

## Notes

- The system uses Azerbaijani language for the interface
- WhatsApp integration for registration (redirects to WhatsApp number)
- Responsive design with Tailwind CSS
- Built with shadcn/ui components
- MySQL database with Prisma ORM

## Support

If you encounter any issues or have questions, please check the console for error messages and ensure all dependencies are properly installed.