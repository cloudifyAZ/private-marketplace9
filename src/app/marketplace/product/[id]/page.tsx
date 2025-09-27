'use client'
import { useEffect, useState, use } from 'react'
import { useRouter } from 'next/navigation'
import { useCart } from '@/contexts/CartContext'
const ch = typeof window !== 'undefined' ? new BroadcastChannel('counts') : null
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { CartSidebar } from '@/components/cart/CartSidebar'
import { WishlistSidebar } from '@/components/cart/WishlistSidebar'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import {
    ShoppingCart,
    Heart,
    User,
    UserCog,
    LogOut,
    ChevronDown,
    Search,
    Menu,
    X,
    PackageOpen,
    Target,
    ArrowLeft,
    Video,
    Play,
    Image as ImageIcon,
    ChevronRight,
    ChevronLeft,
    Package,
    Info,
    MessageSquare
} from 'lucide-react'
interface Product {
    id: string
    name: string
    description?: string
    price: number
    inStock: boolean
    sku?: string
    imageUrl?: string
    videoUrl?: string
    images?: ProductImage[]
    category?: {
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
// Update the component props to handle params as a Promise
interface ProductDetailPageProps {
    params: Promise<{ id: string }>
}
export default function ProductDetailPage({ params }: ProductDetailPageProps) {
    // Unwrap the params Promise
    const { id } = use(params)
    const [product, setProduct] = useState<Product | null>(null)
    const [user, setUser] = useState<User | null>(null)
    const [loading, setLoading] = useState(true)
    const router = useRouter()
    const { cartCount, wishlistCount, updateCartCount, updateWishlistCount } = useCart()
    const [isInWishlist, setIsInWishlist] = useState(false)
    
    // Check if product is in wishlist on mount and listen for sidebar removals
    useEffect(() => {
        const checkWishlist = async () => {
            try {
                const response = await fetch('/api/wishlist')
                if (response.ok) {
                    const data = await response.json()
                    const isInWishlist = data.some((item: any) => item.productId === product.id)
                    setIsInWishlist(isInWishlist)
                }
            } catch (error) {
                console.error('Error checking wishlist:', error)
            }
        }
        if (product?.id) {
            checkWishlist()
        }
        const onMsg = (e: MessageEvent) => {
            if ((e as any).data?.type === 'wishlist-removed' && (e as any).data.productId === product?.id) {
                setIsInWishlist(false)
            }
        }
        ch?.addEventListener('message', onMsg)
        return () => ch?.removeEventListener('message', onMsg)
    }, [product?.id])
    const [selectedImageIndex, setSelectedImageIndex] = useState(0)
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

    // Navigation items
    const navigationItems = [
        { href: '/marketplace', label: 'Məhsullar', icon: ShoppingCart },
        { href: '/marketplace/orders', label: 'Sifarişlərim', icon: PackageOpen },
        { href: '/marketplace/about', label: 'Haqqımızda', icon: Info },
        { href: '/marketplace/contact', label: 'Əlaqə', icon: Target },
    ]

    useEffect(() => {
        fetchProduct()
        fetchUser()
    }, [id])

    // counts from CartContext; no local fetch needed

    // remove local count fetchers

    const fetchProduct = async () => {
        try {
            console.log("Fetching product with ID:", id)
            const response = await fetch(`/api/products/${id}`)
            console.log("Response status:", response.status)
            if (!response.ok) {
                const errorData = await response.json()
                console.error("Response not OK:", errorData)
                router.push('/marketplace')
                return
            }
            const data = await response.json()
            console.log("Product data received:", data)
            if (!data || !data.id) {
                console.error("Invalid product data:", data)
                router.push('/marketplace')
                return
            }
            setProduct(data)
            setLoading(false)
        } catch (error) {
            console.error('Error fetching product:', error)
            setLoading(false)
            router.push('/marketplace')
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

    const [inCart, setInCart] = useState(false)
    
    // Check if product is in cart on mount
    useEffect(() => {
        const checkCart = async () => {
            try {
                const response = await fetch('/api/cart')
                if (response.ok) {
                    const data = await response.json()
                    const isInCart = data.some((item: any) => item.productId === product.id)
                    setInCart(isInCart)
                }
            } catch (error) {
                console.error('Error checking cart:', error)
            }
        }
        if (product?.id) {
            checkCart()
        }
    }, [product?.id])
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
                setInCart(true)
                updateCartCount()
                ch?.postMessage('refresh-counts')
                alert('Məhsul səbətə əlavə edildi')
            } else {
                const errorData = await response.json()
                alert(errorData.error || 'Məhsul səbətə əlavə edilə bilmədi')
            }
        } catch (error) {
            console.error('Error adding to cart:', error)
            alert('Məhsul səbətə əlavə edilə bilmədi')
        }
    }

    const toggleWishlist = async (productId: string) => {
        const method = isInWishlist ? 'DELETE' : 'POST'
        const url = isInWishlist ? `/api/wishlist/${productId}` : '/api/wishlist/add'
        const body = isInWishlist ? undefined : JSON.stringify({ productId })
        try {
            const res = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : undefined, body })
            if (res.ok) {
                setIsInWishlist(v => !v)
                updateWishlistCount()
                ch?.postMessage('refresh-counts')
            }
        } catch (e) {
            console.error('Wishlist toggle error', e)
        }
    }

    const nextImage = () => {
        if (allImages.length > 0) {
            setSelectedImageIndex((prevIndex) =>
                prevIndex === allImages.length - 1 ? 0 : prevIndex + 1
            )
        }
    }

    const prevImage = () => {
        if (allImages.length > 0) {
            setSelectedImageIndex((prevIndex) =>
                prevIndex === 0 ? allImages.length - 1 : prevIndex - 1
            )
        }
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

    if (!product) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <h1 className="text-2xl font-bold text-gray-900 mb-4">Məhsul tapılmadı</h1>
                    <Link href="/marketplace">
                        <Button>Mağazaya Qayıt</Button>
                    </Link>
                </div>
            </div>
        )
    }

    const allImages = [
        ...(product.imageUrl ? [product.imageUrl] : []),
        ...(product.images?.map(img => img.url) || [])
    ].filter((url, index, array) => array.indexOf(url) === index) // Remove duplicates
    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <header className="bg-white shadow-sm border-b sticky top-0 z-50">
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
                                    <DropdownMenuItem>
                                        <User className="h-4 w-4 mr-2" />
                                        Profil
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
            {/* Main content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 md:py-8">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
                    {/* Left column - Images and Video */}
                    <div className="space-y-4 md:space-y-6">
                        {/* Main image with navigation arrows */}
                        <div className="relative aspect-square rounded-xl overflow-hidden bg-gray-100 shadow-lg group">
                            {allImages.length > 0 ? (
                                <>
                                    <img
                                        src={allImages[selectedImageIndex]}
                                        alt={product.name}
                                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                    />
                                    {/* Navigation arrows */}
                                    {allImages.length > 1 && (
                                        <>
                                            <button
                                                onClick={prevImage}
                                                className="absolute left-3 top-1/2 transform -translate-y-1/2 bg-white/80 hover:bg-white text-gray-800 p-2 rounded-full shadow-md transition-all opacity-0 group-hover:opacity-100"
                                                aria-label="Previous image"
                                            >
                                                <ChevronLeft className="h-5 w-5" />
                                            </button>
                                            <button
                                                onClick={nextImage}
                                                className="absolute right-3 top-1/2 transform -translate-y-1/2 bg-white/80 hover:bg-white text-gray-800 p-2 rounded-full shadow-md transition-all opacity-0 group-hover:opacity-100"
                                                aria-label="Next image"
                                            >
                                                <ChevronRight className="h-5 w-5" />
                                            </button>
                                        </>
                                    )}
                                    {/* Image indicator dots */}
                                    {allImages.length > 1 && (
                                        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
                                            {allImages.map((_, index) => (
                                                <button
                                                    key={index}
                                                    className={`w-2 h-2 rounded-full transition-all ${index === selectedImageIndex
                                                        ? 'bg-white scale-125'
                                                        : 'bg-white/50'
                                                        }`}
                                                    onClick={() => setSelectedImageIndex(index)}
                                                    aria-label={`Go to image ${index + 1}`}
                                                />
                                            ))}
                                        </div>
                                    )}
                                </>
                            ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                    <ImageIcon className="h-12 w-12 text-gray-400" />
                                </div>
                            )}
                        </div>
                        {/* Thumbnail gallery */}
                        {allImages.length > 1 && (
                            <div className="grid grid-cols-4 gap-3">
                                {allImages.map((image, index) => (
                                    <div
                                        key={index}
                                        className={`aspect-square rounded-lg overflow-hidden bg-gray-100 cursor-pointer transition-all ${index === selectedImageIndex
                                            ? 'ring-2 ring-blue-500 ring-offset-2'
                                            : 'opacity-70 hover:opacity-100'
                                            }`}
                                        onClick={() => setSelectedImageIndex(index)}
                                    >
                                        <img
                                            src={image}
                                            alt={`${product.name} ${index + 1}`}
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                ))}
                            </div>
                        )}
                        {/* Video section */}
                        {product.videoUrl && (
                            <Card className="overflow-hidden border-0 shadow-lg">
                                <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50">
                                    <CardTitle className="flex items-center text-blue-700">
                                        <Video className="h-5 w-5 mr-2" />
                                        Məhsul Videosu
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <div className="aspect-video bg-black rounded-b-md overflow-hidden">
                                        {product.videoUrl.includes('youtube.com') || product.videoUrl.includes('youtu.be') ? (
                                            // YouTube video
                                            <iframe
                                                src={`https://www.youtube.com/embed/${product.videoUrl.split('v=')[1]?.split('&')[0] || product.videoUrl.split('/').pop()}`}
                                                className="w-full h-full"
                                                frameBorder="0"
                                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                allowFullScreen
                                                title="Product video"
                                            ></iframe>
                                        ) : product.videoUrl.includes('vimeo.com') ? (
                                            // Vimeo video
                                            <iframe
                                                src={`https://player.vimeo.com/video/${product.videoUrl.split('/').pop()}`}
                                                className="w-full h-full"
                                                frameBorder="0"
                                                allow="autoplay; fullscreen; picture-in-picture"
                                                allowFullScreen
                                                title="Product video"
                                            ></iframe>
                                        ) : (
                                            // Generic video link - just show a link
                                            <div className="w-full h-full flex flex-col items-center justify-center text-white">
                                                <Video className="h-12 w-12 mb-2" />
                                                <a
                                                    href={product.videoUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="flex items-center text-blue-400 hover:text-blue-300 px-4 py-2 bg-black/50 rounded-lg"
                                                >
                                                    <Play className="h-4 w-4 mr-1" />
                                                    Videonu izlə
                                                </a>
                                            </div>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </div>
                    {/* Right column - Product details */}
                    <div className="space-y-4 md:space-y-6">
                        <div className="bg-white p-4 md:p-6 rounded-xl shadow-lg">
                            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">{product.name}</h1>
                            {/* Add this section for SKU */}
                            {product.sku && (
                                <div className="text-sm text-gray-600 mb-3">
                                    Məhsul kodu: <span className="font-medium text-gray-900">{product.sku}</span>
                                </div>
                            )}
                            <div className="flex flex-wrap items-center gap-2 mb-4">
                                <Badge variant="secondary" className="mr-2">
                                    {product.category?.name || 'Kateqoriyasız'}
                                </Badge>
                                <Badge variant={product.inStock ? "default" : "secondary"} className="bg-green-100 text-green-800">
                                    {product.inStock ? 'Stokda var' : 'Stokda yoxdur'}
                                </Badge>
                            </div>
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 py-4 border-y">
                                {/* Price display */}
                                <div className="mb-4 sm:mb-0">
                                    {product.hasDiscount && product.discountedPrice ? (
                                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                                            <span className="text-2xl md:text-3xl font-bold text-red-600">
                                                {product.discountedPrice} ₼
                                            </span>
                                            <span className="text-lg md:text-xl text-gray-500 line-through">
                                                {product.price} ₼
                                            </span>
                                            <span className="bg-red-100 text-red-600 px-3 py-1 rounded-full text-sm font-medium self-start">
                                                ENDİRİM
                                            </span>
                                        </div>
                                    ) : (
                                        <span className="text-2xl md:text-3xl font-bold">{product.price} ₼</span>
                                    )}
                                </div>
                                <div className="flex space-x-2">
                                    <Button
                                        onClick={() => toggleWishlist(product.id)}
                                        variant="outline"
                                        size="sm"
                                        className="rounded-full"
                                    >
                                        <svg
                                            viewBox="0 0 24 24"
                                            fill="currentColor"
                                            className={
                                                isInWishlist
                                                    ? 'h-4 w-4 mr-1 text-red-600 transition-transform duration-200 -rotate-12'
                                                    : 'h-4 w-4 mr-1 text-gray-500'
                                            }
                                        >
                                            <path d="M12 21s-6.716-4.297-9.193-7.39C.434 10.114 1.164 6.72 3.88 5.232a5.002 5.002 0 0 1 6.152.948L12 7.5l1.968-1.32a5.002 5.002 0 0 1 6.152-.948c2.715 1.488 3.446 4.882 1.073 8.378C18.716 16.703 12 21 12 21z" />
                                        </svg>
                                        İstək siyahısı
                                    </Button>
                                </div>
                            </div>
                            {product.description && (
                                <div className="mb-6">
                                    <h2 className="text-lg font-semibold mb-3 text-gray-800">Məhsul Təsviri</h2>
                                    <p className="text-gray-700 leading-relaxed">{product.description}</p>
                                </div>
                            )}
                            <Button
                                onClick={() => addToCart(product.id)}
                                className="w-full py-4 md:py-6 text-lg font-medium rounded-xl"
                                disabled={!product.inStock}
                                size="lg"
                            >
                                {product.inStock ? (inCart ? 'Səbətdə var' : 'Səbətə əlavə et') : 'Stokda yoxdur'}
                            </Button>
                        </div>
                        {/* Additional product info */}
                        <Card className="border-0 shadow-lg overflow-hidden">
                            <CardHeader className="border-b">
                                <CardTitle className="text-gray-800">Məhsul Məlumatları</CardTitle>
                            </CardHeader>
                            <CardContent className="p-0 divide-y divide-gray-100">
                                {/* Category */}
                                <div className="flex items-center justify-between py-4 px-6">
                                    <span className="text-sm text-gray-600">Kateqoriya:</span>
                                    <Badge variant="outline" className="font-medium">
                                        {product.category?.name || 'Kateqoriyasız'}
                                    </Badge>
                                </div>

                                {/* SKU - Add this section */}
                                {product.sku && (
                                    <div className="flex items-center justify-between py-4 px-6">
                                        <span className="text-sm text-gray-600">Məhsulun kodu (SKU):</span>
                                        <span className="font-medium text-gray-900">{product.sku}</span>
                                    </div>
                                )}

                                {product.videoUrl && (
                                    <div className="flex items-center justify-between py-4 px-6">
                                        <span className="text-sm text-gray-600">Video:</span>
                                        <span className="flex items-center text-blue-600 font-medium">
                                            <Video className="h-4 w-4 mr-1" />
                                            Mövcuddur
                                        </span>
                                    </div>
                                )}

                                {allImages.length > 0 && (
                                    <div className="flex items-center justify-between py-4 px-6">
                                        <span className="text-sm text-gray-600">Şəkillər:</span>
                                        <span className="font-medium text-gray-900">{allImages.length} şəkil</span>
                                    </div>
                                )}

                                <div className="flex items-center justify-between py-4 px-6">
                                    <span className="text-sm text-gray-600">Stok vəziyyəti:</span>
                                    <span className={`font-medium ${product.inStock ? 'text-green-600' : 'text-red-600'}`}>
                                        {product.inStock ? 'Stokda var' : 'Stokda yoxdur'}
                                    </span>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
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
    )
}