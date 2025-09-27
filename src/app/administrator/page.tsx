'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { AdminProtection } from '@/components/AdminProtection'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import {
    LayoutDashboard,
    Package,
    FolderTree,
    Users,
    ListTodo,
    Store,
    Clock,
    PackageOpen,
    LogOut,
    User,
    ShoppingCart,
    TrendingUp,
    Menu,
    X,
    Image as ImageIcon
} from 'lucide-react'

interface DashboardStats {
    totalProducts: number
    totalUsers: number
    totalPendingUsers: number
    totalPendingOrders: number // Added new field
}

interface User {
    id: string
    username: string
    name?: string
    email?: string
    role: string
}
interface LoggedInUser {
    id: string
    username: string
    name?: string
    role: string
}

export default function Administrator() {
    const [stats, setStats] = useState<DashboardStats>({
        totalProducts: 0,
        totalUsers: 0,
        totalPendingUsers: 0,
        totalPendingOrders: 0 // Added new field
    })
    const [user, setUser] = useState<User | null>(null)
    const [loading, setLoading] = useState(true)
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
    const [loggedInUser, setLoggedInUser] = useState<LoggedInUser | null>(null)
    const router = useRouter()

    const [cartCount, setCartCount] = useState(0)
    const [wishlistCount, setWishlistCount] = useState(0)

    // Add this useEffect to fetch counts
    useEffect(() => {
        if (user) {
            fetchCounts()
        }
    }, [user])

    const fetchCounts = async () => {
        try {
            const [cartResponse, wishlistResponse] = await Promise.all([
                fetch('/api/cart/count'),
                fetch('/api/wishlist/count')
            ])

            if (cartResponse.ok) {
                const cartData = await cartResponse.json()
                setCartCount(cartData.count || 0)
            }

            if (wishlistResponse.ok) {
                const wishlistData = await wishlistResponse.json()
                setWishlistCount(wishlistData.count || 0)
            }
        } catch (error) {
            console.error('Error fetching counts:', error)
        }
    }

    useEffect(() => {
        fetchDashboardData()
        fetchUser()
    }, [])

    const fetchDashboardData = async () => {
        try {
            const response = await fetch('/api/admin/dashboard')
            if (response.ok) {
                const data = await response.json()
                setStats(data)
            }

            // Fetch pending orders count
            const ordersResponse = await fetch('/api/admin/orders?status=PENDING')
            if (ordersResponse.ok) {
                const ordersData = await ordersResponse.json()
                setStats(prev => ({
                    ...prev,
                    totalPendingOrders: ordersData.length
                }))
            }
        } catch (error) {
            console.error('Error fetching dashboard data:', error)
        } finally {
            setLoading(false)
        }
    }

    const fetchUser = async () => {
        try {
            const response = await fetch('/api/auth/me')
            if (response.ok) {
                const data = await response.json()
                setUser(data.user)
            } else {
                router.push('/')
            }
        } catch (error) {
            console.error('Error fetching user:', error)
            router.push('/')
        }
    }

    const handleLogout = async () => {
        try {
            await fetch('/api/auth/logout', { method: 'POST' })
            router.push('/')
        } catch (error) {
            console.error('Error logging out:', error)
        }
    }

    // Functions to open dialogs on other pages
    const openNewProductDialog = () => {
        router.push('/administrator/products?dialog=new-product')
    }

    const openNewCategoryDialog = () => {
        router.push('/administrator/categories?dialog=new-category')
    }

    const openNewUserDialog = () => {
        router.push('/administrator/users?dialog=new-user')
    }

    // Close mobile menu when clicking on a link
    const handleMobileNavClick = () => {
        setMobileMenuOpen(false)
    }

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
            </div>
        )
    }

    return (
        <AdminProtection>
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <header className="bg-white shadow-sm border-b relative z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-16">
                        {/* Logo and Private Admin text */}
                        <div className="flex items-center">
                            <h1 className="text-2xl font-bold text-gray-900">Private Admin</h1>
                        </div>

                        {/* Desktop Navigation - Grouped as requested */}
                        <nav className="hidden lg:flex space-x-8">
                            {/* İdarəetmə dropdown */}
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" className="font-medium text-gray-900 hover:text-blue-600">
                                        İdarəetmə
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="center">
                                    <DropdownMenuItem asChild>
                                        <Link href="/administrator">
                                            <LayoutDashboard className="h-4 w-4 mr-2" />
                                            İdarə paneli
                                        </Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem asChild>
                                        <Link href="/administrator/products">
                                            <Package className="h-4 w-4 mr-2" />
                                            Məhsullar
                                        </Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem asChild>
                                        <Link href="/administrator/categories">
                                            <FolderTree className="h-4 w-4 mr-2" />
                                            Kateqoriyalar
                                        </Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem asChild>
                                        <Link href="/administrator/banners">
                                            <ImageIcon className="h-4 w-4 mr-2" />
                                            Bannerlər
                                        </Link>
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>

                            {/* Sifarişlər dropdown */}
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" className="font-medium text-gray-900 hover:text-blue-600">
                                        Sifarişlər
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="center">
                                    <DropdownMenuItem asChild>
                                        <Link href="/administrator/pending-orders">
                                            <Clock className="h-4 w-4 mr-2" />
                                            Gözləyən sifarişlər
                                        </Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem asChild>
                                        <Link href="/administrator/orders">
                                            <PackageOpen className="h-4 w-4 mr-2" />
                                            Bütün sifarişlər
                                        </Link>
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>

                            {/* İstifadəçilər dropdown */}
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" className="font-medium text-gray-900 hover:text-blue-600">
                                        İstifadəçilər
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="center">
                                    <DropdownMenuItem asChild>
                                        <Link href="/administrator/users">
                                            <Users className="h-4 w-4 mr-2" />
                                            Bütün istifadəçilər
                                        </Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem asChild>
                                        <Link href="/administrator/pending-users">
                                            <ListTodo className="h-4 w-4 mr-2" />
                                            Qeydiyyatda gözləyənlər
                                        </Link>
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>

                            {/* Mağazaya bax link */}
                            <Link
                                href="/marketplace"
                                className="font-medium text-gray-900 hover:text-blue-600 flex items-center"
                            >
                                <Store className="h-4 w-4 mr-1" />
                                Mağazaya bax
                            </Link>
                        </nav>

                        {/* Right side - Profile button */}
                        <div className="flex items-center space-x-4">
                            {/* Profile dropdown */}
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm">
                                        <Avatar className="h-8 w-8">
                                            <AvatarFallback>
                                                {loggedInUser?.name?.charAt(0) || loggedInUser?.username?.charAt(0) || 'A'}
                                            </AvatarFallback>
                                        </Avatar>
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem asChild>
                                        <Link href="/profile">
                                            <User className="h-4 w-4 mr-2" />
                                            Profil
                                        </Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={handleLogout}>
                                        <LogOut className="h-4 w-4 mr-2" />
                                        Çıxış
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>

                            {/* Mobile menu button */}
                            <Button
                                variant="ghost"
                                size="sm"
                                className="lg:hidden"
                                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                                aria-expanded={mobileMenuOpen}
                                aria-label="Toggle menu"
                            >
                                {mobileMenuOpen ? (
                                    <X className="h-6 w-6 transition-transform duration-200" />
                                ) : (
                                    <Menu className="h-6 w-6 transition-transform duration-200" />
                                )}
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Mobile Navigation Menu - Updated to match the new structure */}
                <div className={`lg:hidden transition-all duration-300 ease-in-out ${mobileMenuOpen
                    ? 'max-h-screen opacity-100 visible'
                    : 'max-h-0 opacity-0 invisible overflow-hidden'
                    }`}>
                    <div className="px-4 py-4 space-y-2 bg-white border-t border-gray-100 shadow-lg">
                        {/* Mobile menu items organized by category */}
                        <div className="px-3 py-2 text-sm font-semibold text-gray-500">İdarəetmə</div>
                        {[
                            { href: '/administrator', label: 'İdarə paneli', icon: LayoutDashboard },
                            { href: '/administrator/products', label: 'Məhsullar', icon: Package },
                            { href: '/administrator/categories', label: 'Kateqoriyalar', icon: FolderTree },
                            { href: '/administrator/banners', label: 'Bannerlər', icon: ImageIcon },
                        ].map((item, index) => {
                            const IconComponent = item.icon
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={handleMobileNavClick}
                                    className="flex items-center px-6 py-3 rounded-lg font-medium text-gray-900 hover:text-blue-600 hover:bg-gray-50 ml-3"
                                    style={{
                                        animationDelay: `${index * 50}ms`,
                                        animation: mobileMenuOpen ? 'slideInFromRight 0.3s ease-out forwards' : 'none'
                                    }}
                                >
                                    <IconComponent className="h-5 w-5 mr-3" />
                                    {item.label}
                                </Link>
                            )
                        })}

                        <div className="px-3 py-2 text-sm font-semibold text-gray-500">Sifarişlər</div>
                        {[
                            { href: '/administrator/pending-orders', label: 'Gözləyən sifarişlər', icon: Clock },
                            { href: '/administrator/orders', label: 'Bütün sifarişlər', icon: PackageOpen },
                        ].map((item, index) => {
                            const IconComponent = item.icon
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={handleMobileNavClick}
                                    className="flex items-center px-6 py-3 rounded-lg font-medium text-gray-900 hover:text-blue-600 hover:bg-gray-50 ml-3"
                                    style={{
                                        animationDelay: `${index * 50}ms`,
                                        animation: mobileMenuOpen ? 'slideInFromRight 0.3s ease-out forwards' : 'none'
                                    }}
                                >
                                    <IconComponent className="h-5 w-5 mr-3" />
                                    {item.label}
                                </Link>
                            )
                        })}

                        <div className="px-3 py-2 text-sm font-semibold text-gray-500">İstifadəçilər</div>
                        {[
                            { href: '/administrator/users', label: 'Bütün istifadəçilər', icon: Users },
                            { href: '/administrator/pending-users', label: 'Qeydiyyatda gözləyənlər', icon: ListTodo },
                        ].map((item, index) => {
                            const IconComponent = item.icon
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={handleMobileNavClick}
                                    className="flex items-center px-6 py-3 rounded-lg font-medium text-gray-900 hover:text-blue-600 hover:bg-gray-50 ml-3"
                                    style={{
                                        animationDelay: `${index * 50}ms`,
                                        animation: mobileMenuOpen ? 'slideInFromRight 0.3s ease-out forwards' : 'none'
                                    }}
                                >
                                    <IconComponent className="h-5 w-5 mr-3" />
                                    {item.label}
                                </Link>
                            )
                        })}

                        <div className="border-t border-gray-200 my-2"></div>

                        <Link
                            href="/marketplace"
                            onClick={handleMobileNavClick}
                            className="flex items-center px-6 py-3 rounded-lg font-medium text-gray-900 hover:text-blue-600 hover:bg-gray-50"
                        >
                            <Store className="h-5 w-5 mr-3" />
                            Mağazaya bax
                        </Link>
                    </div>
                </div>
            </header>

            {/* Backdrop overlay for mobile menu */}
            {mobileMenuOpen && (
                <div
                    className="fixed inset-0 bg-black bg-opacity-20 z-40 lg:hidden transition-opacity duration-300"
                    onClick={() => setMobileMenuOpen(false)}
                />
            )}

            {/* Main content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="mb-8">
                    <h2 className="text-3xl font-bold text-gray-900 mb-2">İdarə paneli</h2>
                    <p className="text-gray-600">Salam, {user?.name || user?.username}! Sistemin cari vəziyyəti.</p>
                </div>

                {/* Stats grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    <Card className="hover:shadow-lg transition-shadow duration-200">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Ümumi Məhsullar</CardTitle>
                            <Package className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.totalProducts}</div>
                        </CardContent>
                    </Card>
                    <Card className="hover:shadow-lg transition-shadow duration-200">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Ümumi İstifadəçilər</CardTitle>
                            <Users className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.totalUsers}</div>
                        </CardContent>
                    </Card>
                    <Card className="hover:shadow-lg transition-shadow duration-200">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Ümumi qeydiyyat gözləyənlər</CardTitle>
                            <ListTodo className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.totalPendingUsers}</div>
                        </CardContent>
                    </Card>
                    <Card className="hover:shadow-lg transition-shadow duration-200">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Gözləyən Sifarişlər</CardTitle>
                            <Clock className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.totalPendingOrders}</div>
                        </CardContent>
                    </Card>
                </div>

                {/* Quick actions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    <Card
                        className="hover:shadow-lg transition-all duration-200 cursor-pointer transform hover:scale-105"
                        onClick={openNewProductDialog}
                    >
                        <CardHeader>
                            <CardTitle className="flex items-center">
                                <Package className="h-5 w-5 mr-2" />
                                Yeni Məhsul
                            </CardTitle>
                            <CardDescription>
                                Yeni məhsul əlavə edin
                            </CardDescription>
                        </CardHeader>
                    </Card>

                    <Card
                        className="hover:shadow-lg transition-all duration-200 cursor-pointer transform hover:scale-105"
                        onClick={openNewCategoryDialog}
                    >
                        <CardHeader>
                            <CardTitle className="flex items-center">
                                <FolderTree className="h-5 w-5 mr-2" />
                                Yeni Kateqoriya
                            </CardTitle>
                            <CardDescription>
                                Yeni kateqoriya yaradın
                            </CardDescription>
                        </CardHeader>
                    </Card>

                    <Card
                        className="hover:shadow-lg transition-all duration-200 cursor-pointer transform hover:scale-105"
                        onClick={openNewUserDialog}
                    >
                        <CardHeader>
                            <CardTitle className="flex items-center">
                                <Users className="h-5 w-5 mr-2" />
                                Yeni İstifadəçi
                            </CardTitle>
                            <CardDescription>
                                Yeni istifadəçi əlavə edin
                            </CardDescription>
                        </CardHeader>
                    </Card>

                    <Card
                        className="hover:shadow-lg transition-all duration-200 cursor-pointer transform hover:scale-105"
                        onClick={() => router.push('/marketplace')}
                    >
                        <CardHeader>
                            <CardTitle className="flex items-center">
                                <Store className="h-5 w-5 mr-2" />
                                Mağazaya Bax
                            </CardTitle>
                            <CardDescription>
                                İstifadəçi baxımından mağazaya baxın
                            </CardDescription>
                        </CardHeader>
                    </Card>
                </div>
            </main>

            <style jsx>{`
        @keyframes slideInFromRight {
          from {
            opacity: 0;
            transform: translateX(20px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
      `}</style>
            </div>
      </AdminProtection>
    )
}