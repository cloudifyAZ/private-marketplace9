'use client'
import { useEffect, useState } from 'react'
import { useCart } from '@/contexts/CartContext'
const ch = typeof window !== 'undefined' ? new BroadcastChannel('counts') : null
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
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
    Search,
    PackageOpen,
    Menu,
    X,
    ArrowLeft,
    Building,
    Users,
    Award,
    Target,
    Info
} from 'lucide-react'
interface User {
    id: string
    username: string
    name?: string
    email?: string
    role: string
}
export default function AboutPage() {
    const [user, setUser] = useState<User | null>(null)
    const [loading, setLoading] = useState(true)
    const router = useRouter()
    const { cartCount, wishlistCount } = useCart()
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

    // Navigation items
    const navigationItems = [
        { href: '/marketplace', label: 'Məhsullar', icon: ShoppingCart },
        { href: '/marketplace/orders', label: 'Sifarişlərim', icon: PackageOpen },
        { href: '/marketplace/about', label: 'Haqqımızda', icon: Info },
        { href: '/marketplace/contact', label: 'Əlaqə', icon: Target },
    ]

    useEffect(() => {
        fetchUser()
    }, [])

    // header counters from CartContext

    // removed local counter fetchers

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
                                    className={`font-medium transition-colors duration-200 ${item.href === '/marketplace/about'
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
                                    className={`flex items-center px-4 py-3 rounded-lg font-medium transition-all duration-200 transform hover:scale-105 ${item.href === '/marketplace/about'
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
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-900 mb-4">Haqqımızda</h1>
                    <p className="text-gray-600 max-w-3xl">
                        Private - keyfiyyətli məhsullar və müştəri xidməti ilə fərqlənən öndəgəlmiş e-ticarət platformasıdır.
                    </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900 mb-4">Missiyamız</h2>
                        <p className="text-gray-600 mb-4">
                            Müştərilərimizə ən yüksək keyfiyyətli məhsulları əlçatan qiymətlərlə təqdim etmək və alış-veriş təcrübələrini asanlaşdırmaqdır.
                        </p>
                        <p className="text-gray-600">
                            Hər bir müştərinin ehtiyaclarını anlayaraq, onlara şəxsi və peşəkar xidmət göstəririk.
                        </p>
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900 mb-4">Viziyonumuz</h2>
                        <p className="text-gray-600 mb-4">
                            Ölkədə ən etibarlı və seçilən e-ticarət platforması olaraq, innovasiya və keyfiyyətlə müştərilərimizin həyatını asanlaşdırmaq.
                        </p>
                        <p className="text-gray-600">
                            Davamlı inkişaf və texnologiyaları tətbiq edərək, sənayemizdə lider mövqe tutmaq.
                        </p>
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                    <Card className="text-center">
                        <CardHeader>
                            <Building className="h-12 w-12 text-blue-500 mx-auto mb-2" />
                            <CardTitle>Etibarlılıq</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-gray-600">
                                Bütün məhsullarımızın orijinallığına və keyfiyyətinə zəmanət veririk.
                            </p>
                        </CardContent>
                    </Card>
                    <Card className="text-center">
                        <CardHeader>
                            <Users className="h-12 w-12 text-green-500 mx-auto mb-2" />
                            <CardTitle>Müştəri Məmnuniyyəti</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-gray-600">
                                Müştərilərimizin məmnuniyyəti bizim üçün ən prioritet məsələdir.
                            </p>
                        </CardContent>
                    </Card>
                    <Card className="text-center">
                        <CardHeader>
                            <Award className="h-12 w-12 text-yellow-500 mx-auto mb-2" />
                            <CardTitle>Keyfiyyət</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-gray-600">
                                Yalnız yüksək keyfiyyətli və yoxlanılmış məhsulları təqdim edirik.
                            </p>
                        </CardContent>
                    </Card>
                </div>
                <div className="bg-white rounded-lg shadow-sm p-8 mb-12">
                    <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">Dəyərlərimiz</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="flex items-start">
                            <Target className="h-6 w-6 text-blue-500 mr-3 mt-1" />
                            <div>
                                <h3 className="font-semibold text-lg mb-2">Şəffaflıq</h3>
                                <p className="text-gray-600">
                                    Bütün əməliyyatlarımızda şəffaflıq prinsipinə əməl edir, müştərilərimizə doğru və tam məlumat veririk.
                                </p>
                            </div>
                        </div>
                        <div className="flex items-start">
                            <Target className="h-6 w-6 text-green-500 mr-3 mt-1" />
                            <div>
                                <h3 className="font-semibold text-lg mb-2">İnnovasiya</h3>
                                <p className="text-gray-600">
                                    Davamlı olaraq yeniliklərə açıq, texnologiyaları tətbiq edən və prosesləri təkmilləşdirən bir şirkətik.
                                </p>
                            </div>
                        </div>
                        <div className="flex items-start">
                            <Target className="h-6 w-6 text-yellow-500 mr-3 mt-1" />
                            <div>
                                <h3 className="font-semibold text-lg mb-2">Məsuliyyət</h3>
                                <p className="text-gray-600">
                                    Cəmiyyətə və ətraf mühitə qarşı məsuliyyətli yanaşma nümayiş etdirir, davamlı inkişafa dəstək oluruq.
                                </p>
                            </div>
                        </div>
                        <div className="flex items-start">
                            <Target className="h-6 w-6 text-red-500 mr-3 mt-1" />
                            <div>
                                <h3 className="font-semibold text-lg mb-2">Əməkdaşlıq</h3>
                                <p className="text-gray-600">
                                    Müştərilər, təchizatçılar və iş ortaqıqları ilə uzunmüddətli və qarşılıqlı faydalı əməkdaşlıq qururuq.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="text-center">
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">Bizimlə Əlaqə</h2>
                    <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
                        Sualınız varsa və ya əlavə məlumat almaq istəyirsinizsə, bizimlə əlaqə saxlaya bilərsiniz.
                    </p>
                    <Link href="/marketplace/contact">
                        <Button size="lg">
                            Bizimlə Əlaqə Saxlayın
                        </Button>
                    </Link>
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