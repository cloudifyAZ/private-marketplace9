'use client'

import { Package } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger
} from '@/components/ui/sheet'
import {
    Heart,
    X,
    ShoppingCart,
    Trash2
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { useCart } from '@/contexts/CartContext'

const ch = typeof window !== 'undefined' ? new BroadcastChannel('counts') : null

interface WishlistItem {
    id: string
    product: {
        id: string
        name: string
        price: number
        inStock?: boolean
        imageUrl?: string
        category: {
            name: string
        }
    }
}

interface WishlistSidebarProps {
    children: React.ReactNode
}

export function WishlistSidebar({ children }: WishlistSidebarProps) {
    const [isOpen, setIsOpen] = useState(false)
    const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([])
    const [loading, setLoading] = useState(false)
    const { toast } = useToast()
    const { updateWishlistCount, updateCartCount } = useCart()

    useEffect(() => {
        if (isOpen) {
            fetchWishlistItems()
        }
    }, [isOpen])

    const fetchWishlistItems = async () => {
        try {
            setLoading(true)
            const response = await fetch('/api/wishlist')
            if (response.ok) {
                const data = await response.json()
                setWishlistItems(data)
            }
        } catch (error) {
            console.error('Error fetching wishlist items:', error)
        } finally {
            setLoading(false)
        }
    }

    const removeItem = async (productId: string) => {
        try {
            const response = await fetch(`/api/wishlist/${productId}`, {
                method: 'DELETE',
            })

            if (response.ok) {
                await fetchWishlistItems()
                updateWishlistCount()
                ch?.postMessage('refresh-counts')
                ch?.postMessage({ type: 'wishlist-removed', productId })
                toast({
                    title: "Məhsul silindi",
                    description: "Məhsul istək siyahısından silindi",
                })
            }
        } catch (error) {
            console.error('Error removing wishlist item:', error)
        }
    }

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
            }
        } catch (error) {
            console.error('Error adding to cart:', error)
        }
    }

    return (
        <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild>
                <div className="relative">
                    {children}
                    {wishlistItems.length > 0 && (
                        <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center animate-pulse">
                            {wishlistItems.length}
                        </span>
                    )}
                </div>
            </SheetTrigger>
            <SheetContent className="w-full sm:max-w-lg">
                <SheetHeader>
                    <SheetTitle className="flex items-center gap-2">
                        <Heart className="h-5 w-5" />
                        İstək Siyahısı ({wishlistItems.length} məhsul)
                    </SheetTitle>
                    <SheetDescription>
                        Bəyəndiyiniz məhsullar
                    </SheetDescription>
                </SheetHeader>

                <div className="flex-1 overflow-y-auto pr-2">
                    {loading ? (
                        <div className="flex items-center justify-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                        </div>
                    ) : wishlistItems.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                            <Heart className="h-16 w-16 text-gray-300 mb-4" />
                            <p className="text-gray-500 mb-2">İstək siyahınız boşdur</p>
                            <p className="text-sm text-gray-400">Bəyəndiyiniz məhsulları buraya əlavə edin</p>
                        </div>
                    ) : (
                        <div className="space-y-4 py-4">
                            {wishlistItems.map((item) => (
                                <div key={item.id} className="flex items-center space-x-4 bg-gray-50 p-4 rounded-lg">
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
                                        <h3 className="font-medium text-sm text-gray-900 truncate">
                                            {item.product.name}
                                        </h3>
                                        <p className="text-sm text-gray-500">
                                            {item.product.category?.name}
                                        </p>
                                        <p className="text-lg font-semibold text-gray-900">
                                            {item.product.price.toFixed(2)}₼
                                        </p>
                                    </div>
                                    <div className="flex flex-col space-y-2">
                                        <Button
                                            size="sm"
                                            onClick={() => addToCart(item.product.id)}
                                            className="text-xs px-3"
                                            disabled={item.product.inStock === false}
                                            variant={item.product.inStock === false ? 'outline' : 'default'}
                                        >
                                            <ShoppingCart className="h-3 w-3 mr-1" />
                                            {item.product.inStock === false ? 'Stokda yoxdur' : 'Səbətə At'}
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => removeItem(item.product.id)}
                                            className="text-xs px-3"
                                        >
                                            <X className="h-3 w-3 mr-1" />
                                            Sil
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </SheetContent>
        </Sheet>
    )
}