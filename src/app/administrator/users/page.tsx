'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { AdminProtection } from '@/components/AdminProtection'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
    DropdownMenuSeparator,
    DropdownMenuCheckboxItem,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSub,
    DropdownMenuSubContent,
    DropdownMenuSubTrigger,
} from '@/components/ui/dropdown-menu'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter
} from '@/components/ui/dialog'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import {
    Plus,
    Edit,
    Trash2,
    Users as UsersIcon,
    Users,
    ArrowLeft,
    Save,
    X,
    Phone,
    Mail,
    User as UserIcon,
    Shield,
    Search,
    LogOut,
    User,
    Clock,
    PackageOpen,
    LayoutDashboard,
    Package,
    FolderTree,
    ListTodo,
    Store,
    ImageIcon,
    Menu,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    Filter,
    SortAsc,
    SortDesc,
    Calendar,
    ArrowUpDown
} from 'lucide-react'

interface AppUser {
    id: string
    username: string
    name?: string
    email?: string
    role: 'USER' | 'ADMIN'
    isActive: boolean
    createdAt: string
    phoneNumbers: PhoneNumber[]
}

interface PhoneNumber {
    id: string
    number: string
    userId: string
}

interface FormData {
    username: string
    password: string
    name?: string
    email?: string
    role: 'USER' | 'ADMIN'
    isActive: boolean
    phoneNumbers: string[]
}

interface LoggedInUser {
    id: string
    username: string
    name?: string
    email?: string
    role: string
}

function AdminUsersContent() {
    const [users, setUsers] = useState<AppUser[]>([])
    const [loggedInUser, setLoggedInUser] = useState<LoggedInUser | null>(null)
    const [loading, setLoading] = useState(true)
    const [updating, setUpdating] = useState(false)
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const [editingUser, setEditingUser] = useState<AppUser | null>(null)
    const [formData, setFormData] = useState<FormData>({
        username: '',
        password: '',
        name: '',
        email: '',
        role: 'USER',
        isActive: true,
        phoneNumbers: ['']
    })
    const [searchTerm, setSearchTerm] = useState('')
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
    const [currentPage, setCurrentPage] = useState(1)
    const [usersPerPage] = useState(32)
    // Filter states
    const [selectedRole, setSelectedRole] = useState<string | null>(null)
    const [activeOnly, setActiveOnly] = useState(false)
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
        { href: '/administrator/users', label: 'İstifadəçilər', icon: UsersIcon },
        { href: '/administrator/pending-users', label: 'Qeydiyyat gözləyənlər', icon: ListTodo },
        { href: '/marketplace', label: 'Mağazaya bax', icon: Store }
    ]
    useEffect(() => {
        fetchUsers()
        fetchLoggedInUser()
    }, [])
    // Add this useEffect to handle URL parameters
    useEffect(() => {
        if (searchParams) {
            const dialogParam = searchParams.get('dialog')
            if (dialogParam === 'new-user') {
                setIsDialogOpen(true)
                // Clean the URL without causing infinite loop
                const newUrl = new URL(window.location.href)
                newUrl.searchParams.delete('dialog')
                window.history.replaceState({}, '', newUrl.toString())
            }
        }
    }, [searchParams])
    const fetchUsers = async () => {
        try {
            const response = await fetch('/api/admin/users')
            if (response.ok) {
                const data = await response.json()
                setUsers(data)
            }
        } catch (error) {
            console.error('Error fetching users:', error)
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
    const handleCreateUser = async () => {
        try {
            const response = await fetch('/api/admin/users', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            })
            if (response.ok) {
                await fetchUsers()
                setIsDialogOpen(false)
                resetForm()
            }
        } catch (error) {
            console.error('Error creating user:', error)
        }
    }
    const handleUpdateUser = async () => {
        setUpdating(true)
        try {
            const response = await fetch(`/api/admin/users/${editingUser?.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            })
            if (response.ok) {
                await fetchUsers()
                setIsDialogOpen(false)
                resetForm()
                setEditingUser(null)
            }
        } catch (error) {
            console.error('Error updating user:', error)
        } finally {
            setUpdating(false)
        }
    }
    const handleDeleteUser = async (userId: string) => {
        if (!confirm('Bu istifadəçini silmək istədiyinizə əminsiniz?')) return
        try {
            const response = await fetch(`/api/admin/users/${userId}`, {
                method: 'DELETE',
            })
            if (response.ok) {
                await fetchUsers()
            }
        } catch (error) {
            console.error('Error deleting user:', error)
        }
    }
    const openEditDialog = (user: AppUser) => {
        setEditingUser(user)
        setFormData({
            username: user.username,
            password: '', // Don't populate password for security
            name: user.name || '',
            email: user.email || '',
            role: user.role,
            isActive: user.isActive,
            phoneNumbers: user.phoneNumbers.map(pn => pn.number) || ['']
        })
        setIsDialogOpen(true)
    }
    const resetForm = () => {
        setFormData({
            username: '',
            password: '',
            name: '',
            email: '',
            role: 'USER',
            isActive: true,
            phoneNumbers: ['']
        })
        setEditingUser(null)
    }
    const addPhoneNumber = () => {
        setFormData({
            ...formData,
            phoneNumbers: [...formData.phoneNumbers, '']
        })
    }
    const removePhoneNumber = (index: number) => {
        if (formData.phoneNumbers.length > 1) {
            setFormData({
                ...formData,
                phoneNumbers: formData.phoneNumbers.filter((_, i) => i !== index)
            })
        }
    }
    const updatePhoneNumber = (index: number, value: string) => {
        const newPhoneNumbers = [...formData.phoneNumbers]
        newPhoneNumbers[index] = value
        setFormData({
            ...formData,
            phoneNumbers: newPhoneNumbers
        })
    }
    // Close mobile menu when clicking on a link
    const handleMobileNavClick = () => {
        setMobileMenuOpen(false)
    }
    // Reset filters
    const resetFilters = () => {
        setSelectedRole(null)
        setActiveOnly(false)
    }
    // Apply filters and sorting
    const filteredAndSortedUsers = () => {
        let result = [...users]
        // Apply search filter
        if (searchTerm) {
            result = result.filter(user =>
                user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
                user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                user.phoneNumbers.some(phone =>
                    phone.number.includes(searchTerm)
                )
            )
        }
        // Apply role filter
        if (selectedRole) {
            result = result.filter(user => user.role === selectedRole)
        }
        // Apply active status filter
        if (activeOnly) {
            result = result.filter(user => user.isActive)
        }
        // Apply sorting
        switch (sortOption) {
            case 'name-asc':
                result.sort((a, b) => {
                    const nameA = a.name?.toLowerCase() || a.username.toLowerCase()
                    const nameB = b.name?.toLowerCase() || b.username.toLowerCase()
                    return nameA.localeCompare(nameB)
                })
                break
            case 'name-desc':
                result.sort((a, b) => {
                    const nameA = a.name?.toLowerCase() || a.username.toLowerCase()
                    const nameB = b.name?.toLowerCase() || b.username.toLowerCase()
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
    // Check if any filter is active
    const isFilterActive = selectedRole || activeOnly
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
            {/* Dialog for creating/editing users */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>
                            {editingUser ? 'İstifadəçini Redaktə Et' : 'Yeni İstifadəçi Yarat'}
                        </DialogTitle>
                        <DialogDescription>
                            İstifadəçi məlumatlarını daxil edin
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div>
                            <Label htmlFor="username">İstifadəçi Adı</Label>
                            <Input
                                id="username"
                                value={formData.username}
                                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                                placeholder="İstifadəçi adı"
                            />
                        </div>
                        <div>
                            <Label htmlFor="password">Şifrə</Label>
                            <Input
                                id="password"
                                type="password"
                                value={formData.password}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                placeholder={editingUser ? "Yeni şifrə daxil edin (boş buraxıla bilər)" : "Şifrə"}
                            />
                        </div>
                        <div>
                            <Label htmlFor="name">Ad Soyad</Label>
                            <Input
                                id="name"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                placeholder="Ad Soyad (ixtiyari)"
                            />
                        </div>
                        <div>
                            <Label htmlFor="email">E-poçt</Label>
                            <Input
                                id="email"
                                type="email"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                placeholder="E-poçt (ixtiyari)"
                            />
                        </div>
                        <div>
                            <Label htmlFor="role">Rol</Label>
                            <Select value={formData.role} onValueChange={(value: 'USER' | 'ADMIN') => setFormData({ ...formData, role: value })}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Rol seçin" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="USER">İstifadəçi</SelectItem>
                                    <SelectItem value="ADMIN">Admin</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label>Telefon Nömrələri</Label>
                            {formData.phoneNumbers.map((phone, index) => (
                                <div key={index} className="flex items-center space-x-2 mt-2">
                                    <Input
                                        value={phone}
                                        onChange={(e) => updatePhoneNumber(index, e.target.value)}
                                        placeholder="Telefon nömrəsi"
                                    />
                                    {formData.phoneNumbers.length > 1 && (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => removePhoneNumber(index)}
                                        >
                                            <X className="h-4 w-4" />
                                        </Button>
                                    )}
                                </div>
                            ))}
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={addPhoneNumber}
                                className="mt-2"
                            >
                                <Plus className="h-4 w-4 mr-2" />
                                Telefon nömrəsi əlavə et
                            </Button>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                            <X className="h-4 w-4 mr-2" />
                            Ləğv et
                        </Button>
                        <Button
                            onClick={editingUser ? handleUpdateUser : handleCreateUser}
                            disabled={updating}
                        >
                            {updating ? 'Gözləyin...' : (editingUser ? 'Yenilə' : 'Yarat')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            {/* Main content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Search and Title Section - Responsive */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                    <div className="w-full sm:w-auto">
                        <h1 className="text-2xl font-bold">İstifadəçi İdarəetməsi</h1>
                        <p className="text-gray-600 mt-1">
                            İstifadəçiləri idarə edin. Yeni istifadəçi əlavə edin, mövcud istifadəçiləri redaktə edin və ya silin.
                        </p>
                    </div>
                    {/* Search and New User Button - Responsive */}
                    <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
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
                        {/* New User Button */}
                        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                            <DialogTrigger asChild>
                                <Button onClick={resetForm} className="w-full sm:w-auto whitespace-nowrap">
                                    <Plus className="h-4 w-4 mr-2" />
                                    Yeni İstifadəçi
                                </Button>
                            </DialogTrigger>
                        </Dialog>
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
                            {/* Role Filter */}
                            <DropdownMenuSub>
                                <DropdownMenuSubTrigger>
                                    <span>Rol</span>
                                </DropdownMenuSubTrigger>
                                <DropdownMenuSubContent>
                                    <DropdownMenuItem onClick={() => setSelectedRole(null)}>
                                        Bütün rollar
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => setSelectedRole('USER')}>
                                        İstifadəçi
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => setSelectedRole('ADMIN')}>
                                        Admin
                                    </DropdownMenuItem>
                                </DropdownMenuSubContent>
                            </DropdownMenuSub>
                            {/* Active Status Filter */}    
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
                            {selectedRole && (
                                <Badge variant="secondary" className="flex items-center">
                                    Rol: {selectedRole === 'ADMIN' ? 'Admin' : 'İstifadəçi'}
                                    <button
                                        className="ml-1 text-gray-500 hover:text-gray-700"
                                        onClick={() => setSelectedRole(null)}
                                    >
                                        ×
                                    </button>
                                </Badge>
                            )}
                            {activeOnly && (
                                <Badge variant="secondary" className="flex items-center">
                                    Aktiv istifadəçilər
                                    <button
                                        className="ml-1 text-gray-500 hover:text-gray-700"
                                        onClick={() => setActiveOnly(false)}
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
                        <UsersIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-500">
                            {searchTerm || isFilterActive ? 'Axtarış nəticəsi tapılmadı' : 'Hazırda heç bir istifadəçi yoxdur'}
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                            {currentUsers.map((user) => (
                                <Card key={user.id} className="hover:shadow-lg transition-shadow">
                                    <CardHeader className="p-4">
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="flex items-center space-x-2">
                                                <UserIcon className="h-5 w-5 text-blue-600" />
                                                <CardTitle className="text-lg">{user.name || user.username}</CardTitle>
                                            </div>
                                            <div className="flex items-center space-x-2">
                                                <Badge variant={user.isActive ? "default" : "secondary"}>
                                                    {user.isActive ? 'Aktiv' : 'Deaktiv'}
                                                </Badge>
                                                <Badge variant={user.role === 'ADMIN' ? "destructive" : "outline"}>
                                                    <Shield className="h-3 w-3 mr-1" />
                                                    {user.role === 'ADMIN' ? 'Admin' : 'İstifadəçi'}
                                                </Badge>
                                            </div>
                                        </div>
                                        <CardDescription>
                                            @{user.username}
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="p-4 pt-0">
                                        <div className="space-y-3">
                                            {user.email && (
                                                <div className="flex items-center text-sm text-gray-600">
                                                    <Mail className="h-4 w-4 mr-2" />
                                                    {user.email}
                                                </div>
                                            )}
                                            <div className="space-y-1">
                                                <div className="flex items-center text-sm text-gray-600">
                                                    <Phone className="h-4 w-4 mr-2" />
                                                    Telefon nömrələri:
                                                </div>
                                                {user.phoneNumbers.length > 0 ? (
                                                    <div className="ml-6 text-sm text-gray-600">
                                                        {user.phoneNumbers.map((phone, index) => (
                                                            <div key={phone.id}>{phone.number}</div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <div className="ml-6 text-sm text-gray-400">Telefon nömrəsi yoxdur</div>
                                                )}
                                            </div>
                                            <div className="text-xs text-gray-400">
                                                Yaradıldı: {new Date(user.createdAt).toLocaleDateString('az-AZ')}
                                            </div>
                                        </div>
                                        <div className="flex space-x-2 mt-4">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => openEditDialog(user)}
                                            >
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => handleDeleteUser(user.id)}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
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

export default function AdminUsers() {
    return (
        <AdminProtection>
        <Suspense fallback={
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
            </div>
        }>
            <AdminUsersContent />
        </Suspense>
        </AdminProtection>
    )
}