'use client'
import { Suspense } from 'react'
import { Switch } from '@/components/ui/switch'
import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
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
    FolderTree,
    ArrowLeft,
    Save,
    X,
    MoreHorizontal,
    Search,
    Clock,
    PackageOpen,
    User,
    Users,
    LogOut,
    UsersIcon,
    LayoutDashboard,
    Package,
    ListTodo,
    Store,
    Menu,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    ImageIcon,
    Lock
} from 'lucide-react'

// UPDATED INTERFACE - Added productCount and totalProductCount
interface Category {
    id: string
    name: string
    description?: string
    slug: string
    isActive: boolean
    parentId?: string
    parent?: Category
    children: Category[]
    // NEW FIELDS
    productCount: number
    totalProductCount: number
}

interface LoggedInUser {
    id: string
    username: string
    name?: string
    email?: string
    role: string
}

// Component that uses useSearchParams
function CategoriesContent() {
    const [categories, setCategories] = useState<Category[]>([])
    const [loggedInUser, setLoggedInUser] = useState<LoggedInUser | null>(null)
    const [loading, setLoading] = useState(true)
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const [editingCategory, setEditingCategory] = useState<Category | null>(null)
    const [searchTerm, setSearchTerm] = useState('')
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
    const [currentPage, setCurrentPage] = useState(1)
    const [categoriesPerPage] = useState(32)
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        slug: '',
        parentId: '',
        isActive: true
    })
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

    // Helper function to check if category is protected
    const isProtectedCategory = (category: Category) => {
        return category.slug === 'btn-mhsullar'
    }

    useEffect(() => {
        fetchCategories()
        fetchLoggedInUser()
    }, [])

    // Add this useEffect to handle URL parameters
    useEffect(() => {
        const dialogParam = searchParams?.get('dialog')
        if (dialogParam === 'new-category') {
            setIsDialogOpen(true)
            // Clean the URL without causing infinite loop
            const newUrl = new URL(window.location.href)
            newUrl.searchParams.delete('dialog')
            window.history.replaceState({}, '', newUrl.toString())
        }
    }, [searchParams])

    const fetchCategories = async () => {
        try {
            console.log("Fetching categories...")
            setLoading(true)
            const response = await fetch('/api/admin/categories')
            console.log("Response status:", response.status)
            if (response.ok) {
                const data = await response.json()
                console.log("Fetched categories data:", data)
                setCategories(data)
            } else {
                console.error("Failed to fetch categories:", response.status, response.statusText)
                const errorText = await response.text()
                console.error("Error response:", errorText)
            }
        } catch (error) {
            console.error('Error fetching categories:', error)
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

    const handleCreateCategory = async () => {
        try {
            const response = await fetch('/api/admin/categories', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    name: formData.name,
                    description: formData.description,
                    slug: formData.slug,
                    parentId: formData.parentId === 'none' ? null : formData.parentId,
                    isActive: formData.isActive
                }),
            })
            if (response.ok) {
                await fetchCategories()
                setIsDialogOpen(false)
                resetForm()
            } else {
                const errorData = await response.json()
                console.error('Server error:', errorData)
            }
        } catch (error) {
            console.error('Error creating category:', error)
        }
    }

    const handleUpdateCategory = async () => {
        if (!editingCategory) return
        try {
            const response = await fetch(`/api/admin/categories/${editingCategory.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    name: formData.name,
                    description: formData.description,
                    slug: formData.slug,
                    parentId: formData.parentId === 'none' || formData.parentId === '' ? null : formData.parentId,
                    isActive: formData.isActive
                }),
            })
            if (response.ok) {
                await fetchCategories()
                setIsDialogOpen(false)
                resetForm()
                setEditingCategory(null)
            } else {
                const errorData = await response.json()
                console.error('Server error:', errorData)
            }
        } catch (error) {
            console.error('Error updating category:', error)
        }
    }

    const handleDeleteCategory = async (categoryId: string, categoryName: string) => {
        const confirmed = confirm(
            `Əminsizinmi? Əgər kateqoriyanı silsəniz, kateqoriya daxilindəki məhsulların hamısı "Bütün məhsullar" kateqoriyasına köçürüləcək.`
        )
        if (!confirmed) {
            return // Do nothing if user clicks "No"
        }
        // Proceed with deletion
        try {
            const response = await fetch(`/api/admin/categories/${categoryId}`, {
                method: 'DELETE',
            })
            if (response.ok) {
                const result = await response.json()
                alert(result.message) // Show success message
                // Refresh categories list
                await fetchCategories()
            } else {
                const error = await response.json()
                alert(error.error)
            }
        } catch (error) {
            console.error('Error deleting category:', error)
            alert('Kateqoriyanı silərkən xəta baş verdi')
        }
    }

    const openEditDialog = (category: Category) => {
        // Prevent editing protected categories
        if (isProtectedCategory(category)) {
            alert('Bu kateqoriya sistem kateqoriyasıdır və redaktə edilə bilməz.')
            return
        }
        
        setEditingCategory(category)
        setFormData({
            name: category.name,
            description: category.description || '',
            slug: category.slug,
            parentId: category.parentId || '',
            isActive: category.isActive
        })
        setIsDialogOpen(true)
    }

    const resetForm = () => {
        setFormData({
            name: '',
            description: '',
            slug: '',
            parentId: '',
            isActive: true
        })
        setEditingCategory(null)
    }

    const generateSlug = (name: string) => {
        return name
            .toLowerCase()
            .replace(/[^\w\s-]/g, '') // Remove special characters
            .replace(/\s+/g, '-') // Replace spaces with hyphens
            .trim()
    }

    const handleNameChange = (name: string) => {
        setFormData({
            ...formData,
            name,
            slug: generateSlug(name)
        })
    }

    const toggleCategoryStatus = async (categoryId: string, newStatus: boolean) => {
        try {
            const category = categories.find(c => c.id === categoryId)
            if (!category) return
            
            // Prevent deactivating protected categories
            if (isProtectedCategory(category) && !newStatus) {
                alert('Bu sistem kateqoriyası deaktiv edilə bilməz.')
                return
            }
            
            // If deactivating a main category, also deactivate all subcategories
            if (!newStatus && !category.parentId) {
                // This is a main category being deactivated
                const subcategories = categories.filter(c => c.parentId === categoryId)
                // Update all subcategories first
                for (const subcat of subcategories) {
                    await fetch(`/api/admin/categories/${subcat.id}`, {
                        method: 'PUT',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                            name: subcat.name,
                            description: subcat.description,
                            slug: subcat.slug,
                            parentId: subcat.parentId,
                            isActive: false
                        }),
                    })
                }
            }
            // Update the main category
            const response = await fetch(`/api/admin/categories/${categoryId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    name: category.name,
                    description: category.description,
                    slug: category.slug,
                    parentId: category.parentId,
                    isActive: newStatus
                }),
            })
            if (response.ok) {
                await fetchCategories()
            }
        } catch (error) {
            console.error('Error toggling category status:', error)
        }
    }

    // Close mobile menu when clicking on a link
    const handleMobileNavClick = () => {
        setMobileMenuOpen(false)
    }

    // Filter categories based on search term
    const filteredCategories = categories.filter(category =>
        category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        category.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        category.slug.toLowerCase().includes(searchTerm.toLowerCase())
    )

    // Pagination logic
    const indexOfLastCategory = currentPage * categoriesPerPage
    const indexOfFirstCategory = indexOfLastCategory - categoriesPerPage
    // Get root categories (categories without parent)
    const rootCategories = filteredCategories.filter(category => !category.parentId)
    // For pagination, we need to flatten the category tree
    const flattenCategories = (categories: Category[]): Category[] => {
        const result: Category[] = []
        categories.forEach(category => {
            result.push(category)
            if (category.children && category.children.length > 0) {
                result.push(...flattenCategories(category.children))
            }
        })
        return result
    }
    const flattenedCategories = flattenCategories(rootCategories)
    const currentCategories = flattenedCategories.slice(indexOfFirstCategory, indexOfLastCategory)
    const totalPages = Math.ceil(flattenedCategories.length / categoriesPerPage)

    const paginate = (pageNumber: number) => {
        if (pageNumber > 0 && pageNumber <= totalPages) {
            setCurrentPage(pageNumber)
            window.scrollTo({ top: 0, behavior: 'smooth' })
        }
    }

    // UPDATED: Recursive function to render category tree with totalProductCount
    const renderCategoryTree = (categories: Category[], level = 0) => {
        return categories.map((category) => {
            const isProtected = isProtectedCategory(category)
            
            return (
                <div key={category.id} className={`${level > 0 ? 'ml-6' : ''}`}>
                    <Card className={`mb-4 hover:shadow-lg transition-shadow ${isProtected ? 'border-orange-200 bg-orange-50/50' : ''}`}>
                        <CardHeader className="pb-3">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="flex items-center space-x-2">
                                    {level > 0 && <ChevronRight className="h-4 w-4 text-gray-400 flex-shrink-0" />}
                                    <FolderTree className="h-5 w-5 text-blue-500 flex-shrink-0" />
                                    {isProtected && <Lock className="h-4 w-4 text-orange-500 flex-shrink-0" />}
                                    <div className="min-w-0">
                                        <CardTitle className="text-lg truncate category-card-title flex items-center gap-2">
                                            {category.name}
                                            {isProtected && (
                                                <Badge variant="outline" className="text-xs border-orange-200 text-orange-700 bg-orange-100">
                                                    Sistem
                                                </Badge>
                                            )}
                                        </CardTitle>
                                        <CardDescription className="text-sm">
                                            {category.slug} • {category.totalProductCount} məhsul
                                        </CardDescription>
                                    </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 category-card-actions">
                                    <Badge variant={category.isActive ? "default" : "secondary"}>
                                        {category.isActive ? 'Aktiv' : 'Deaktiv'}
                                    </Badge>
                                    <div className="flex space-x-1">
                                        {!isProtected && (
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                onClick={() => toggleCategoryStatus(category.id, !category.isActive)}
                                                className="mr-1"
                                                title={category.isActive ? 'Deaktiv et' : 'Aktiv et'}
                                            >
                                                <Switch
                                                    checked={category.isActive}
                                                    onCheckedChange={() => { }} // Empty because parent button handles the click
                                                    className="pointer-events-none"
                                                />
                                            </Button>
                                        )}
                                        {!isProtected && (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => openEditDialog(category)}
                                                title="Redaktə et"
                                            >
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                        )}
                                        {!isProtected && (
                                            <Button
                                                variant="destructive"
                                                size="sm"
                                                onClick={() => handleDeleteCategory(category.id, category.name)}
                                                title="Sil"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </CardHeader>
                        {category.description && (
                            <CardContent className="pt-0">
                                <p className="text-sm text-gray-600 line-clamp-2">{category.description}</p>
                            </CardContent>
                        )}
                    </Card>
                    {category.children && category.children.length > 0 && (
                        <div className="mt-2">
                            {renderCategoryTree(category.children, level + 1)}
                        </div>
                    )}
                </div>
            )
        })
    }

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
            </div>
        )
    }

    if (!loading && categories.length === 0) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <h1 className="text-2xl font-bold text-gray-900 mb-4">Heç bir kateqoriya tapılmadı</h1>
                    <Button onClick={fetchCategories}>Yenidən Yüklə</Button>
                </div>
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
            {/* Dialog for creating/editing categories */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {editingCategory ? 'Kateqoriyanı Redaktə Et' : 'Yeni Kateqoriya Yarat'}
                        </DialogTitle>
                        <DialogDescription>
                            Kateqoriya məlumatlarını daxil edin
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div>
                            <Label htmlFor="name">Kateqoriya Adı</Label>
                            <Input
                                id="name"
                                value={formData.name}
                                onChange={(e) => handleNameChange(e.target.value)}
                                placeholder="Kateqoriya adı"
                            />
                        </div>
                        <div>
                            <Label htmlFor="slug">Slug</Label>
                            <Input
                                id="slug"
                                value={formData.slug}
                                onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                                placeholder="slug"
                            />
                        </div>
                        <div>
                            <Label htmlFor="description">Təsvir</Label>
                            <Textarea
                                id="description"
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                placeholder="Kateqoriya təsviri"
                            />
                        </div>
                        {!editingCategory && (
                            <div>
                                <Label htmlFor="parentCategory">Ana Kateqoriya</Label>
                                <Select
                                    value={formData.parentId}
                                    onValueChange={(value) => setFormData({ ...formData, parentId: value })}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Ana kateqoriya seçin (ixtiyari)" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">Ana kateqoriya</SelectItem>
                                        {categories
                                            .filter((category) => !category.parentId)
                                            .map((category) => (
                                                <SelectItem key={category.id} value={category.id}>
                                                    {category.name}
                                                </SelectItem>
                                            ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                        
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                            <X className="h-4 w-4 mr-2" />
                            Ləğv et
                        </Button>
                        <Button onClick={editingCategory ? handleUpdateCategory : handleCreateCategory}>
                            <Save className="h-4 w-4 mr-2" />
                            {editingCategory ? 'Yenilə' : 'Yarat'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            {/* Main content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Search and Title Section - Responsive */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                    <div className="w-full sm:w-auto">
                        <h1 className="text-2xl font-bold">Kateqoriya İdarəetməsi</h1>
                        <p className="text-gray-600 mt-1">
                            Məhsul kateqoriyalarını idarə edin. Yeni kateqoriya əlavə edin, mövcud kateqoriyaları redaktə edin və ya silin.
                        </p>
                    </div>
                    {/* Search and New Category Button - Responsive */}
                    <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
                        {/* Search Input */}
                        <div className="relative w-full sm:w-64">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                            <Input
                                type="text"
                                placeholder="Kateqoriyaları axtarın..."
                                className="w-full pl-10"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        {/* New Category Button */}
                        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                            <DialogTrigger asChild>
                                <Button onClick={resetForm} className="w-full sm:w-auto whitespace-nowrap">
                                    <Plus className="h-4 w-4 mr-2" />
                                    Yeni Kateqoriya
                                </Button>
                            </DialogTrigger>
                        </Dialog>
                    </div>
                </div>
                {/* Categories List */}
                {rootCategories.length > 0 ? (
                    <>
                        {renderCategoryTree(rootCategories)}
                        {/* Pagination Controls */}
                        {totalPages > 1 && (
                            <div className="flex flex-col sm:flex-row items-center justify-between space-y-4 sm:space-y-0 mt-8">
                                <div className="text-sm text-gray-600">
                                    Cəmi {flattenedCategories.length} kateqoriya - Səhifə {currentPage} / {totalPages}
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
                ) : (
                    <div className="text-center py-12">
                        <FolderTree className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-500">
                            {searchTerm ? 'Axtarış nəticəsi tapılmadı' : 'Hazırda heç bir kateqoriya yoxdur'}
                        </p>
                    </div>
                )}
            </main>
            <style jsx global>{`
                .line-clamp-2 {
                    display: -webkit-box;
                    -webkit-line-clamp: 2;
                    -webkit-box-orient: vertical;
                    overflow: hidden;
                }
                
                @media (max-width: 640px) {
                    .category-card-actions {
                        flex-wrap: wrap;
                        justify-content: flex-end;
                    }
                    
                    .category-card-title {
                        max-width: 200px;
                    }
                }
                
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

// Main component wrapped with Suspense
export default function AdminCategories() {
    return (
        <AdminProtection>
        <Suspense fallback={
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
            </div>
        }>
            <CategoriesContent />
        </Suspense>
        </AdminProtection>
    )
}