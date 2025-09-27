'use client'
import { MessageSquare, Package, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
    SheetFooter
} from '@/components/ui/sheet'
import {
    ShoppingCart,
    Plus,
    Minus,
    Trash2
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { useCart } from '@/contexts/CartContext'
const ch = typeof window !== 'undefined' ? new BroadcastChannel('counts') : null
interface PendingOrder {
    id: string
    status: string
    total: number
    createdAt: string
    items: Array<{
        id: string
        quantity: number
        price: number
        product: {
            id: string
            name: string
            price: number
            imageUrl?: string
        }
    }>
}

interface CartItem {
    id: string
    product: {
        id: string
        name: string
        price: number
        sku?: string
        hasDiscount?: boolean
        discountedPrice?: number
        imageUrl?: string
        category: {
            name: string
        }
    }
    quantity: number
}

interface LoggedUser {
    id: string
    username: string
    name?: string
    phoneNumbers?: { number: string }[]
}

interface CartSidebarProps {
    children: React.ReactNode
}

export function CartSidebar({ children }: CartSidebarProps) {
    const [isOpen, setIsOpen] = useState(false)
    const [cartItems, setCartItems] = useState<CartItem[]>([])
    const [loading, setLoading] = useState(false)
    const [currentUser, setCurrentUser] = useState<LoggedUser | null>(null)
    const [tempQuantities, setTempQuantities] = useState<Record<string, number>>({})
    const [pendingOrder, setPendingOrder] = useState<PendingOrder | null>(null)
    const { toast } = useToast()
    const { updateCartCount } = useCart()

    useEffect(() => {
        if (isOpen) {
            fetchCartItems()
            fetchUser()
            fetchPendingOrder()
        }
    }, [isOpen])

    useEffect(() => {
        const newTempQuantities: Record<string, number> = {}
        cartItems.forEach(item => {
            newTempQuantities[item.id] = item.quantity
        })
        setTempQuantities(newTempQuantities)
    }, [cartItems])

    const fetchUser = async () => {
        try {
            const res = await fetch('/api/auth/me')
            if (res.ok) {
                const data = await res.json()
                setCurrentUser(data as LoggedUser)
            }
        } catch {}
    }

    const fetchCartItems = async () => {
        try {
            setLoading(true)
            const response = await fetch('/api/cart')
            if (response.ok) {
                const data = await response.json()
                setCartItems(data)
            }
        } catch (error) {
            console.error('Error fetching cart items:', error)
        } finally {
            setLoading(false)
        }
    }

    const updateQuantity = async (itemId: string, newQuantity: number) => {
        if (newQuantity < 1) return
        try {
            const response = await fetch(`/api/cart/${itemId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ quantity: newQuantity }),
            })
            if (response.ok) {
                const result = await response.json()
                await fetchCartItems()
                updateCartCount()

                // If pending order was updated, refresh it too
                if (result.pendingOrderUpdated) {
                    await fetchPendingOrder()
                    toast({
                        title: "Gözləyən sifariş yeniləndi",
                        description: "Sifarişiniz admin panelində yeniləndi"
                    })
                } else {
                    toast({ title: "Səbət yeniləndi", description: "Məhsul miqdarı dəyişdirildi" })
                }

                ch?.postMessage('refresh-counts')
            }
        } catch (error) {
            console.error('Error updating cart item:', error)
        }
    }

    const removeItem = async (itemId: string) => {
        try {
            const response = await fetch(`/api/cart/${itemId}`, {
                method: 'DELETE',
            })
            if (response.ok) {
                await fetchCartItems()
                await fetchPendingOrder() // Refresh pending order too
                updateCartCount()
                ch?.postMessage('refresh-counts')
                toast({ title: "Məhsul silindi", description: "Məhsul səbətdən silindi" })
            }
        } catch (error) {
            console.error('Error removing cart item:', error)
        }
    }

    const getUnitPrice = (p: CartItem['product']) =>
        p.hasDiscount && typeof p.discountedPrice === 'number'
          ? p.discountedPrice
          : p.price
      
    const getLineTotal = (item: CartItem) =>
        getUnitPrice(item.product) * item.quantity
    
    const getTotalPrice = () => {
        return cartItems.reduce((total, item) => total + getLineTotal(item), 0)
    }

    const getTotalItems = () => {
        return cartItems.reduce((total, item) => total + item.quantity, 0)
    }

    const fetchPendingOrder = async () => {
        try {
            const response = await fetch('/api/orders?status=PENDING')
            if (response.ok) {
                const orders = await response.json()
                const userPendingOrder = orders.find((order: any) => order.status === 'PENDING')
                setPendingOrder(userPendingOrder || null)
            }
        } catch (error) {
            console.error('Error fetching pending order:', error)
        }
    }

    const handleInternalOrder = async () => {
        const confirmed = window.confirm(
            "Daxili sifariş yaratmağa əminsinizmi? Sifariş admin tərəfindən təsdiqlənənə qədər gözləyəcək."
        )
        if (!confirmed) return
        try {
            const response = await fetch('/api/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ orderType: 'INTERNAL' })
            })
            if (response.ok) {
                const order = await response.json()
                setPendingOrder(order)
                await fetchCartItems()
                updateCartCount()
                ch?.postMessage('refresh-counts')
                toast({
                    title: "Sifariş yaradıldı",
                    description: "Sifarişiniz admin tərəfindən baxılmaq üçün göndərildi"
                })
            } else {
                const error = await response.json()
                toast({
                    title: "Xəta",
                    description: error.error || "Sifariş yaradarkən xəta baş verdi",
                    variant: "destructive"
                })
            }
        } catch (error) {
            console.error('Error creating internal order:', error)
            toast({
                title: "Xəta",
                description: "Sifariş yaradarkən xəta baş verdi",
                variant: "destructive"
            })
        }
    }

    // Update your handleCheckout function to create WhatsApp order in database
    const handleCheckout = async () => {
        const confirmed = window.confirm(
            "Sifarişi tamamlamağa əminsinizmi? Sifariş tamamlandıqda səbət boşaldılacaq!"
        )
        if (!confirmed) return
        // First create the WhatsApp order in database
        try {
            await fetch('/api/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ orderType: 'WHATSAPP' })
            })
        } catch (error) {
            console.error('Error creating WhatsApp order record:', error)
        }
        // Then proceed with existing WhatsApp logic
        const total = getTotalPrice().toFixed(2)
        const orderDate = new Date().toLocaleString('az-AZ', { hour12: false })
        const fullName =
            (currentUser?.name && currentUser.name.trim().length > 0)
                ? currentUser.name
                : (currentUser?.username || 'İstifadəçi')
        const phone = currentUser?.phoneNumbers?.[0]?.number || '-'
        const lines: string[] = []
        lines.push(`*Salam hərvaxtınız xeyir, mən bu məhsulları sifariş etmək istəyirəm:*`)
        lines.push('')
        lines.push(`Tarix: ${orderDate}`)
        lines.push(`Müştəri: ${fullName}`)
        lines.push(`Telefon: ${phone}`)
        lines.push('')
        lines.push('Məhsullar:')
        cartItems.forEach(item => {
            const sku = item.product.sku ? ` (Kod: ${item.product.sku})` : ''
            const unit = getUnitPrice(item.product)
            const lineTotal = (unit * item.quantity).toFixed(2)
            const discountTag = item.product.hasDiscount ? ' (endirimli)' : ''
            lines.push(`• ${item.product.name}${sku}${discountTag} - ${item.quantity} ədəd - ${lineTotal}₼`)
        })
        lines.push('')
        lines.push(`Cəmi: ${getTotalPrice().toFixed(2)}₼`)
        const whatsappText = encodeURIComponent(lines.join('\n'))
        const baseUrl = 'https://wa.me/994512011125'
        const url = `${baseUrl}?text=${whatsappText}`
        clearCart()
        window.open(url, '_blank')
    }

    const clearCart = async () => {
        try {
            for (const item of cartItems) {
                await fetch(`/api/cart/${item.id}`, {
                    method: 'DELETE',
                })
            }
            await fetchCartItems()
            updateCartCount()
            ch?.postMessage('refresh-counts')
        } catch (error) {
            console.error('Error clearing cart:', error)
        }
    }

    const handleAddToCart = async (productId: string, quantity: number = 1) => {
        try {
            const response = await fetch('/api/cart/add', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ productId, quantity })
            })
            if (response.ok) {
                const result = await response.json()

                if (result.addedToPendingOrder) {
                    // Item was added to pending order, refresh pending order data
                    await fetchPendingOrder()
                    toast({
                        title: "Gözləyən sifarişə əlavə edildi",
                        description: "Məhsul mövcud gözləyən sifarişinizə əlavə edildi"
                    })
                } else {
                    // Item was added to cart normally
                    await fetchCartItems()
                    updateCartCount()
                    ch?.postMessage('refresh-counts')
                    toast({
                        title: "Səbətə əlavə edildi",
                        description: "Məhsul səbətə əlavə edildi"
                    })
                }
            }
        } catch (error) {
            console.error('Error adding to cart:', error)
            toast({
                title: "Xəta",
                description: "Məhsulu əlavə edərkən xəta baş verdi",
                variant: "destructive"
            })
        }
    }

    return (
        <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild>
                <div className="relative">
                    {children}
                    {getTotalItems() > 0 && (
                        <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center animate-pulse min-w-[20px]">
                            {getTotalItems() > 99 ? '99+' : getTotalItems()}
                        </span>
                    )}
                </div>
            </SheetTrigger>
            <SheetContent className="w-full sm:max-w-lg flex flex-col h-full">
                <SheetHeader className="flex-shrink-0 pb-4 border-b">
                    <SheetTitle className="flex items-center gap-2 text-base sm:text-lg">
                        <ShoppingCart className="h-4 w-4 sm:h-5 sm:w-5" />
                        <span className="truncate">Səbət ({getTotalItems()} məhsul)</span>
                    </SheetTitle>
                    <SheetDescription className="text-sm">
                        Səbətinizdəki məhsullar
                    </SheetDescription>
                </SheetHeader>
                
                <div className="flex-1 overflow-y-auto py-4 min-h-0">
                    {loading ? (
                        <div className="flex items-center justify-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                        </div>
                    ) : cartItems.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-center px-4">
                            <ShoppingCart className="h-12 w-12 sm:h-16 sm:w-16 text-gray-300 mb-4" />
                            <p className="text-gray-500 mb-2 text-sm sm:text-base">Səbətiniz boşdur</p>
                            <p className="text-xs sm:text-sm text-gray-400">Mağazada məhsullara baxın</p>
                        </div>
                    ) : (
                        <div className="space-y-3 px-1">
                            {cartItems.map((item) => (
                                <div key={item.id} className="bg-gray-50 p-3 sm:p-4 rounded-lg">
                                    {/* Mobile Layout */}
                                    <div className="sm:hidden">
                                        <div className="flex items-start space-x-3 mb-3">
                                            <div className="flex-shrink-0 w-12 h-12">
                                                {item.product.imageUrl ? (
                                                    <img
                                                        src={item.product.imageUrl}
                                                        alt={item.product.name}
                                                        className="w-full h-full object-cover rounded-md"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full bg-gray-200 rounded-md flex items-center justify-center">
                                                        <Package className="h-4 w-4 text-gray-400" />
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h3 className="font-medium text-sm text-gray-900 line-clamp-2 leading-tight">
                                                    {item.product.name}
                                                </h3>
                                                <p className="text-xs text-gray-500 mt-1">
                                                    {item.product.category?.name}
                                                </p>
                                            </div>
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                onClick={() => removeItem(item.id)}
                                                className="h-6 w-6 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                                            >
                                                <X className="h-3 w-3" />
                                            </Button>
                                        </div>
                                        
                                        <div className="flex items-center justify-between">
                                            <div className="text-sm">
                                                {item.product.hasDiscount && typeof item.product.discountedPrice === 'number' ? (
                                                    <div className="flex flex-col">
                                                        <span className="font-semibold text-red-600">
                                                            {item.product.discountedPrice.toFixed(2)}₼
                                                        </span>
                                                        <span className="text-xs text-gray-400 line-through">
                                                            {item.product.price.toFixed(2)}₼
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <span className="font-semibold text-gray-900">
                                                        {item.product.price.toFixed(2)}₼
                                                    </span>
                                                )}
                                            </div>
                                            
                                            <div className="flex items-center space-x-1">
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                                    disabled={item.quantity <= 1}
                                                    className="h-7 w-7 p-0"
                                                >
                                                    <Minus className="h-3 w-3" />
                                                </Button>
                                                <input
                                                    type="number"
                                                    min="1"
                                                    step="1"
                                                    value={tempQuantities[item.id] || 1}
                                                    onChange={(e) => {
                                                        const value = parseInt(e.target.value) || 1;
                                                        setTempQuantities(prev => ({ ...prev, [item.id]: value }));
                                                    }}
                                                    onBlur={() => {
                                                        updateQuantity(item.id, tempQuantities[item.id]);
                                                    }}
                                                    onKeyPress={(e) => {
                                                        if (e.key === 'Enter') {
                                                            updateQuantity(item.id, tempQuantities[item.id]);
                                                            e.currentTarget.blur();
                                                        }
                                                    }}
                                                    className="h-7 w-12 text-center text-xs font-medium border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                />
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                                    className="h-7 w-7 p-0"
                                                >
                                                    <Plus className="h-3 w-3" />
                                                </Button>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Desktop Layout */}
                                    <div className="hidden sm:flex items-center space-x-4">
                                        <div className="flex-shrink-0 w-16 h-16">
                                            {item.product.imageUrl ? (
                                                <img
                                                    src={item.product.imageUrl}
                                                    alt={item.product.name}
                                                    className="w-full h-full object-cover rounded-md"
                                                />
                                            ) : (
                                                <div className="w-full h-full bg-gray-200 rounded-md flex items-center justify-center">
                                                    <Package className="h-6 w-6 text-gray-400" />
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h3 className="font-medium text-sm text-gray-900 line-clamp-2">
                                                {item.product.name}
                                            </h3>
                                            <p className="text-sm text-gray-500">
                                                {item.product.category?.name}
                                            </p>
                                            <div className="mt-1">
                                                {item.product.hasDiscount && typeof item.product.discountedPrice === 'number' ? (
                                                    <>
                                                        <span className="text-lg font-semibold text-red-600">
                                                            {item.product.discountedPrice.toFixed(2)}₼
                                                        </span>
                                                        <span className="text-sm text-gray-400 line-through ml-2">
                                                            {item.product.price.toFixed(2)}₼
                                                        </span>
                                                    </>
                                                ) : (
                                                    <span className="text-lg font-semibold text-gray-900">
                                                        {item.product.price.toFixed(2)}₼
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                                disabled={item.quantity <= 1}
                                                className="h-8 w-8 p-0"
                                            >
                                                <Minus className="h-3 w-3" />
                                            </Button>
                                            <input
                                                type="number"
                                                min="1"
                                                step="1"
                                                value={tempQuantities[item.id] || 1}
                                                onChange={(e) => {
                                                    const value = parseInt(e.target.value) || 1;
                                                    setTempQuantities(prev => ({ ...prev, [item.id]: value }));
                                                }}
                                                onBlur={() => {
                                                    updateQuantity(item.id, tempQuantities[item.id]);
                                                }}
                                                onKeyPress={(e) => {
                                                    if (e.key === 'Enter') {
                                                        updateQuantity(item.id, tempQuantities[item.id]);
                                                        e.currentTarget.blur();
                                                    }
                                                }}
                                                className="h-8 w-16 text-center text-sm font-medium border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            />
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                                className="h-8 w-8 p-0"
                                            >
                                                <Plus className="h-3 w-3" />
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="destructive"
                                                onClick={() => removeItem(item.id)}
                                                className="h-8 w-8 p-0 ml-2"
                                            >
                                                <X className="h-3 w-3" />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
                
                {pendingOrder ? (
                    // Show pending order status
                    <div className="flex-shrink-0 border-t pt-4 space-y-4 bg-yellow-50 px-4 pb-4">
                        <div className="text-center">
                            <div className="text-lg font-semibold text-yellow-800 mb-2">
                                Gözləyən Sifariş
                            </div>
                            <div className="text-sm text-yellow-700 mb-2">
                                Sifarişiniz admin tərəfindən baxılır
                            </div>
                            <div className="text-xl font-bold text-yellow-900">
                                {pendingOrder.total.toFixed(2)}₼
                            </div>
                            <div className="text-xs text-yellow-600 mt-1">
                                {new Date(pendingOrder.createdAt).toLocaleString('az-AZ')}
                            </div>
                        </div>
                    </div>
                ) : cartItems.length > 0 ? (
                    // Show checkout buttons
                    <div className="flex-shrink-0 border-t pt-4 space-y-4 bg-white px-4 pb-4">
                        <div className="flex justify-between items-center py-2">
                            <div className="text-sm text-gray-600">Cəmi</div>
                            <div className="text-2xl font-bold text-gray-900">
                                {getTotalPrice().toFixed(2)}₼
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Button
                                onClick={handleInternalOrder}
                                className="w-full h-12 text-sm sm:text-base rounded-md bg-blue-600 hover:bg-blue-700"
                                size="lg"
                            >
                                <Package className="h-4 w-4 mr-2 flex-shrink-0" />
                                <span className="truncate">Daxili Sifariş Ver</span>
                            </Button>

                            <Button
                                onClick={handleCheckout}
                                variant="outline"
                                className="w-full h-12 text-sm sm:text-base rounded-md bg-green-500 hover:bg-green-700 text-white hover:text-white"
                                size="lg"
                            >
                                <MessageSquare className="h-4 w-4 mr-2 flex-shrink-0" />
                                <span className="truncate">WhatsApp ilə Sifariş Ver</span>
                            </Button>
                        </div>
                    </div>
                ) : null}
            </SheetContent>
        </Sheet>
    )
}