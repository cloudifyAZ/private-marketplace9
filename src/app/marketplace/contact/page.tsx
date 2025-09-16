'use client'
import { useEffect, useState } from 'react'
import { useCart } from '@/contexts/CartContext'
const ch = typeof window !== 'undefined' ? new BroadcastChannel('counts') : null
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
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
    PackageOpen,
    Info,
    UserCog,
    LogOut,
    Search,
    Menu,
    Target,
    X,
    ArrowLeft,
    Mail,
    Phone,
    MapPin,
    Clock,
    Send,
    MessageSquare,
    Globe
} from 'lucide-react'
interface User {
    id: string
    username: string
    name?: string
    email?: string
    role: string
}
export default function ContactPage() {
    const [user, setUser] = useState<User | null>(null)
    const [loading, setLoading] = useState(true)
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        subject: '',
        message: ''
    })
    const [isSubmitting, setIsSubmitting] = useState(false)
    const router = useRouter()
    const { cartCount, wishlistCount, updateCartCount, updateWishlistCount } = useCart()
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

    // counters come from CartContext; no local fetch

    // removed local count fetchers

    const fetchUser = async () => {
        try {
            const response = await fetch('/api/auth/me')
            if (response.ok) {
                const data = await response.json()
                setUser(data)
                // Pre-fill form with user data if available
                setFormData(prev => ({
                    ...prev,
                    name: data.user?.name || data.user?.username || '',
                    email: data.user?.email || ''
                }))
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

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsSubmitting(true)
        try {
            // In a real application, you would send this to your backend API
            // For now, we'll just simulate a successful submission
            setTimeout(() => {
                alert('Mesajınız uğurla göndərildi! Tezliklə sizinlə əlaqə saxlayacağıq.')
                setFormData({
                    name: user?.name || user?.username || '',
                    email: user?.email || '',
                    subject: '',
                    message: ''
                })
                setIsSubmitting(false)
            }, 1000)
        } catch (error) {
            console.error('Error submitting form:', error)
            alert('Mesajı göndərərkən xəta baş verdi. Zəhmət olmasa yenidən cəhd edin.')
            setIsSubmitting(false)
        }
    }

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target
        setFormData(prev => ({
            ...prev,
            [name]: value
        }))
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
                                    className={`font-medium transition-colors duration-200 ${item.href === '/marketplace/contact'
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
                                    className={`flex items-center px-4 py-3 rounded-lg font-medium transition-all duration-200 transform hover:scale-105 ${item.href === '/marketplace/contact'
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
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">Əlaqə</h1>
                    <p className="text-gray-600">Bizimlə əlaqə saxlayın və suallarınızı cavablandıraq</p>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Contact Form */}
                    <div>
                        <Card>
                            <CardHeader>
                                <CardTitle>Bizimlə Əlaqə</CardTitle>
                                <CardDescription>
                                    Mesajınızı göndərin və bizim komandamız sizinlə tezliklə əlaqə saxlayacaq
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <form onSubmit={handleSubmit} className="space-y-4">
                                    <div>
                                        <Label htmlFor="name">Adınız</Label>
                                        <Input
                                            id="name"
                                            name="name"
                                            type="text"
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            placeholder="Adınızı daxil edin"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="email">E-poçt</Label>
                                        <Input
                                            id="email"
                                            name="email"
                                            type="email"
                                            value={formData.email}
                                            onChange={handleInputChange}
                                            placeholder="E-poçt ünvanınızı daxil edin"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="subject">Mövzu</Label>
                                        <Input
                                            id="subject"
                                            name="subject"
                                            type="text"
                                            value={formData.subject}
                                            onChange={handleInputChange}
                                            placeholder="Mesajın mövzusu"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="message">Mesaj</Label>
                                        <Textarea
                                            id="message"
                                            name="message"
                                            value={formData.message}
                                            onChange={handleInputChange}
                                            placeholder="Mesajınızı daxil edin"
                                            rows={5}
                                            required
                                        />
                                    </div>
                                    <Button type="submit" className="w-full" disabled={isSubmitting}>
                                        {isSubmitting ? 'Göndərilir...' : (
                                            <>
                                                <Send className="h-4 w-4 mr-2" />
                                                Mesaj Göndər
                                            </>
                                        )}
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>
                    </div>
                    {/* Contact Information */}
                    <div className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Əlaqə Məlumatları</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-start">
                                    <Mail className="h-5 w-5 text-blue-500 mr-3 mt-0.5" />
                                    <div>
                                        <h3 className="font-medium">E-poçt</h3>
                                        <p className="text-gray-600">info@private.az</p>
                                    </div>
                                </div>
                                <div className="flex items-start">
                                    <Phone className="h-5 w-5 text-green-500 mr-3 mt-0.5" />
                                    <div>
                                        <h3 className="font-medium">Telefon</h3>
                                        <p className="text-gray-600">+994 12 345 67 89</p>
                                    </div>
                                </div>
                                <div className="flex items-start">
                                    <MapPin className="h-5 w-5 text-red-500 mr-3 mt-0.5" />
                                    <div>
                                        <h3 className="font-medium">Ünvan</h3>
                                        <p className="text-gray-600">Bakı şəhəri, Nizami rayonu, Nizami küçəsi 123</p>
                                    </div>
                                </div>
                                <div className="flex items-start">
                                    <Clock className="h-5 w-5 text-yellow-500 mr-3 mt-0.5" />
                                    <div>
                                        <h3 className="font-medium">İş Vaxtı</h3>
                                        <p className="text-gray-600">Bazar ertəsi - Cümə: 09:00 - 18:00</p>
                                        <p className="text-gray-600">Şənbə: 10:00 - 16:00</p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader>
                                <CardTitle>Sosial Media</CardTitle>
                                <CardDescription>
                                    Sosial media hesablarımızdan bizi izləyin
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="flex space-x-4">
                                    <Button variant="outline" size="sm">
                                        Facebook
                                    </Button>
                                    <Button variant="outline" size="sm">
                                        Instagram
                                    </Button>
                                    <Button variant="outline" size="sm">
                                        LinkedIn
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader>
                                <CardTitle>Tez-tez Soruşulan Suallar</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div>
                                    <h3 className="font-medium">Sifarişlər neçə günə çatdırılır?</h3>
                                    <p className="text-gray-600 text-sm">
                                        Sifarişlər adətən 1-3 iş günü ərzində çatdırılır.
                                    </p>
                                </div>
                                <div>
                                    <h3 className="font-medium">Geri qaytarma siyasətiniz nədir?</h3>
                                    <p className="text-gray-600 text-sm">
                                        Məhsulları alındığı gündən etibarən 14 gün ərzində geri qaytara bilərsiniz.
                                    </p>
                                </div>
                                <div>
                                    <h3 className="font-medium">Necə ödəniş edə bilərəm?</h3>
                                    <p className="text-gray-600 text-sm">
                                        Kartla, nağd və ya köçürmə yolu ilə ödəniş edə bilərsiniz.
                                    </p>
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