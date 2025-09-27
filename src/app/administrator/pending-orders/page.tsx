'use client'
import { useEffect, useState, Suspense, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { AdminProtection } from '@/components/AdminProtection'

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import {
    CheckCircle,
    XCircle,
    Clock,
    User,
    Users,
    Phone,
    Package,
    ArrowLeft,
    LayoutDashboard,
    LogOut,
    Menu,
    X,
    PackageOpen,
    FolderTree,
    ListTodo,
    Store,
    ImageIcon
} from 'lucide-react'
import { CancellationDialog } from '@/components/ui/cancellation-dialog'

interface Order {
    id: string
    total: number
    status: string
    orderType: string
    createdAt: string
    user: {
        id: string
        username: string
        name?: string
        phoneNumbers: Array<{ number: string }>
    }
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

interface LoggedInUser {
    id: string
    username: string
    name?: string
    role: string
}

function PendingOrdersContent() {
    const [orders, setOrders] = useState<Order[]>([])
    const [loggedInUser, setLoggedInUser] = useState<LoggedInUser | null>(null)
    const [loading, setLoading] = useState(true)
    const [processingId, setProcessingId] = useState<string | null>(null)
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
    const [showCancelDialog, setShowCancelDialog] = useState(false)
    const [selectedOrderForCancel, setSelectedOrderForCancel] = useState<string | null>(null)
    const [newOrderNotification, setNewOrderNotification] = useState(false)
    const [lastOrderIds, setLastOrderIds] = useState<string[]>([])
    const audioRef = useRef<HTMLAudioElement | null>(null)
    const router = useRouter()

    // Navigation items
    const navigationItems = [
        { href: '/administrator', label: 'İdarə paneli', icon: LayoutDashboard },
        { href: '/administrator/pending-orders', label: 'Gözləyən Sifarişlər', icon: Clock },
        { href: '/administrator/orders', label: 'Bütün Sifarişlər', icon: PackageOpen },
        { href: '/administrator/products', label: 'Məhsullar', icon: Package },
        { href: '/administrator/categories', label: 'Kateqoriyalar', icon: FolderTree },
        { href: '/administrator/banners', label: 'Bannerlər', icon: ImageIcon },
        { href: '/administrator/users', label: 'İstifadəçilər', icon: User },
        { href: '/administrator/pending-users', label: 'Qeydiyyat gözləyənlər', icon: ListTodo },
        { href: '/marketplace', label: 'Mağazaya bax', icon: Store }
    ]

    useEffect(() => {
        fetchUser()
        // Initialize audio
        audioRef.current = new Audio('/sounds/notification.mp3')

        // Handle audio autoplay restrictions
        const unlockAudio = () => {
            if (audioRef.current) {
                audioRef.current.play().then(() => {
                    audioRef.current?.pause()
                    audioRef.current!.currentTime = 0
                }).catch(e => console.log('Audio unlock failed:', e))
            }
            document.removeEventListener('click', unlockAudio)
        }

        document.addEventListener('click', unlockAudio)
    }, [])

    useEffect(() => {
        if (orders.length > 0) {
            setLastOrderIds(orders.map(order => order.id))
        }
    }, [orders])

    useEffect(() => {
        let eventSource: EventSource | null = null

        const connectSSE = () => {
            eventSource = new EventSource('/api/admin/orders/updates')

            eventSource.onmessage = (event) => {
                try {
                    const updatedOrders = JSON.parse(event.data)
                    setOrders(updatedOrders)
                    setLoading(false)

                    // Extract current order IDs
                    const currentOrderIds = updatedOrders.map((order: Order) => order.id)

                    // Check if there are new orders
                    const newOrders = currentOrderIds.filter(id => !lastOrderIds.includes(id))

                    if (newOrders.length > 0) {
                        // Play notification sound
                        if (audioRef.current) {
                            audioRef.current.play().catch(e => console.error('Error playing sound:', e))
                        }

                        // Show visual notification
                        setNewOrderNotification(true)

                        // Hide notification after 3 seconds
                        setTimeout(() => setNewOrderNotification(false), 3000)
                    }

                    // Update the lastOrderIds
                    setLastOrderIds(currentOrderIds)
                } catch (error) {
                    console.error('Error parsing SSE data:', error)
                }
            }

            eventSource.onerror = () => {
                console.error('SSE connection error. Reconnecting...')
                if (eventSource) {
                    eventSource.close()
                }
                // Reconnect after a delay
                setTimeout(connectSSE, 3000)
            }
        }

        connectSSE()

        // Clean up on unmount
        return () => {
            if (eventSource) {
                eventSource.close()
            }
        }
    }, [lastOrderIds])

    const fetchUser = async () => {
        try {
            const res = await fetch('/api/auth/me')
            if (res.ok) {
                const userData = await res.json()
                if (userData.role !== 'ADMIN') {
                    router.push('/')
                    return
                }
                setLoggedInUser(userData)
            } else {
                router.push('/')
            }
        } catch (error) {
            console.error('Error fetching user:', error)
            router.push('/')
        }
    }

    const updateOrderStatus = async (orderId: string, status: string, cancellationReason?: string) => {
        try {
            setProcessingId(orderId)
            const body: any = { status }
            if (status === 'CANCELLED' && cancellationReason) {
                body.cancellationReason = cancellationReason
            }

            const response = await fetch(`/api/admin/orders/${orderId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            })
            if (response.ok) {
                // The SSE will update the orders, so we don't need to fetch again
                setShowCancelDialog(false)
                setSelectedOrderForCancel(null)
            }
        } catch (error) {
            console.error('Error updating order:', error)
        } finally {
            setProcessingId(null)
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

    return (
        <div className="min-h-screen bg-white">
            {/* New Order Notification */}
            {newOrderNotification && (
                <div className="fixed top-4 right-4 bg-green-500 text-white px-4 py-2 rounded-lg shadow-lg z-50 animate-pulse">
                    Yeni sifariş gəldi!
                </div>
            )}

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

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                {/* Search and Title Section - Responsive */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
                    <div className="w-full sm:w-auto">
                        <h1 className="text-2xl font-bold">Gözləyən Sifarişlər</h1>
                        <p className="text-gray-600 mt-1">
                            Gözləyən sifarişləri idarə edin. Sifarişləri qəbul edin və ya ləğv edin.
                        </p>
                    </div>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center py-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    </div>
                ) : orders.length === 0 ? (
                    <div className="text-center py-8 rounded-lg border border-gray-200">
                        <Clock className="h-10 w-10 text-gray-400 mx-auto mb-3" />
                        <h3 className="text-lg font-medium text-gray-900 mb-2">
                            Gözləyən sifariş yoxdur
                        </h3>
                        <p className="text-gray-500">
                            Yeni sifarişlər burda görünəcək
                        </p>
                    </div>
                ) : (
                    <div className="grid gap-4">
                        {orders.map((order) => (
                            <Card key={order.id} className="overflow-hidden transition-all duration-200 hover:shadow-md">
                                <CardHeader className="border-b pb-3">
                                    <div className="flex flex-col lg:flex-row justify-between items-start gap-3">
                                        <div className="space-y-2">
                                            <CardTitle className="text-lg text-gray-900">
                                                Sifariş #{order.id.slice(-8)}
                                            </CardTitle>
                                            <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
                                                <div className="flex items-center">
                                                    <User className="h-4 w-4 mr-1" />
                                                    {order.user.name || order.user.username}
                                                </div>
                                                <div className="flex items-center">
                                                    <Phone className="h-4 w-4 mr-1" />
                                                    {order.user.phoneNumbers[0]?.number || '-'}
                                                </div>
                                                <div>
                                                    {new Date(order.createdAt).toLocaleString('az-AZ')}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="text-right space-y-2">
                                            <div className="text-xl font-bold text-gray-900">
                                                Cəmi: {order.total.toFixed(2)}₼
                                            </div>
                                            <Badge variant="outline" className="bg-yellow-100 text-yellow-800">
                                                <Clock className="h-3 w-3 mr-1" />
                                                Gözləyir
                                            </Badge>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="p-4">
                                    <div className="space-y-3">
                                        <h4 className="font-medium text-gray-900 flex items-center">
                                            <Package className="h-4 w-4 mr-2" />
                                            Sifarişdəki məhsullar ({order.items.length}):
                                        </h4>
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
                                        <div className="flex flex-col sm:flex-row gap-2 pt-3">
                                            <Button
                                                onClick={() => updateOrderStatus(order.id, 'ACCEPTED')}
                                                disabled={processingId === order.id}
                                                className="flex-1 bg-green-600 hover:bg-green-700"
                                            >
                                                <CheckCircle className="h-4 w-4 mr-2" />
                                                Qəbul Et
                                            </Button>
                                            <Button
                                                variant="destructive"
                                                onClick={() => {
                                                    setSelectedOrderForCancel(order.id)
                                                    setShowCancelDialog(true)
                                                }}
                                                disabled={processingId === order.id}
                                                className="flex-1"
                                            >
                                                <XCircle className="h-4 w-4 mr-2" />
                                                Ləğv Et
                                            </Button>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}

                {/* Cancellation Dialog */}
                <CancellationDialog
                    open={showCancelDialog}
                    onOpenChange={setShowCancelDialog}
                    onConfirm={(reason) => updateOrderStatus(selectedOrderForCancel!, 'CANCELLED', reason)}
                    orderNumber={selectedOrderForCancel ? orders.find(o => o.id === selectedOrderForCancel)?.id.slice(-8) || '' : ''}
                    isLoading={processingId === selectedOrderForCancel}
                />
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

export default function PendingOrders() {
    return (
        <AdminProtection>
            <Suspense fallback={
                <div className="flex items-center justify-center min-h-screen">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
            }>
                <PendingOrdersContent />
            </Suspense>
        </AdminProtection>
    )
}