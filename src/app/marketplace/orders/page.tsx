'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useCart } from '@/contexts/CartContext'
const ch = typeof window !== 'undefined' ? new BroadcastChannel('counts') : null
import {
    ArrowLeft,
    Package,
    MessageSquare,
    Clock,
    CheckCircle,
    Truck,
    XCircle,
    ShoppingCart,
    Heart,
    User,
    UserCog,
    LogOut,
    Search,
    Menu,
    X,
    Info,
    Target,
    PackageOpen,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight
} from 'lucide-react'
import { CartSidebar } from '@/components/cart/CartSidebar'
import { WishlistSidebar } from '@/components/cart/WishlistSidebar'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'

interface Order {
    id: string
    total: number
    status: string
    orderType: string
    createdAt: string
    items: Array<{
        id: string
        quantity: number
        price: number
        product: {
            id: string
            name: string
            imageUrl?: string
        }
    }>
}

interface User {
    id: string
    username: string
    name?: string
    email?: string
    role: string
}

export default function UserOrders() {
    const [orders, setOrders] = useState<Order[]>([])
    const [loading, setLoading] = useState(true)
    const [user, setUser] = useState<User | null>(null)
    const [userLoading, setUserLoading] = useState(true)
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1)
    const [itemsPerPage] = useState(32)

    const router = useRouter()
    const { cartCount, wishlistCount } = useCart()

    // Navigation items
    const navigationItems = [
        { href: '/marketplace', label: 'Məhsullar', icon: ShoppingCart },
        { href: '/marketplace/orders', label: 'Sifarişlərim', icon: PackageOpen },
        { href: '/marketplace/about', label: 'Haqqımızda', icon: Info },
        { href: '/marketplace/contact', label: 'Əlaqə', icon: Target },
    ]

    useEffect(() => {
        fetchUser()
        fetchOrders()
    }, [])

    const fetchUser = async () => {
        try {
            const response = await fetch('/api/auth/me')
            if (response.ok) {
                const data = await response.json()
                setUser(data)
            } else {
                router.push('/')
            }
        } catch (error) {
            console.error('Error fetching user:', error)
            router.push('/')
        } finally {
            setUserLoading(false)
        }
    }

    const fetchOrders = async () => {
        try {
            setLoading(true)
            const response = await fetch('/api/orders')
            if (response.ok) {
                const data = await response.json()
                setOrders(data)
                // Reset to first page when fetching new orders
                setCurrentPage(1)
            } else if (response.status === 401) {
                router.push('/')
            }
        } catch (error) {
            console.error('Error fetching orders:', error)
        } finally {
            setLoading(false)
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

    // Close mobile menu when clicking on a link
    const handleMobileNavClick = () => {
        setMobileMenuOpen(false)
    }

    // Pagination functions
    const paginate = (pageNumber: number) => {
        setCurrentPage(pageNumber)
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    const goToPreviousPage = () => {
        if (currentPage > 1) {
            setCurrentPage(prev => prev - 1)
            window.scrollTo({ top: 0, behavior: 'smooth' })
        }
    }

    const goToNextPage = () => {
        if (currentPage < totalPages) {
            setCurrentPage(prev => prev + 1)
            window.scrollTo({ top: 0, behavior: 'smooth' })
        }
    }

    const goToFirstPage = () => {
        setCurrentPage(1)
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    const goToLastPage = () => {
        setCurrentPage(totalPages)
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    // Calculate pagination values
    const indexOfLastItem = currentPage * itemsPerPage
    const indexOfFirstItem = indexOfLastItem - itemsPerPage
    const currentItems = orders.slice(indexOfFirstItem, indexOfLastItem)
    const totalPages = Math.ceil(orders.length / itemsPerPage)

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'PENDING':
                return <Badge variant="outline" className="text-yellow-600 bg-yellow-50"><Clock className="h-3 w-3 mr-1" />Gözləyir</Badge>
            case 'ACCEPTED':
                return <Badge variant="outline" className="text-green-600 bg-green-50"><CheckCircle className="h-3 w-3 mr-1" />Qəbul edildi</Badge>
            case 'SHIPPED':
                return <Badge variant="outline" className="text-blue-600 bg-blue-50"><Truck className="h-3 w-3 mr-1" />Göndərildi</Badge>
            case 'DELIVERED':
                return <Badge variant="outline" className="text-green-700 bg-green-50"><CheckCircle className="h-3 w-3 mr-1" />Çatdırıldı</Badge>
            case 'CANCELLED':
                return <Badge variant="outline" className="text-red-600 bg-red-50"><XCircle className="h-3 w-3 mr-1" />Ləğv edildi</Badge>
            default:
                return <Badge variant="outline">{status}</Badge>
        }
    }

    const getOrderTypeIcon = (orderType: string) => {
        return orderType === 'WHATSAPP' ? (
            <div className="flex items-center text-green-600 bg-green-50 px-2 py-1 rounded-md">
                <MessageSquare className="h-4 w-4 mr-1" />
                <span className="text-sm">WhatsApp</span>
            </div>
        ) : (
            <div className="flex items-center text-blue-600 bg-blue-50 px-2 py-1 rounded-md">
                <Package className="h-4 w-4 mr-1" />
                <span className="text-sm">Daxili</span>
            </div>
        )
    }

    if (userLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-white">
            {/* Header - unchanged as requested */}
            <header className="bg-white shadow-sm border-b relative z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-16">
                        {/* Logo */}
                        <div className="flex items-center">
                            <Link href="/marketplace" className="flex items-center text-gray-600 hover:text-gray-900">
                                <ArrowLeft className="h-5 w-5 mr-2" />
                            </Link>
                            <h1 className="text-2xl font-bold text-gray-900 ml-2">Private</h1>
                        </div>
                        {/* Desktop Navigation */}
                        <nav className="hidden lg:flex space-x-8">
                            {navigationItems.map((item) => (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={`font-medium transition-colors duration-200 ${item.href === '/marketplace/orders'
                                        ? 'text-blue-600 hover:text-blue-700'
                                        : 'text-gray-900 hover:text-blue-600'
                                        }`}
                                >
                                    {item.label}
                                </Link>
                            ))}
                        </nav>
                        {/* Right side */}
                        <div className="flex items-center space-x-4">
                            {/* Sepet Butonu */}
                            <CartSidebar>
                                <div className="relative">
                                    <Button variant="ghost" size="icon" className="relative">
                                        <ShoppingCart className="h-5 w-5" />
                                    </Button>
                                    {cartCount > 0 && (
                                        <div className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold animate-pulse">
                                            {cartCount > 99 ? '99+' : cartCount}
                                        </div>
                                    )}
                                </div>
                            </CartSidebar>
                            {/* İstək Siyahısı Butonu */}
                            <WishlistSidebar>
                                <div className="relative">
                                    <Button variant="ghost" size="icon" className="relative">
                                        <Heart className="h-5 w-5" />
                                    </Button>
                                    {wishlistCount > 0 && (
                                        <div className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold animate-pulse">
                                            {wishlistCount > 99 ? '99+' : wishlistCount}
                                        </div>
                                    )}
                                </div>
                            </WishlistSidebar>
                            {/* Profile dropdown */}
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm">
                                        <Avatar className="h-8 w-8">
                                            <AvatarFallback>
                                                {user?.name?.charAt(0) || user?.username?.charAt(0) || 'U'}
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
                                    {user?.role === 'ADMIN' && (
                                        <DropdownMenuItem asChild>
                                            <Link href="/administrator">
                                                <UserCog className="h-4 w-4 mr-2" />
                                                İdarə paneli
                                            </Link>
                                        </DropdownMenuItem>
                                    )}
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
                {/* Mobile Navigation Menu */}
                <div className={`lg:hidden transition-all duration-300 ease-in-out ${mobileMenuOpen
                    ? 'max-h-screen opacity-100 visible'
                    : 'max-h-0 opacity-0 invisible overflow-hidden'
                    }`}>
                    <div className="px-4 py-4 space-y-2 bg-white border-t border-gray-100 shadow-lg">
                        {navigationItems.map((item, index) => {
                            const IconComponent = item.icon
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={handleMobileNavClick}
                                    className={`flex items-center px-4 py-3 rounded-lg font-medium transition-all duration-200 transform hover:scale-105 ${item.href === '/marketplace/orders'
                                        ? 'text-blue-600 bg-blue-50 border border-blue-200'
                                        : 'text-gray-900 hover:text-blue-600 hover:bg-gray-50'
                                        }`}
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
            {/* Main Content */}
            <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                <div className="mb-4">
                    <h1 className="text-2xl font-bold text-gray-900">Sifarişlərim</h1>
                    <p className="text-gray-600 mt-1">Bütün sifarişlərinizin icmalı</p>
                    {orders.length > 0 && (
                        <div className="text-sm text-gray-500 mt-1">
                            {orders.length} sifariş • {itemsPerPage} səhifə başına
                        </div>
                    )}
                </div>
                {loading ? (
                    <div className="space-y-4">
                        {[1, 2, 3].map((item) => (
                            <Card key={item} className="overflow-hidden">
                                <CardHeader className="bg-white border-b">
                                    <div className="flex flex-col sm:flex-row justify-between items-start gap-2">
                                        <div className="space-y-2 flex-1">
                                            <Skeleton className="h-6 w-40" />
                                            <div className="flex flex-wrap gap-2">
                                                <Skeleton className="h-6 w-24" />
                                                <Skeleton className="h-6 w-20" />
                                                <Skeleton className="h-6 w-32" />
                                            </div>
                                        </div>
                                        <Skeleton className="h-6 w-24" />
                                    </div>
                                </CardHeader>
                                <CardContent className="p-4">
                                    <div className="space-y-3">
                                        <Skeleton className="h-5 w-32" />
                                        {[1, 2].map((product) => (
                                            <div key={product} className="flex items-center space-x-3 py-2">
                                                <Skeleton className="w-10 h-10 rounded-md" />
                                                <div className="flex-1 space-y-2">
                                                    <Skeleton className="h-4 w-full" />
                                                    <Skeleton className="h-4 w-3/4" />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                ) : orders.length === 0 ? (
                    <div className="text-center py-8 rounded-lg shadow-sm border border-gray-200">
                        <Package className="h-14 w-14 text-gray-400 mx-auto mb-3" />
                        <h3 className="text-lg font-medium text-gray-900 mb-2">
                            Hələ sifariş verməmisiniz
                        </h3>
                        <p className="text-gray-500 mb-4 max-w-md mx-auto">
                            Mağazada məhsullara baxın və ilk sifarişinizi verin
                        </p>
                        <Link href="/marketplace">
                            <Button className="bg-blue-600 hover:bg-blue-700">Mağazaya keç</Button>
                        </Link>
                    </div>
                ) : (
                    <>
                        <div className="space-y-4">
                            {currentItems.map((order) => (
                                <Card key={order.id} className="overflow-hidden transition-all duration-200 hover:shadow-md">
                                    <CardHeader className="bg-white border-b">
                                        <div className="flex flex-col sm:flex-row justify-between items-start gap-2">
                                            <div>
                                                <CardTitle className="text-lg text-gray-900">
                                                    Sifariş #{order.id.slice(-8)}
                                                </CardTitle>
                                                <div className="flex flex-wrap items-center gap-2 mt-2">
                                                    {getStatusBadge(order.status)}
                                                    {getOrderTypeIcon(order.orderType)}
                                                    <span className="text-sm text-gray-500 whitespace-nowrap">
                                                        {new Date(order.createdAt).toLocaleString('az-AZ')}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-xl font-bold text-gray-900 whitespace-nowrap">
                                                    {order.total.toFixed(2)}₼
                                                </div>
                                            </div>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="p-4">
                                        <div className="space-y-3">
                                            <h4 className="font-medium text-gray-900">Məhsullar:</h4>
                                            <div className="grid gap-2">
                                                {order.items.map((item) => (
                                                    <div key={item.id} className="flex items-center space-x-3 py-2 border-b last:border-b-0">
                                                        <div className="flex-shrink-0 w-10 h-10">
                                                            {item.product.imageUrl ? (
                                                                <img
                                                                    src={item.product.imageUrl}
                                                                    alt={item.product.name}
                                                                    className="w-full h-full object-cover rounded-md"
                                                                />
                                                            ) : (
                                                                <div className="w-full h-full bg-gray-100 rounded-md flex items-center justify-center">
                                                                    <Package className="h-4 w-4 text-gray-400" />
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <h5 className="font-medium text-gray-900">{item.product.name}</h5>
                                                            <p className="text-sm text-gray-600">
                                                                {item.quantity} ədəd × {item.price.toFixed(2)}₼ = {(item.quantity * item.price).toFixed(2)}₼
                                                            </p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>

                        {/* Pagination Controls */}
                        {totalPages > 1 && (
                            <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                                <div className="text-sm text-gray-600">
                                    Səhifə {currentPage} / {totalPages} •
                                    {orders.length} sifarişdən {(currentPage - 1) * itemsPerPage + 1}-
                                    {Math.min(currentPage * itemsPerPage, orders.length)} aralığı
                                </div>
                                <div className="flex items-center space-x-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={goToFirstPage}
                                        disabled={currentPage === 1}
                                        className="h-8 w-8 p-0"
                                    >
                                        <ChevronsLeft className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={goToPreviousPage}
                                        disabled={currentPage === 1}
                                        className="h-8 w-8 p-0"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </Button>

                                    {/* Page numbers */}
                                    <div className="hidden sm:flex space-x-1">
                                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                            let pageNum;
                                            if (totalPages <= 5) {
                                                pageNum = i + 1;
                                            } else if (currentPage <= 3) {
                                                pageNum = i + 1;
                                            } else if (currentPage >= totalPages - 2) {
                                                pageNum = totalPages - 4 + i;
                                            } else {
                                                pageNum = currentPage - 2 + i;
                                            }

                                            return (
                                                <Button
                                                    key={pageNum}
                                                    variant={currentPage === pageNum ? "default" : "outline"}
                                                    size="sm"
                                                    onClick={() => paginate(pageNum)}
                                                    className="h-8 w-8 p-0"
                                                >
                                                    {pageNum}
                                                </Button>
                                            );
                                        })}
                                    </div>

                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={goToNextPage}
                                        disabled={currentPage === totalPages}
                                        className="h-8 w-8 p-0"
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={goToLastPage}
                                        disabled={currentPage === totalPages}
                                        className="h-8 w-8 p-0"
                                    >
                                        <ChevronsRight className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        )}
                    </>
                )}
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
    )
}