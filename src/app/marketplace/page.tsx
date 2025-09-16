'use client'

import { Suspense, useEffect, useState } from 'react'
const ch = typeof window !== 'undefined' ? new BroadcastChannel('counts') : null
import { useCart } from '@/contexts/CartContext'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { CartSidebar } from '@/components/cart/CartSidebar'
import { WishlistSidebar } from '@/components/cart/WishlistSidebar'
import { useToast } from '@/hooks/use-toast'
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
    ShoppingCart,
    Heart,
    User,
    UserCog,
    LogOut,
    Search,
    Menu,
    X,
    Settings,
    Video,
    ChevronLeft,
    ChevronRight,
    ImageIcon,
    ChevronsLeft,
    ChevronsRight,
    Filter,
    PackageOpen,
    Info,
    Target,
    SortAsc,
    SortDesc,
    DollarSign,
    Calendar,
    ArrowUpDown,
    FolderTree
} from 'lucide-react'

interface Product {
    id: string
    name: string
    description?: string
    price: number
    inStock: boolean
    imageUrl?: string
    videoUrl?: string
    images?: ProductImage[]
    category: {
        id: string
        name: string
        slug: string
        parentId?: string
        parent?: {
            id: string
            name: string
            slug: string
        }
    }
    hasDiscount?: boolean
    discountedPrice?: number
    createdAt?: string
    updatedAt?: string
}

interface ProductImage {
    id: string
    url: string
    productId: string
}

interface User {
    id: string
    username: string
    name?: string
    email?: string
    role: string
}

interface Banner {
    id: string
    title?: string
    description?: string
    imageUrl: string
    linkUrl?: string
}

interface Category {
    id: string
    name: string
    description?: string
    slug: string
    isActive: boolean
    parentId?: string
    parent?: Category
    children?: Category[]
    _count?: {
        products: number
    }
    isVirtual?: boolean // For virtual "Heçbiri" categories
}

function MarketplaceContent() {
    const [products, setProducts] = useState<Product[]>([])
    const [user, setUser] = useState<User | null>(null)
    const [loading, setLoading] = useState(true)
    const router = useRouter()
    const searchParams = useSearchParams()
    const { cartCount, wishlistCount, updateCartCount, updateWishlistCount } = useCart()
    const { toast } = useToast()
    const [banners, setBanners] = useState<Banner[]>([])
    const [currentBannerIndex, setCurrentBannerIndex] = useState(0)
    const [imageErrors, setImageErrors] = useState<{ [key: string]: boolean }>({})
    const [searchTerm, setSearchTerm] = useState('')
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
    const [currentPage, setCurrentPage] = useState(1)
    const [productsPerPage] = useState(32)
    // Filter states
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
    const [inStockOnly, setInStockOnly] = useState(false)
    const [discountOnly, setDiscountOnly] = useState(false)
    const [priceRange, setPriceRange] = useState<{ min: number; max: number } | null>(null)
    const [customPriceRange, setCustomPriceRange] = useState<{ min: string; max: string }>({ min: '', max: '' })
    const [showCustomPrice, setShowCustomPrice] = useState(false)
    const [filterMenuOpen, setFilterMenuOpen] = useState(false)
    // Sort state
    const [sortOption, setSortOption] = useState<string>('default')
    // Categories state
    const [categories, setCategories] = useState<Category[]>([])
    const [allCategories, setAllCategories] = useState<Category[]>([])
    const [filterCategories, setFilterCategories] = useState<Category[]>([])
    // Navigation items
    const navigationItems = [
        { href: '/marketplace', label: 'Məhsullar', icon: ShoppingCart },
        { href: '/marketplace/orders', label: 'Sifarişlərim', icon: PackageOpen },
        { href: '/marketplace/about', label: 'Haqqımızda', icon: Info },
        { href: '/marketplace/contact', label: 'Əlaqə', icon: Target },
    ]
    // Predefined price ranges
    const priceRanges = [
        { label: 'Bütün qiymətlər', min: 0, max: Infinity },
        { label: '0 - 50 ₼', min: 0, max: 50 },
        { label: '50 - 100 ₼', min: 50, max: 100 },
        { label: '100 - 200 ₼', min: 100, max: 200 },
        { label: '200 - 500 ₼', min: 200, max: 500 },
        { label: '500+ ₼', min: 500, max: Infinity },
        { label: 'Xüsusi', min: -1, max: -1 } // Custom option
    ]
    // Sort options
    const sortOptions = [
        { value: 'default', label: 'Sıralama' },
        { value: 'name-asc', label: 'Ad (A-Z)' },
        { value: 'name-desc', label: 'Ad (Z-A)' },
        { value: 'price-asc', label: 'Qiymət (Azdan-Çoxa)' },
        { value: 'price-desc', label: 'Qiymət (Çoxdan-Aza)' },
        { value: 'newest', label: 'Ən Yenilər' },
        { value: 'oldest', label: 'Ən Köhnələr' }
    ]
    useEffect(() => {
        fetchProducts()
        fetchUser()
        fetchBanners()
        fetchCategories()
    }, [])
    useEffect(() => {
        if (!ch) return
        const onMsg = (e: MessageEvent) => {
            if ((e as any).data?.type === 'wishlist-removed') {
                const pid = (e as any).data.productId as string
                setWishlistSet(prev => {
                    const next = new Set(prev)
                    next.delete(pid)
                    return next
                })
            }
        }
        ch.addEventListener('message', onMsg)
        return () => ch.removeEventListener('message', onMsg)
    }, [])
    // counts are provided by CartContext
    // Auto-rotate banners
    useEffect(() => {
        if (banners.length <= 1) return;
        const interval = setInterval(() => {
            goToNextBanner();
        }, 5000);
        return () => clearInterval(interval);
    }, [banners.length, currentBannerIndex]);
    const fetchCategories = async () => {
        try {
            // Use the admin endpoint to get all categories with their hierarchy
            const response = await fetch('/api/admin/categories')
            if (response.ok) {
                const data = await response.json()
                // only active categories and active subcategories for marketplace filters
                const activeTree: Category[] = (data as Category[])
                    .filter(c => c.isActive)
                    .map(c => ({
                        ...c,
                        children: (c.children || []).filter(ch => ch.isActive),
                    }))
                setCategories(activeTree)
                // Create a flattened list of all categories including subcategories
                const flattened: Category[] = []
                // Function to recursively add categories to the flattened list
                const addCategory = (category: Category, parentName?: string) => {
                    // Add the current category with parent information if available
                    flattened.push({
                        ...category,
                        parent: parentName ? {
                            id: category.parentId || '',
                            name: parentName,
                            slug: category.parent?.slug || '',
                            isActive: true // Add the missing isActive property
                        } : undefined
                    })
                    // Process children recursively
                    if (category.children && category.children.length > 0) {
                        category.children.forEach(child => {
                            addCategory(child, category.name)
                        })
                    }
                }
                // Add all root categories (categories without parent)
                activeTree.forEach(category => {
                    if (!category.parentId) {
                        addCategory(category)
                    }
                })
                setAllCategories(flattened)
                // Create filter categories with virtual "Heçbiri" subcategories
                const filterCats: Category[] = []
                // For each main category (without parentId), add it and then add a virtual "Heçbiri" subcategory
                activeTree.forEach(category => {
                    if (!category.parentId) {
                        // Add the main category
                        filterCats.push({
                            ...category,
                            parent: undefined
                        })
                        // Add the virtual "Heçbiri" subcategory
                        filterCats.push({
                            id: `${category.id}-none`,
                            name: "Heçbiri",
                            slug: "hecbiri",
                            isActive: true,
                            parentId: category.id,
                            parent: {
                                id: category.id,
                                name: category.name,
                                slug: category.slug,
                                isActive: category.isActive // Add the missing isActive property
                            },
                            children: [],
                            isVirtual: true
                        })
                        // Add the real subcategories
                        if (category.children && category.children.length > 0) {
                            category.children.filter(ch => ch.isActive).forEach(child => {
                                filterCats.push({
                                    ...child,
                                    parent: {
                                        id: category.id,
                                        name: category.name,
                                        slug: category.slug
                                    }
                                })
                            })
                        }
                    }
                })
                setFilterCategories(filterCats)
            }
        } catch (error) {
            console.error('Error fetching categories:', error)
        }
    }
    const fetchBanners = async () => {
        try {
            const response = await fetch('/api/banners')
            if (response.ok) {
                const data = await response.json()
                setBanners(data)
            } else {
                console.error('Failed to fetch banners')
                // Set a fallback banner for demonstration
                setBanners([{
                    id: 'fallback',
                    title: 'Welcome to Our Store',
                    description: 'Discover amazing products at great prices',
                    imageUrl: 'https://images.unsplash.com/photo-1607082350899-7e105aa886ae?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80',
                    linkUrl: '/marketplace'
                }])
            }
        } catch (error) {
            console.error('Error fetching banners:', error)
            // Set a fallback banner in case of error
            setBanners([{
                id: 'fallback',
                title: 'Welcome to Our Store',
                description: 'Discover amazing products at great prices',
                imageUrl: 'https://images.unsplash.com/photo-1607082350899-7e105aa886ae?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80',
                linkUrl: '/marketplace'
            }])
        }
    }
    const fetchProducts = async () => {
        try {
            const response = await fetch('/api/products')
            if (response.ok) {
                const data = await response.json()
                setProducts(data)
            }
        } catch (error) {
            console.error('Error fetching products:', error)
        } finally {
            setLoading(false)
        }
    }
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
    // remove local count fetchers; we use context instead
    const [cartSet, setCartSet] = useState<Set<string>>(new Set())
    
    // Fetch current cart on mount
    useEffect(() => {
        const fetchCart = async () => {
            try {
                const response = await fetch('/api/cart')
                if (response.ok) {
                    const data = await response.json()
                    const productIds = new Set<string>(data.map((item: any) => item.productId as string))
                    setCartSet(productIds)
                }
            } catch (error) {
                console.error('Error fetching cart:', error)
            }
        }
        fetchCart()
    }, [])
    
    const addToCart = async (productId: string) => {
        try {
            const response = await fetch('/api/cart/add', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ productId }),
            })
            if (response.ok) {
                toast({
                    title: "Səbətə əlavə edildi",
                    description: "Məhsul səbətə əlavə edildi",
                })
                const next = new Set(cartSet); next.add(productId); setCartSet(next)
                updateCartCount()
                ch?.postMessage('refresh-counts')
            } else {
                const errorData = await response.json()
                toast({
                    title: "Xəta",
                    description: errorData.error || "Məhsul səbətə əlavə edilə bilmədi",
                    variant: "destructive",
                })
            }
        } catch (error) {
            console.error('Error adding to cart:', error)
            toast({
                title: "Xəta",
                description: "Məhsul səbətə əlavə edilə bilmədi",
                variant: "destructive",
            })
        }
    }
    const [wishlistSet, setWishlistSet] = useState<Set<string>>(new Set())
    
    // Fetch current wishlist on mount
    useEffect(() => {
        const fetchWishlist = async () => {
            try {
                const response = await fetch('/api/wishlist')
                if (response.ok) {
                    const data = await response.json()
                    const productIds = new Set<string>(data.map((item: any) => item.productId as string))
                    setWishlistSet(productIds)
                }
            } catch (error) {
                console.error('Error fetching wishlist:', error)
            }
        }
        fetchWishlist()
    }, [])
    
    const toggleWishlist = async (productId: string) => {
        const isIn = wishlistSet.has(productId)
        const method = isIn ? 'DELETE' : 'POST'
        const url = isIn ? `/api/wishlist/${productId}` : '/api/wishlist/add'
        const body = isIn ? undefined : JSON.stringify({ productId })
        try {
            const res = await fetch(url, {
                method,
                headers: body ? { 'Content-Type': 'application/json' } : undefined,
                body,
            })
            if (res.ok) {
                const next = new Set(wishlistSet)
                if (isIn) next.delete(productId); else next.add(productId)
                setWishlistSet(next)
                updateWishlistCount()
                ch?.postMessage('refresh-counts')
            }
        } catch (error) {
            console.error('Error toggling wishlist:', error)
        }
    }
    const goToNextBanner = () => {
        setCurrentBannerIndex((prevIndex) =>
            prevIndex === banners.length - 1 ? 0 : prevIndex + 1
        );
    };
    const goToPrevBanner = () => {
        setCurrentBannerIndex((prevIndex) =>
            prevIndex === 0 ? banners.length - 1 : prevIndex - 1
        );
    };
    const handleImageError = (bannerId: string) => {
        setImageErrors(prev => ({ ...prev, [bannerId]: true }));
    };
    // Close mobile menu when clicking on a link
    const handleMobileNavClick = () => {
        setMobileMenuOpen(false)
    }
    // Reset filters
    const resetFilters = () => {
        setSelectedCategory(null)
        setInStockOnly(false)
        setDiscountOnly(false)
        setPriceRange(null)
        setCustomPriceRange({ min: '', max: '' })
        setShowCustomPrice(false)
    }
    // Get category display name
    const getCategoryDisplayName = (category?: Category) => {
        if (!category) return ''
        if (category.parent) {
            return `${category.parent.name} > ${category.name}`
        }
        return category.name
    }
    // Apply filters and sorting
    const filteredAndSortedProducts = () => {
        let result = [...products]
        // Apply search filter
        if (searchTerm) {
            result = result.filter(product =>
                product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                product.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                product.category?.name.toLowerCase().includes(searchTerm.toLowerCase())
            )
        }
        // Apply category filter
        if (selectedCategory) {
            // Check if it's a virtual category (ends with "-none")
            if (selectedCategory.endsWith('-none')) {
                const mainCategoryId = selectedCategory.replace('-none', '')
                // Filter products that are directly under the main category (without a subcategory)
                result = result.filter(product =>
                    product.category.id === mainCategoryId
                )
            } else {
                // Check if the selected category is a main category (without parent in the real data)
                const selectedCat = allCategories.find(c => c.id === selectedCategory)
                if (selectedCat && !selectedCat.parentId) {
                    // It's a main category: include products in the main category and its subcategories
                    result = result.filter(product =>
                        product.category.id === selectedCategory || product.category.parentId === selectedCategory
                    )
                } else {
                    // It's a subcategory: filter by the subcategory ID
                    result = result.filter(product => product.category.id === selectedCategory)
                }
            }
        }
        // Apply in-stock filter
        if (inStockOnly) {
            result = result.filter(product => product.inStock)
        }
        // Apply discount filter
        if (discountOnly) {
            result = result.filter(product => product.hasDiscount)
        }
        // Apply price range filter
        if (priceRange) {
            result = result.filter(product => {
                const price = product.hasDiscount && product.discountedPrice
                    ? product.discountedPrice
                    : product.price
                return price >= priceRange.min && price <= priceRange.max
            })
        }
        // Apply sorting
        switch (sortOption) {
            case 'name-asc':
                result.sort((a, b) => a.name.localeCompare(b.name))
                break
            case 'name-desc':
                result.sort((a, b) => b.name.localeCompare(a.name))
                break
            case 'price-asc':
                result.sort((a, b) => {
                    const priceA = a.hasDiscount && a.discountedPrice ? a.discountedPrice : a.price
                    const priceB = b.hasDiscount && b.discountedPrice ? b.discountedPrice : b.price
                    return priceA - priceB
                })
                break
            case 'price-desc':
                result.sort((a, b) => {
                    const priceA = a.hasDiscount && a.discountedPrice ? a.discountedPrice : a.price
                    const priceB = b.hasDiscount && b.discountedPrice ? b.discountedPrice : b.price
                    return priceB - priceA
                })
                break
            case 'newest':
                result.sort((a, b) => {
                    const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0
                    const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0
                    return dateB - dateA
                })
                break
            case 'oldest':
                result.sort((a, b) => {
                    const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0
                    const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0
                    return dateA - dateB
                })
                break
            default:
                // No sorting
                break
        }
        return result
    }
    // Handle price range selection
    const handlePriceRangeSelect = (index: number, e?: React.MouseEvent) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        if (index === 6) { // Custom price range
            setShowCustomPrice(true)
            setPriceRange(null)
            // Keep the filter menu open
            setFilterMenuOpen(true)
        } else {
            setShowCustomPrice(false)
            setPriceRange({
                min: priceRanges[index].min,
                max: priceRanges[index].max
            })
        }
    }
    // Apply custom price range
    const applyCustomPriceRange = (e?: React.MouseEvent) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        const min = parseFloat(customPriceRange.min) || 0
        const max = parseFloat(customPriceRange.max) || Infinity
        setPriceRange({ min, max })
        // Close the filter menu after applying custom price
        setFilterMenuOpen(false)
    }
    // Pagination logic
    const filteredProducts = filteredAndSortedProducts()
    const indexOfLastProduct = currentPage * productsPerPage
    const indexOfFirstProduct = indexOfLastProduct - productsPerPage
    const currentProducts = filteredProducts.slice(indexOfFirstProduct, indexOfLastProduct)
    const totalPages = Math.ceil(filteredProducts.length / productsPerPage)
    const paginate = (pageNumber: number) => {
        if (pageNumber > 0 && pageNumber <= totalPages) {
            setCurrentPage(pageNumber)
            window.scrollTo({ top: 0, behavior: 'smooth' })
        }
    }
    // Check if any filter is active
    const isFilterActive = selectedCategory || inStockOnly || discountOnly || priceRange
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
                        {/* Logo */}
                        <div className="flex items-center">
                            <h1 className="text-2xl font-bold text-gray-900">Private</h1>
                        </div>
                        {/* Desktop Navigation */}
                        <nav className="hidden lg:flex space-x-8">
                            {navigationItems.map((item) => (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={`font-medium transition-colors duration-200 ${item.href === '/marketplace'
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
                                    className={`flex items-center px-4 py-3 rounded-lg font-medium transition-all duration-200 transform hover:scale-105 ${item.href === '/marketplace'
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
            {/* Banner Section with Fixed 4:1 Aspect Ratio */}
            {banners.length > 0 && (
                <div className="mb-2 px-4 sm:px-6 lg:px-8 mt-6">
                    <div className="relative max-w-7xl mx-auto">
                        {/* Carousel container with fixed 4:1 aspect ratio */}
                        <div className="relative overflow-hidden rounded-xl shadow-lg bg-gray-200" style={{ paddingBottom: '25%' /* 1/4 = 25% */ }}>
                            {/* Banner carousel */}
                            <div className="absolute inset-0 flex transition-transform duration-500 ease-in-out"
                                style={{ transform: `translateX(-${currentBannerIndex * 100}%)` }}>
                                {banners.map((banner) => (
                                    <div key={banner.id} className="w-full flex-shrink-0 relative">
                                        {banner.linkUrl ? (
                                            <a
                                                href={banner.linkUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="block relative group h-full"
                                            >
                                                {!imageErrors[banner.id] ? (
                                                    <img
                                                        src={banner.imageUrl}
                                                        alt={banner.title || 'Banner'}
                                                        className="w-full h-full object-cover"
                                                        onError={() => handleImageError(banner.id)}
                                                    />
                                                ) : (
                                                    <div className="w-full h-full bg-gray-300 flex items-center justify-center">
                                                        <div className="text-center text-gray-500">
                                                            <ImageIcon className="h-12 w-12 mx-auto mb-2" />
                                                            <p>Banner image failed to load</p>
                                                        </div>
                                                    </div>
                                                )}
                                                {/* Overlay with text */}
                                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent group-hover:from-black/70 transition-all duration-300 flex items-end p-4 md:p-6">
                                                    <div className="text-white">
                                                        {banner.title && (
                                                            <h3 className="text-lg md:text-xl lg:text-2xl font-bold mb-1 md:mb-2 drop-shadow-md">
                                                                {banner.title}
                                                            </h3>
                                                        )}
                                                        {banner.description && (
                                                            <p className="text-xs md:text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 drop-shadow-md max-w-md">
                                                                {banner.description}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            </a>
                                        ) : (
                                            <div className="block relative h-full">
                                                {!imageErrors[banner.id] ? (
                                                    <img
                                                        src={banner.imageUrl}
                                                        alt={banner.title || 'Banner'}
                                                        className="w-full h-full object-cover"
                                                        onError={() => handleImageError(banner.id)}
                                                    />
                                                ) : (
                                                    <div className="w-full h-full bg-gray-300 flex items-center justify-center">
                                                        <div className="text-center text-gray-500">
                                                            <ImageIcon className="h-12 w-12 mx-auto mb-2" />
                                                            <p>Banner image failed to load</p>
                                                        </div>
                                                    </div>
                                                )}
                                                {/* Overlay with text for non-linked banners */}
                                                {(banner.title || banner.description) && (
                                                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-4 md:p-6">
                                                        <div className="text-white">
                                                            {banner.title && (
                                                                <h3 className="text-lg md:text-xl lg:text-2xl font-bold mb-1 md:mb-2 drop-shadow-md">
                                                                    {banner.title}
                                                                </h3>
                                                            )}
                                                            {banner.description && (
                                                                <p className="text-xs md:text-sm drop-shadow-md max-w-md">
                                                                    {banner.description}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                            {/* Navigation arrows (if multiple banners) */}
                            {banners.length > 1 && (
                                <>
                                    <button
                                        onClick={goToPrevBanner}
                                        className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-white bg-opacity-80 hover:bg-opacity-100 rounded-full p-2 shadow-md transition-all"
                                        aria-label="Previous banner"
                                    >
                                        <ChevronLeft className="h-4 w-4 md:h-5 md:w-5" />
                                    </button>
                                    <button
                                        onClick={goToNextBanner}
                                        className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-white bg-opacity-80 hover:bg-opacity-100 rounded-full p-2 shadow-md transition-all"
                                        aria-label="Next banner"
                                    >
                                        <ChevronRight className="h-4 w-4 md:h-5 md:w-5" />
                                    </button>
                                </>
                            )}
                            {/* Indicator dots (if multiple banners) */}
                            {banners.length > 1 && (
                                <div className="absolute bottom-2 md:bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
                                    {banners.map((_, index) => (
                                        <button
                                            key={index}
                                            onClick={() => setCurrentBannerIndex(index)}
                                            className={`w-2 h-2 rounded-full transition-all ${index === currentBannerIndex
                                                ? 'bg-white scale-125'
                                                : 'bg-white bg-opacity-50'
                                                }`}
                                            aria-label={`Go to banner ${index + 1}`}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
            {/* Main content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="mb-8">
                    <h2 className="text-3xl font-bold text-gray-900 mb-4">Məhsullar</h2>
                    <div className="relative mb-4">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                        <input
                            type="text"
                            placeholder="Məhsulları axtarın..."
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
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
                                {/* Category Filter */}
                                <DropdownMenuSub>
                                    <DropdownMenuSubTrigger>
                                        <span>Kateqoriya</span>
                                    </DropdownMenuSubTrigger>
                                    <DropdownMenuSubContent>
                                        <DropdownMenuItem onClick={() => setSelectedCategory(null)}>
                                            Bütün kateqoriyalar
                                        </DropdownMenuItem>
                                        {filterCategories.length > 0 ? (
                                            filterCategories.map((category) => (
                                                <DropdownMenuItem
                                                    key={category.id}
                                                    onClick={() => setSelectedCategory(category.id)}
                                                >
                                                    {getCategoryDisplayName(category)}
                                                </DropdownMenuItem>
                                            ))
                                        ) : (
                                            <div className="px-2 py-4 text-center text-sm text-gray-500">
                                                Kateqoriyalar yüklənir...
                                            </div>
                                        )}
                                    </DropdownMenuSubContent>
                                </DropdownMenuSub>
                                {/* In Stock Filter */}
                                <DropdownMenuCheckboxItem
                                    checked={inStockOnly}
                                    onCheckedChange={setInStockOnly}
                                >
                                    Ancaq stokdakılar
                                </DropdownMenuCheckboxItem>
                                {/* Discount Filter */}
                                <DropdownMenuCheckboxItem
                                    checked={discountOnly}
                                    onCheckedChange={setDiscountOnly}
                                >
                                    Ancaq endirimli məhsullar
                                </DropdownMenuCheckboxItem>
                                {/* Price Range Filter */}
                                <DropdownMenuSub>
                                    <DropdownMenuSubTrigger>
                                        <span>Qiymət aralığı</span>
                                    </DropdownMenuSubTrigger>
                                    <DropdownMenuSubContent>
                                        {priceRanges.map((range, index) => (
                                            <DropdownMenuItem
                                                key={index}
                                                onClick={(e) => handlePriceRangeSelect(index, e)}
                                            >
                                                {range.label}
                                            </DropdownMenuItem>
                                        ))}
                                        {showCustomPrice && (
                                            <div className="p-2 border-t" onClick={(e) => e.stopPropagation()}>
                                                <div className="flex space-x-2 mb-2">
                                                    <input
                                                        type="number"
                                                        placeholder="Min"
                                                        className="w-full p-2 border rounded text-sm"
                                                        value={customPriceRange.min}
                                                        onChange={(e) => setCustomPriceRange({ ...customPriceRange, min: e.target.value })}
                                                        onClick={(e) => e.stopPropagation()}
                                                    />
                                                    <input
                                                        type="number"
                                                        placeholder="Max"
                                                        className="w-full p-2 border rounded text-sm"
                                                        value={customPriceRange.max}
                                                        onChange={(e) => setCustomPriceRange({ ...customPriceRange, max: e.target.value })}
                                                        onClick={(e) => e.stopPropagation()}
                                                    />
                                                </div>
                                                <Button
                                                    size="sm"
                                                    className="w-full"
                                                    onClick={(e) => applyCustomPriceRange(e)}
                                                >
                                                    Tətbiq et
                                                </Button>
                                            </div>
                                        )}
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
                                {selectedCategory && (
                                    <Badge variant="secondary" className="flex items-center">
                                        Kateqoriya: {getCategoryDisplayName(filterCategories.find(c => c.id === selectedCategory))}
                                        <button
                                            className="ml-1 text-gray-500 hover:text-gray-700"
                                            onClick={() => setSelectedCategory(null)}
                                        >
                                            ×
                                        </button>
                                    </Badge>
                                )}
                                {inStockOnly && (
                                    <Badge variant="secondary" className="flex items-center">
                                        Stokda var
                                        <button
                                            className="ml-1 text-gray-500 hover:text-gray-700"
                                            onClick={() => setInStockOnly(false)}
                                        >
                                            ×
                                        </button>
                                    </Badge>
                                )}
                                {discountOnly && (
                                    <Badge variant="secondary" className="flex items-center">
                                        Endirimli
                                        <button
                                            className="ml-1 text-gray-500 hover:text-gray-700"
                                            onClick={() => setDiscountOnly(false)}
                                        >
                                            ×
                                        </button>
                                    </Badge>
                                )}
                                {priceRange && (
                                    <Badge variant="secondary" className="flex items-center">
                                        Qiymət: {priceRange.min === 0 ? '0' : priceRange.min} - {priceRange.max === Infinity ? '∞' : priceRange.max} ₼
                                        <button
                                            className="ml-1 text-gray-500 hover:text-gray-700"
                                            onClick={() => setPriceRange(null)}
                                        >
                                            ×
                                        </button>
                                    </Badge>
                                )}
                            </div>
                        )}
                    </div>
                </div>
                {/* Products grid */}
                <div className="grid grid-cols-2 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
                    {currentProducts.length === 0 ? (
                        <div className="col-span-full text-center py-12">
                            <p className="text-gray-500 text-sm sm:text-base">
                                {searchTerm || isFilterActive ? 'Axtarış nəticəsi tapılmadı' : 'Məhsul tapılmadı'}
                            </p>
                        </div>
                    ) : (
                        currentProducts.map((product) => (
                            <Card key={product.id} className="group hover:shadow-lg transition-all duration-300 cursor-pointer overflow-hidden flex flex-col h-full border-gray-200 hover:border-gray-300">
                                <CardHeader className="p-0">
                                    <Link href={`/marketplace/product/${product.id}`} className="block">
                                        <div className="aspect-square bg-gray-50 relative overflow-hidden">
                                            {product.imageUrl ? (
                                                <img
                                                    src={product.imageUrl}
                                                    alt={product.name}
                                                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-gray-400">
                                                    <div className="text-center">
                                                        <div className="w-12 h-12 mx-auto mb-2 bg-gray-200 rounded-lg flex items-center justify-center">
                                                            <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                            </svg>
                                                        </div>
                                                        <span className="text-xs">Şəkil yoxdur</span>
                                                    </div>
                                                </div>
                                            )}
                                            {product.videoUrl && (
                                                <div className="absolute bottom-2 right-2 bg-black/70 backdrop-blur-sm rounded-full p-1.5">
                                                    <Video className="h-3 w-3 text-white" />
                                                </div>
                                            )}

                                            {/* Stock status overlay */}
                                            <div className="absolute top-2 left-2">
                                                <Badge
                                                    variant={product.inStock ? "default" : "secondary"}
                                                    className="text-xs px-2 py-0.5 bg-black/90 backdrop-blur-sm text-white"
                                                >
                                                    {product.inStock ? 'Stokda var' : 'Stokda yoxdur'}
                                                </Badge>
                                            </div>

                                            {/* Discount badge */}
                                            {product.hasDiscount && product.discountedPrice && (
                                                <div className="absolute top-2 right-2">
                                                    <span className="text-xs font-bold bg-red-500 text-white px-2 py-1 rounded-full shadow-sm">
                                                        ENDİRİM
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </Link>
                                </CardHeader>

                                <CardContent className="p-3 sm:p-4 flex flex-col flex-grow space-y-3">
                                    {/* Product name */}
                                    <Link href={`/marketplace/product/${product.id}`}>
                                        <CardTitle className="text-sm sm:text-base line-clamp-2 leading-tight hover:text-blue-600 transition-colors">
                                            {product.name}
                                        </CardTitle>
                                    </Link>

                                    {/* Category */}
                                    <div className="flex-shrink-0">
                                        <Badge variant="outline" className="text-xs px-2 py-0.5 text-gray-600 border-gray-300 bg-gray-50">
                                            <span className="truncate max-w-full block">
                                                {product.category.parent
                                                    ? (
                                                        <span className="hidden sm:inline">
                                                            {product.category.parent.name} › {product.category.name}
                                                        </span>
                                                    ) : product.category.name
                                                }
                                                {product.category.parent && (
                                                    <span className="sm:hidden">
                                                        {product.category.name}
                                                    </span>
                                                )}
                                            </span>
                                        </Badge>
                                    </div>

                                    {/* Video indicator */}
                                    {product.videoUrl && (
                                        <div className="flex items-center text-blue-600 text-xs">
                                            <Video className="h-3 w-3 mr-1 flex-shrink-0" />
                                            <span>Video mövcuddur</span>
                                        </div>
                                    )}

                                    {/* Price section */}
                                    <div className="mt-auto pt-2">
                                        <div className="flex items-end justify-between mb-3">
                                            <div className="flex flex-col min-w-0 flex-1">
                                                {product.hasDiscount && product.discountedPrice ? (
                                                    <div className="space-y-1">
                                                        <div className="flex items-baseline gap-2 flex-wrap">
                                                            <span className="text-lg sm:text-xl font-bold text-red-600 whitespace-nowrap">
                                                                {product.discountedPrice} ₼
                                                            </span>
                                                            <span className="text-sm text-gray-500 line-through whitespace-nowrap">
                                                                {product.price} ₼
                                                            </span>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <span className="text-lg sm:text-xl font-bold text-gray-900 whitespace-nowrap">
                                                        {product.price} ₼
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Action buttons */}
                                        <div className="flex gap-2">
                                            <Button
                                                size="sm"
                                                className="flex-1 text-xs sm:text-sm h-8 sm:h-9"
                                                onClick={() => addToCart(product.id)}
                                                disabled={!product.inStock}
                                            >
                                                <ShoppingCart className="h-3 w-3 sm:h-4 sm:w-4 mr-1 flex-shrink-0" />
                                                <span className="truncate">
                                                    {cartSet.has(product.id) ? (
                                                        <>
                                                            <span className="hidden sm:inline">Səbətdə var</span>
                                                            <span className="sm:hidden">Var</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <span className="hidden sm:inline">Səbət</span>
                                                            <span className="sm:hidden">Əlavə</span>
                                                        </>
                                                    )}
                                                </span>
                                            </Button>

                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="h-8 sm:h-9 w-8 sm:w-9 p-0 flex-shrink-0"
                                                onClick={() => toggleWishlist(product.id)}
                                            >
                                                <svg
                                                    viewBox="0 0 24 24"
                                                    fill="currentColor"
                                                    className={
                                                        wishlistSet.has(product.id)
                                                            ? 'h-4 w-4 text-red-500 transition-all duration-200 scale-110'
                                                            : 'h-4 w-4 text-gray-400 hover:text-red-500 transition-colors duration-200'
                                                    }
                                                >
                                                    <path d="M12 21s-6.716-4.297-9.193-7.39C.434 10.114 1.164 6.72 3.88 5.232a5.002 5.002 0 0 1 6.152.948L12 7.5l1.968-1.32a5.002 5.002 0 0 1 6.152-.948c2.715 1.488 3.446 4.882 1.073 8.378C18.716 16.703 12 21 12 21z" />
                                                </svg>
                                            </Button>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))
                    )}
                </div>
                {/* Pagination Controls */}
                {totalPages > 1 && (
                    <div className="flex flex-col sm:flex-row items-center justify-between space-y-4 sm:space-y-0 mt-8">
                        <div className="text-sm text-gray-600">
                            Cəmi {filteredProducts.length} məhsul - Səhifə {currentPage} / {totalPages}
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
                                            className="w-8 h-8 sm:w-10 sm:h-10 p-0 text-xs sm:text-sm"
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
                {products.length === 0 && (
                    <div className="text-center py-12">
                        <p className="text-gray-500">Hazırda heç bir məhsul yoxdur</p>
                    </div>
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

export default function Marketplace() {
    return (
        <Suspense fallback={
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
            </div>
        }>
            <MarketplaceContent />
        </Suspense>
    )
}