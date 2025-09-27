'use client'
import { useEffect, useState, Suspense } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CancellationDialog } from '@/components/ui/cancellation-dialog'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { AdminProtection } from '@/components/AdminProtection'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuCheckboxItem,
    DropdownMenuSeparator
} from '@/components/ui/dropdown-menu'
import {
    ArrowLeft,
    Package,
    MessageSquare,
    Clock,
    CheckCircle,
    Truck,
    XCircle,
    User,
    Users,
    Phone,
    Search,
    Filter,
    LayoutDashboard,
    LogOut,
    Calendar,
    Menu,
    X,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    PackageOpen,
    FolderTree,
    ListTodo,
    Store,
    ImageIcon
} from 'lucide-react'

interface Order {
  id: string
  total: number
  status: string
  orderType: string
  createdAt: string
  approvedAt?: string
  cancelledAt?: string
  cancellationReason?: string
  cancelledBy?: {
    id: string
    username: string
    name?: string
  }
  user: {
    id: string
    username: string
    name?: string
    phoneNumbers: Array<{ number: string }>
  }
  approvedBy?: {
    id: string
    username: string
    name?: string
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

function OrdersContent() {
    const [orders, setOrders] = useState<Order[]>([])
    const [filteredOrders, setFilteredOrders] = useState<Order[]>([])
    const [loggedInUser, setLoggedInUser] = useState<LoggedInUser | null>(null)
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [statusFilter, setStatusFilter] = useState<string[]>([])
    const [typeFilter, setTypeFilter] = useState<string[]>([])
    const [showCancelDialog, setShowCancelDialog] = useState(false)
    const [selectedOrderForCancel, setSelectedOrderForCancel] = useState<string | null>(null)
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1)
    const [itemsPerPage] = useState(32)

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
        fetchOrders()
    }, [])

    useEffect(() => {
        filterOrders()
        // Reset to page 1 when filters change
        setCurrentPage(1)
    }, [orders, searchTerm, statusFilter, typeFilter])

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

    const fetchOrders = async () => {
        try {
            setLoading(true)
            const response = await fetch('/api/admin/orders')
            if (response.ok) {
                const data = await response.json()
                setOrders(data)
            }
        } catch (error) {
            console.error('Error fetching orders:', error)
        } finally {
            setLoading(false)
        }
    }

    const filterOrders = () => {
        let filtered = orders

        // Search filter
        if (searchTerm.trim()) {
            const search = searchTerm.toLowerCase()
            filtered = filtered.filter(order =>
                order.id.toLowerCase().includes(search) ||
                order.user.name?.toLowerCase().includes(search) ||
                order.user.username.toLowerCase().includes(search) ||
                order.user.phoneNumbers.some(p => p.number.includes(search))
            )
        }

        // Status filter
        if (statusFilter.length > 0) {
            filtered = filtered.filter(order => statusFilter.includes(order.status))
        }

        // Type filter
        if (typeFilter.length > 0) {
            filtered = filtered.filter(order => typeFilter.includes(order.orderType))
        }

        setFilteredOrders(filtered)
    }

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
            <Badge variant="outline" className="text-green-600 bg-green-100">
                <MessageSquare className="h-3 w-3 mr-1" />
                WhatsApp
            </Badge>
        ) : (
            <Badge variant="outline" className="text-blue-600 bg-blue-100">
                <Package className="h-3 w-3 mr-1" />
                Daxili
            </Badge>
        )
    }

    const handleLogout = async () => {
        try {
            await fetch('/api/auth/logout', { method: 'POST' })
            router.push('/')
        } catch (error) {
            console.error('Error logging out:', error)
        }
    }

    const cancelOrder = async (orderId: string, cancellationReason: string) => {
        try {
            const response = await fetch(`/api/admin/orders/${orderId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    status: 'CANCELLED',
                    cancellationReason
                })
            })
            if (response.ok) {
                await fetchOrders()
                setShowCancelDialog(false)
                setSelectedOrderForCancel(null)
            }
        } catch (error) {
            console.error('Error cancelling order:', error)
        }
    }

    const toggleStatusFilter = (status: string) => {
        setStatusFilter(prev =>
            prev.includes(status)
                ? prev.filter(s => s !== status)
                : [...prev, status]
        )
    }

    const toggleTypeFilter = (type: string) => {
        setTypeFilter(prev =>
            prev.includes(type)
                ? prev.filter(t => t !== type)
                : [...prev, type]
        )
    }

    // Pagination functions
    const indexOfLastItem = currentPage * itemsPerPage
    const indexOfFirstItem = indexOfLastItem - itemsPerPage
    const currentItems = filteredOrders.slice(indexOfFirstItem, indexOfLastItem)
    const totalPages = Math.ceil(filteredOrders.length / itemsPerPage)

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

    // Close mobile menu when clicking on a link
    const handleMobileNavClick = () => {
        setMobileMenuOpen(false)
    }

    return (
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
                {/* Search and Title Section - Responsive */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                    <div className="w-full sm:w-auto">
                        <h1 className="text-2xl font-bold">Bütün Sifarişlər</h1>
                        <p className="text-gray-600 mt-1">
                            Bütün sifarişləri idarə edin. Statusları yoxlayın və sifariş məlumatlarını görün.
                        </p>
                    </div>
                    <div className="text-sm text-gray-600">
                        {filteredOrders.length > 0 ? (
                            <>
                                {filteredOrders.length} sifarişdən {(currentPage - 1) * itemsPerPage + 1}-
                                {Math.min(currentPage * itemsPerPage, filteredOrders.length)} aralığı göstərilir
                            </>
                        ) : 'Sifariş yoxdur'}
                    </div>
                </div>
                {/* Filters */}
                <div className="bg-white p-4 rounded-lg shadow-sm border mb-6">
                    <div className="flex flex-col sm:flex-row gap-3">
                        <div className="flex-1">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <Input
                                    placeholder="Sifariş ID, müştəri adı və ya telefon axtar..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="pl-10"
                                />
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" size="sm">
                                        <Filter className="h-4 w-4 mr-2" />
                                        Status ({statusFilter.length})
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent>
                                    <DropdownMenuCheckboxItem
                                        checked={statusFilter.includes('PENDING')}
                                        onCheckedChange={() => toggleStatusFilter('PENDING')}
                                    >
                                        Gözləyir
                                    </DropdownMenuCheckboxItem>
                                    <DropdownMenuCheckboxItem
                                        checked={statusFilter.includes('ACCEPTED')}
                                        onCheckedChange={() => toggleStatusFilter('ACCEPTED')}
                                    >
                                        Qəbul edildi
                                    </DropdownMenuCheckboxItem>
                                    <DropdownMenuCheckboxItem
                                        checked={statusFilter.includes('SHIPPED')}
                                        onCheckedChange={() => toggleStatusFilter('SHIPPED')}
                                    >
                                        Göndərildi
                                    </DropdownMenuCheckboxItem>
                                    <DropdownMenuCheckboxItem
                                        checked={statusFilter.includes('DELIVERED')}
                                        onCheckedChange={() => toggleStatusFilter('DELIVERED')}
                                    >
                                        Çatdırıldı
                                    </DropdownMenuCheckboxItem>
                                    <DropdownMenuCheckboxItem
                                        checked={statusFilter.includes('CANCELLED')}
                                        onCheckedChange={() => toggleStatusFilter('CANCELLED')}
                                    >
                                        Ləğv edildi
                                    </DropdownMenuCheckboxItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" size="sm">
                                        <Package className="h-4 w-4 mr-2" />
                                        Növ ({typeFilter.length})
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent>
                                    <DropdownMenuCheckboxItem
                                        checked={typeFilter.includes('INTERNAL')}
                                        onCheckedChange={() => toggleTypeFilter('INTERNAL')}
                                    >
                                        Daxili
                                    </DropdownMenuCheckboxItem>
                                    <DropdownMenuCheckboxItem
                                        checked={typeFilter.includes('WHATSAPP')}
                                        onCheckedChange={() => toggleTypeFilter('WHATSAPP')}
                                    >
                                        WhatsApp
                                    </DropdownMenuCheckboxItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </div>
                </div>
                {/* Orders List */}
                {loading ? (
                    <div className="flex items-center justify-center py-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    </div>
                ) : filteredOrders.length === 0 ? (
                    <div className="text-center py-8 rounded-lg border border-gray-200">
                        <Package className="h-10 w-10 text-gray-400 mx-auto mb-3" />
                        <h3 className="text-lg font-medium text-gray-900 mb-2">
                            Sifariş tapılmadı
                        </h3>
                        <p className="text-gray-500">
                            Axtarış kriteriyalarınıza uyğun sifariş yoxdur
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="grid gap-4">
                            {currentItems.map((order) => (
                                <Card key={order.id} className="overflow-hidden transition-all duration-200 hover:shadow-md">
                                    <CardHeader className="bg-white border-b pb-3">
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
                                                    <div className="flex items-center">
                                                        <Calendar className="h-4 w-4 mr-1" />
                                                        {new Date(order.createdAt).toLocaleString('az-AZ')}
                                                    </div>
                                                </div>
                                                {/* ADD APPROVAL INFO */}
                                                {order.approvedBy && order.approvedAt && (
                                                    <div className="mt-2 p-2 bg-green-50 rounded-md">
                                                        <div className="text-sm text-green-800">
                                                            <strong>Sifarişi kim qəbul edib:</strong> {order.approvedBy.name || order.approvedBy.username}
                                                        </div>
                                                        <div className="text-xs text-green-600">
                                                            {new Date(order.approvedAt).toLocaleString('az-AZ')}
                                                        </div>
                                                    </div>
                                                )}
                                                {order.cancellationReason && (
                                                    <div className="mt-2 p-2 bg-red-50 rounded text-sm">
                                                        <p className="font-medium text-red-800">Ləğv səbəbi:</p>
                                                        <p className="text-red-700">{order.cancellationReason}</p>
                                                        {order.cancelledBy && (
                                                            <p className="text-red-600 text-xs mt-1">
                                                                Ləğv edən: {order.cancelledBy.name || order.cancelledBy.username}
                                                                {order.cancelledAt && ` - ${new Date(order.cancelledAt).toLocaleString('az-AZ')}`}
                                                            </p>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="text-right space-y-2">
                                                <div className="text-xl font-bold text-gray-900">
                                                    {order.total.toFixed(2)}₼
                                                </div>
                                                <div className="flex flex-wrap gap-2 justify-end">
                                                    {getStatusBadge(order.status)}
                                                    {getOrderTypeIcon(order.orderType)}
                                                </div>
                                                {order.status === 'ACCEPTED' && (
                                                    <Button
                                                        variant="destructive"
                                                        size="sm"
                                                        onClick={() => {
                                                            setSelectedOrderForCancel(order.id)
                                                            setShowCancelDialog(true)
                                                        }}
                                                    >
                                                        <XCircle className="h-4 w-4 mr-1" />
                                                        Ləğv et
                                                    </Button>
                                                )}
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
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                                <div className="text-sm text-gray-600">
                                    Səhifə {currentPage} / {totalPages} •
                                    {filteredOrders.length} sifarişdən {(currentPage - 1) * itemsPerPage + 1}-
                                    {Math.min(currentPage * itemsPerPage, filteredOrders.length)} aralığı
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
                <CancellationDialog
                    open={showCancelDialog}
                    onOpenChange={setShowCancelDialog}
                    onConfirm={(reason) => cancelOrder(selectedOrderForCancel!, reason)}
                    orderNumber={selectedOrderForCancel ? orders.find(o => o.id === selectedOrderForCancel)?.id.slice(-8) || '' : ''}
                    isLoading={false}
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

export default function AdminOrders() {
    return (
        <AdminProtection>
        <Suspense fallback={
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
        }>
            <OrdersContent />
        </Suspense>
        </AdminProtection>
    )
}