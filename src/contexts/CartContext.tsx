'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
const ch = typeof window !== 'undefined' ? new BroadcastChannel('counts') : null

interface CartContextType {
    cartCount: number
    wishlistCount: number
    updateCartCount: () => void
    updateWishlistCount: () => void
}

const CartContext = createContext<CartContextType | undefined>(undefined)

export function CartProvider({ children }: { children: ReactNode }) {
    const [cartCount, setCartCount] = useState(0)
    const [wishlistCount, setWishlistCount] = useState(0)

    const updateCartCount = async () => {
        try {
            const response = await fetch('/api/cart/count')
            if (response.ok) {
                const data = await response.json()
                setCartCount(data.count)
            }
        } catch (error) {
            console.error('Error fetching cart count:', error)
        }
    }

    const updateWishlistCount = async () => {
        try {
            const response = await fetch('/api/wishlist/count')
            if (response.ok) {
                const data = await response.json()
                setWishlistCount(data.count)
            }
        } catch (error) {
            console.error('Error fetching wishlist count:', error)
        }
    }

    useEffect(() => {
        updateCartCount()
        updateWishlistCount()

        if (ch) {
            const onMsg = (e: MessageEvent) => {
                if (e.data === 'refresh-counts') {
                    updateCartCount()
                    updateWishlistCount()
                }
            }
            ch.addEventListener('message', onMsg)
            return () => ch.removeEventListener('message', onMsg)
        }
    }, [])

    useEffect(() => {
        const onFocus = () => {
            updateCartCount()
            updateWishlistCount()
        }
        window.addEventListener('focus', onFocus)
        return () => window.removeEventListener('focus', onFocus)
    }, [])

    return (
        <CartContext.Provider value={{
            cartCount,
            wishlistCount,
            updateCartCount,
            updateWishlistCount
        }}>
            {children}
        </CartContext.Provider>
    )
}

export function useCart() {
    const context = useContext(CartContext)
    if (context === undefined) {
        throw new Error('useCart must be used within a CartProvider')
    }
    return context
}