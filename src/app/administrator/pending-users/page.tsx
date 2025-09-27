'use client'
import { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { AdminProtection } from '@/components/AdminProtection'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
    DropdownMenuCheckboxItem,
    DropdownMenuSeparator,
    DropdownMenuSub,
    DropdownMenuSubContent,
    DropdownMenuSubTrigger,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem
} from '@/components/ui/dropdown-menu'
import {
    ArrowLeft,
    Search,
    User,
    Users,
    LogOut,
    CheckCircle,
    XCircle,
    Loader2,
    Clock,
    PackageOpen,
    LayoutDashboard,
    Package,
    FolderTree,
    ListTodo,
    Store,
    ImageIcon,
    Menu,
    X,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    Filter,
    ArrowUpDown
} from 'lucide-react'

interface PendingUser {
    id: string
    name: string
    surname: string
    username: string
    mobileNumber: string
    status: string
    createdAt: string
}

interface LoggedInUser {
    id: string
    username: string
    name?: string
    email?: string
    role: string
}

// Rename the main component to avoid duplicate exports
function PendingUsersContent() {
    const [pendingUsers, setPendingUsers] = useState<PendingUser[]>([])
    const [loggedInUser, setLoggedInUser] = useState<LoggedInUser | null>(null)
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [processingAction, setProcessingAction] = useState<string | null>(null)
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
    const [currentPage, setCurrentPage] = useState(1)
    const [usersPerPage] = useState(32)
    // Filter states
    const [selectedStatus, setSelectedStatus] = useState<string | null>(null)
    const [filterMenuOpen, setFilterMenuOpen] = useState(false)
    // Sort state
    const [sortOption, setSortOption] = useState<string>('default')
    // Sort options
    const sortOptions = [
        { value: 'default', label: 'Sıralama' },
        { value: 'name-asc', label: 'Ad (A-Z)' },
        { value: 'name-desc', label: 'Ad (Z-A)' },
        { value: 'newest', label: 'Ən Yenilər' },
        { value: 'oldest', label: 'Ən Köhnələr' }
    ]
    const router = useRouter()
    const searchParams = useSearchParams()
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
        fetchPendingUsers()
        fetchLoggedInUser()
    }, [])

    const fetchPendingUsers = async () => {
        try {
            const response = await fetch('/api/admin/pending-users')
            if (response.ok) {
                const data = await response.json()
                setPendingUsers(data)
            }
        } catch (error) {
            console.error('Error:', error)
        } finally {
            setLoading(false)
        }
    }

    const fetchLoggedInUser = async () => {
        try {
            const response = await fetch('/api/auth/me')
            if (response.ok) {
                const data = await response.json()
                setLoggedInUser(data.user)
            }
        } catch (error) {
            console.error('Error fetching user:', error)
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

    const handleAction = async (id: string, action: 'approve' | 'reject') => {
        setProcessingAction(`${id}-${action}`)
        try {
            const response = await fetch(`/api/admin/pending-users/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action })
            })
            if (response.ok) {
                await fetchPendingUsers()
                alert(action === 'approve' ? 'İstifadəçi təsdiqləndi' : 'İstifadəçi rədd edildi')
            }
        } catch (error) {
            console.error('Error:', error)
        } finally {
            setProcessingAction(null)
        }
    }

    // Close mobile menu when clicking on a link
    const handleMobileNavClick = () => {
        setMobileMenuOpen(false)
    }

    // Reset filters
    const resetFilters = () => {
        setSelectedStatus(null)
    }

    // Apply filters and sorting
    const filteredAndSortedUsers = () => {
        let result = [...pendingUsers]
        // Apply search filter
        if (searchTerm) {
            result = result.filter(user =>
                user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                user.surname.toLowerCase().includes(searchTerm.toLowerCase()) ||
                user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
                user.mobileNumber.includes(searchTerm)
            )
        }
        // Apply status filter
        if (selectedStatus) {
            result = result.filter(user => user.status === selectedStatus)
        }
        // Apply sorting
        switch (sortOption) {
            case 'name-asc':
                result.sort((a, b) => {
                    const nameA = `${a.name} ${a.surname}`.toLowerCase()
                    const nameB = `${b.name} ${b.surname}`.toLowerCase()
                    return nameA.localeCompare(nameB)
                })
                break
            case 'name-desc':
                result.sort((a, b) => {
                    const nameA = `${a.name} ${a.surname}`.toLowerCase()
                    const nameB = `${b.name} ${b.surname}`.toLowerCase()
                    return nameB.localeCompare(nameA)
                })
                break
            case 'newest':
                result.sort((a, b) => {
                    const dateA = new Date(a.createdAt).getTime()
                    const dateB = new Date(b.createdAt).getTime()
                    return dateB - dateA
                })
                break
            case 'oldest':
                result.sort((a, b) => {
                    const dateA = new Date(a.createdAt).getTime()
                    const dateB = new Date(b.createdAt).getTime()
                    return dateA - dateB
                })
                break
            default:
                // No sorting
                break
        }
        return result
    }

    // Check if any filter is active
    const isFilterActive = selectedStatus

    // Pagination logic
    const filteredUsers = filteredAndSortedUsers()
    const indexOfLastUser = currentPage * usersPerPage
    const indexOfFirstUser = indexOfLastUser - usersPerPage
    const currentUsers = filteredUsers.slice(indexOfFirstUser, indexOfLastUser)
    const totalPages = Math.ceil(filteredUsers.length / usersPerPage)

    const paginate = (pageNumber: number) => {
        if (pageNumber > 0 && pageNumber <= totalPages) {
            setCurrentPage(pageNumber)
            window.scrollTo({ top: 0, behavior: 'smooth' })
        }
    }

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
            </div>
        )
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
                        <h1 className="text-2xl font-bold">Qeydiyyat Gözləyən İstifadəçilər</h1>
                        <p className="text-gray-600 mt-1">
                            Yeni qeydiyyatdan keçmiş istifadəçiləri idarə edin. İstifadəçiləri təsdiqləyin və ya rədd edin.
                        </p>
                    </div>
                    {/* Search Input */}
                    <div className="relative w-full sm:w-64">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                        <Input
                            type="text"
                            placeholder="İstifadəçiləri axtarın..."
                            className="w-full pl-10"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>
                {/* Filters and Sort */}
                <div className="flex flex-wrap gap-3 mb-6">
                    {/* Filter Dropdown */}
                    <DropdownMenu open={filterMenuOpen} onOpenChange={setFilterMenuOpen}>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" className="flex items-center">
                                <Filter className="h-4 w-4 mr-2" />
                                Filterlər
                                {isFilterActive && (
                                    <span className="ml-2 bg-blue-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                                        !
                                    </span>
                                )}
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="w-56">
                            <DropdownMenuLabel>Filterlər</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            {/* Status Filter */}
                            <DropdownMenuSub>
                                <DropdownMenuSubTrigger>
                                    <span>Status</span>
                                </DropdownMenuSubTrigger>
                                <DropdownMenuSubContent>
                                    <DropdownMenuItem onClick={() => setSelectedStatus(null)}>
                                        Bütün statuslar
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => setSelectedStatus('PENDING')}>
                                        Gözləyir
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => setSelectedStatus('APPROVED')}>
                                        Təsdiqləndi
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => setSelectedStatus('REJECTED')}>
                                        Rədd edildi
                                    </DropdownMenuItem>
                                </DropdownMenuSubContent>
                            </DropdownMenuSub>
                            <DropdownMenuSeparator />
                            {/* Reset Filters */}
                            <DropdownMenuItem onClick={resetFilters} disabled={!isFilterActive}>
                                Filterləri sıfırla
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                    {/* Sort Dropdown */}
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" className="flex items-center">
                                <ArrowUpDown className="h-4 w-4 mr-2" />
                                Sırala
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="w-56">
                            <DropdownMenuRadioGroup value={sortOption} onValueChange={setSortOption}>
                                {sortOptions.map((option) => (
                                    <DropdownMenuRadioItem key={option.value} value={option.value}>
                                        {option.label}
                                    </DropdownMenuRadioItem>
                                ))}
                            </DropdownMenuRadioGroup>
                        </DropdownMenuContent>
                    </DropdownMenu>
                    {/* Active Filters Display */}
                    {isFilterActive && (
                        <div className="flex flex-wrap gap-2">
                            {selectedStatus && (
                                <Badge variant="secondary" className="flex items-center">
                                    Status: {
                                        selectedStatus === 'PENDING' ? 'Gözləyir' :
                                            selectedStatus === 'APPROVED' ? 'Təsdiqləndi' : 'Rədd edildi'
                                    }
                                    <button
                                        className="ml-1 text-gray-500 hover:text-gray-700"
                                        onClick={() => setSelectedStatus(null)}
                                    >
                                        ×
                                    </button>
                                </Badge>
                            )}
                        </div>
                    )}
                </div>
                {/* Users Grid */}
                {currentUsers.length === 0 ? (
                    <div className="text-center py-12">
                        <div className="bg-gray-100 rounded-full p-4 inline-flex items-center justify-center mb-4">
                            <User className="h-12 w-12 text-gray-400" />
                        </div>
                        <p className="text-gray-500">
                            {searchTerm || isFilterActive ? 'Axtarış nəticəsi tapılmadı' : 'Hazırda heç bir gözləyən istifadəçi yoxdur'}
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                            {currentUsers.map((user) => (
                                <Card key={user.id} className="hover:shadow-lg transition-shadow">
                                    <CardHeader>
                                        <div className="flex items-center justify-between">
                                            <CardTitle className="text-lg">{user.name} {user.surname}</CardTitle>
                                            <Badge variant={
                                                user.status === 'PENDING' ? 'default' :
                                                    user.status === 'APPROVED' ? 'default' : 'destructive'
                                            }>
                                                {user.status === 'PENDING' ? 'Gözləyir' :
                                                    user.status === 'APPROVED' ? 'Təsdiqləndi' : 'Rədd edildi'}
                                            </Badge>
                                        </div>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="space-y-3">
                                            <div className="flex items-center text-sm text-gray-600">
                                                <span className="font-medium mr-2">İstifadəçi adı:</span>
                                                {user.username}
                                            </div>
                                            <div className="flex items-center text-sm text-gray-600">
                                                <span className="font-medium mr-2">Telefon:</span>
                                                {user.mobileNumber}
                                            </div>
                                            <div className="flex items-center text-sm text-gray-600">
                                                <span className="font-medium mr-2">Tarix:</span>
                                                {new Date(user.createdAt).toLocaleDateString('az-AZ')}
                                            </div>
                                        </div>
                                        {user.status === 'PENDING' && (
                                            <div className="flex gap-2 mt-4">
                                                {/* Təsdiq Et Button */}
                                                {processingAction === `${user.id}-approve` ? (
                                                    <Button
                                                        disabled
                                                        className="bg-black text-white flex-1"
                                                    >
                                                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                                        Gözləyin...
                                                    </Button>
                                                ) : (
                                                    <Button
                                                        onClick={() => handleAction(user.id, 'approve')}
                                                        className="bg-black text-white hover:bg-gray-800 flex-1"
                                                    >
                                                        <CheckCircle className="h-4 w-4 mr-2" />
                                                        Təsdiq Et
                                                    </Button>
                                                )}
                                                {/* Rədd Et Button */}
                                                {processingAction === `${user.id}-reject` ? (
                                                    <Button
                                                        disabled
                                                        variant="destructive"
                                                        className="flex-1"
                                                    >
                                                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                                        Gözləyin...
                                                    </Button>
                                                ) : (
                                                    <Button
                                                        onClick={() => handleAction(user.id, 'reject')}
                                                        variant="destructive"
                                                        className="flex-1"
                                                    >
                                                        <XCircle className="h-4 w-4 mr-2" />
                                                        Rədd Et
                                                    </Button>
                                                )}
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                        {/* Pagination Controls */}
                        {totalPages > 1 && (
                            <div className="flex flex-col sm:flex-row items-center justify-between space-y-4 sm:space-y-0">
                                <div className="text-sm text-gray-600">
                                    Cəmi {filteredUsers.length} istifadəçi - Səhifə {currentPage} / {totalPages}
                                </div>
                                <div className="flex items-center space-x-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => paginate(1)}
                                        disabled={currentPage === 1}
                                    >
                                        <ChevronsLeft className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => paginate(currentPage - 1)}
                                        disabled={currentPage === 1}
                                    >
                                        <ChevronLeft className="h-4 w-4 mr-1" />
                                        Əvvəlki
                                    </Button>
                                    <div className="flex items-center space-x-1">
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
                                                    className="w-10 h-10 p-0"
                                                >
                                                    {pageNum}
                                                </Button>
                                            );
                                        })}
                                    </div>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => paginate(currentPage + 1)}
                                        disabled={currentPage === totalPages}
                                    >
                                        Növbəti
                                        <ChevronRight className="h-4 w-4 ml-1" />
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => paginate(totalPages)}
                                        disabled={currentPage === totalPages}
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

// Main component wrapped with Suspense - this should be the only export default
export default function PendingUsers() {
    return (
        <AdminProtection>
        <Suspense fallback={
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
            </div>
        }>
            <PendingUsersContent />
        </Suspense>
        </AdminProtection>
    )
}