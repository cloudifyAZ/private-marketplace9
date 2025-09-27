'use client'
import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { AdminProtection } from '@/components/AdminProtection'
import { Badge } from '@/components/ui/badge'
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
    Package,
    ArrowLeft,
    Save,
    User,
    LogOut,
    X,
    Users,
    Upload,
    Clock,
    PackageOpen,
    Video,
    Image as ImageIcon,
    PlusCircle,
    Search,
    UsersIcon,
    LayoutDashboard,
    FolderTree,
    ListTodo,
    Store,
    Menu,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    Filter,
    SortAsc,
    SortDesc,
    DollarSign,
    Calendar,
    ArrowUpDown
} from 'lucide-react'

interface Product {
    id: string
    name: string
    description?: string
    price: number
    inStock: boolean
    sku?: string
    categoryId: string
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
    isMainImage?: boolean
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

interface LoggedInUser {
    id: string
    username: string
    name?: string
    email?: string
    role: string
}

function AdminProductsContent() {
    const [products, setProducts] = useState<Product[]>([])
    const [categories, setCategories] = useState<Category[]>([])
    const [allCategories, setAllCategories] = useState<Category[]>([])
    const [loggedInUser, setLoggedInUser] = useState<LoggedInUser | null>(null)
    const [filterCategories, setFilterCategories] = useState<Category[]>([])
    const [loading, setLoading] = useState(true)
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const [editingProduct, setEditingProduct] = useState<Product | null>(null)
    const [user, setUser] = useState<LoggedInUser | null>(null)
    const [uploading, setUploading] = useState(false)
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        price: '',
        inStock: true,
        parentCategoryId: '',
        categoryId: '',
        imageUrl: '',
        videoUrl: '',
        sku: ''
    })
    const [imagePreview, setImagePreview] = useState<string | null>(null)
    const [selectedImages, setSelectedImages] = useState<File[]>([])
    const [imagePreviews, setImagePreviews] = useState<string[]>([])
    const [existingImages, setExistingImages] = useState<ProductImage[]>([])
    // NEW STATE VARIABLES FOR STAGED DELETION
    const [imagesMarkedForDeletion, setImagesMarkedForDeletion] = useState<Set<string>>(new Set());
    const [originalExistingImages, setOriginalExistingImages] = useState<ProductImage[]>([]);

    const [searchTerm, setSearchTerm] = useState('')
    const [hasDiscount, setHasDiscount] = useState(false);
    const [discountedPrice, setDiscountedPrice] = useState('');
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
    const [currentPage, setCurrentPage] = useState(1)
    const [productsPerPage] = useState(64)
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
        fetchProducts()
        fetchCategories()
        fetchUser()
    }, [])

    // Add this useEffect to handle URL parameters
    useEffect(() => {
        if (searchParams) {
            const dialogParam = searchParams.get('dialog')
            if (dialogParam === 'new-product') {
                setIsDialogOpen(true)
                // Clean the URL without causing infinite loop
                const newUrl = new URL(window.location.href)
                newUrl.searchParams.delete('dialog')
                window.history.replaceState({}, '', newUrl.toString())
            }
        }
    }, [searchParams])

    const fetchUser = async () => {
        try {
            const response = await fetch('/api/auth/me')
            if (response.ok) {
                const data = await response.json()
                setUser(data.user)
            }
        } catch (error) {
            console.error('Error fetching user:', error)
        }
    }

    const fetchCategories = async () => {
        try {
            const response = await fetch('/api/admin/categories')
            if (response.ok) {
                const data = await response.json()
                setCategories(data)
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
                data.forEach(category => {
                    if (!category.parentId) {
                        addCategory(category)
                    }
                })
                setAllCategories(flattened)
                // Create filter categories with virtual "Heçbiri" subcategories
                const filterCats: Category[] = []
                // For each main category (without parentId), add it and then add a virtual "Heçbiri" subcategory
                data.forEach(category => {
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
                            category.children.forEach(child => {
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

    const fetchProducts = async () => {
        try {
            const response = await fetch('/api/admin/products')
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

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files
        if (!files) return

        // Convert FileList to array
        const filesArray = Array.from(files)

        // Check if adding these files would exceed the limit of 10
        const totalImages = selectedImages.length + existingImages.length + filesArray.length
        if (totalImages > 10) {
            alert(`Maksimum 10 şəkil yükləyə bilərsiniz. Hazırda ${existingImages.length + selectedImages.length} şəkil var.`)
            return
        }

        // Add new files to selectedImages
        setSelectedImages(prev => [...prev, ...filesArray])

        // Create previews for new files
        const newPreviews = filesArray.map(file => URL.createObjectURL(file))
        setImagePreviews(prev => [...prev, ...newPreviews])
    }

    const removeImage = (index: number) => {
        setSelectedImages(prev => prev.filter((_, i) => i !== index))
        setImagePreviews(prev => {
            // Revoke the object URL to avoid memory leaks
            URL.revokeObjectURL(prev[index])
            return prev.filter((_, i) => i !== index)
        })
    }

    // NEW FUNCTION: Toggle image for deletion staging
    const toggleMarkExistingImageForDeletion = (imageId: string) => {
        setImagesMarkedForDeletion(prev => {
            const next = new Set(prev);
            if (next.has(imageId)) next.delete(imageId); else next.add(imageId);
            return next;
        });
        // Update the image to remove main image flag if it's being deleted
        setExistingImages(prev => prev.map(img => img.id === imageId ? { ...img, isMainImage: img.isMainImage, url: img.url } : img));
    };

    const setMainImage = async (imageId: string) => {
        try {
            const response = await fetch(`/api/admin/products/images/${imageId}`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ action: 'setMainImage' }),
            })
            if (response.ok) {
                // Update existing images state
                setExistingImages(prev =>
                    prev.map(img => ({
                        ...img,
                        isMainImage: img.id === imageId
                    }))
                )
                // Also refresh the products list to show updated main image
                await fetchProducts()
            } else {
                console.error('Failed to set main image')
                alert('Ana şəkil dəyişdirilə bilmədi')
            }
        } catch (error) {
            console.error('Error setting main image:', error)
            alert('Ana şəkil dəyişdirilə bilmədi')
        }
    }

    const handleCreateProduct = async () => {
        // Validation
        if (!formData.name) {
            alert('Məhsul adı tələb olunur!');
            return;
        }
        if (!formData.price) {
            alert('Məhsul qiyməti tələb olunur!');
            return;
        }
        if (!formData.parentCategoryId) {
            alert('Ana kateqoriya seçilməlidir!');
            return;
        }
        if (!formData.categoryId) {
            alert('Alt kateqoriya seçilməlidir!');
            return;
        }
        if (selectedImages.length === 0) {
            alert('Məhsul yaratmaq üçün ən azı 1 şəkil tələb olunur!');
            return;
        }

        setUploading(true)
        try {
            const formDataObj = new FormData()
            formDataObj.append('name', formData.name)
            formDataObj.append('description', formData.description)
            formDataObj.append('price', formData.price)
            formDataObj.append('inStock', formData.inStock ? 'true' : 'false')
            // Fix category handling
            const finalCategoryId = formData.categoryId === 'none'
                ? formData.parentCategoryId
                : formData.categoryId;
            formDataObj.append('categoryId', finalCategoryId)
            formDataObj.append('videoUrl', formData.videoUrl)
            formDataObj.append('sku', formData.sku)
            // Add discount fields
            formDataObj.append('hasDiscount', hasDiscount.toString());
            if (hasDiscount && discountedPrice) {
                formDataObj.append('discountedPrice', discountedPrice);
            }
            // Add images to form data
            selectedImages.forEach((image, index) => {
                formDataObj.append(`image${index}`, image)
            })

            const response = await fetch('/api/admin/products', {
                method: 'POST',
                body: formDataObj,
            })

            if (response.ok) {
                await fetchProducts()
                setIsDialogOpen(false)
                resetForm()
            } else {
                const errorData = await response.json()
                alert(errorData.error || 'Məhsul yaradıla bilmədi')
            }
        } catch (error) {
            console.error('Error creating product:', error)
            alert('Məhsul yaradıla bilmədi')
        } finally {
            setUploading(false)
        }
    }

    const handleUpdateProduct = async () => {
        if (!editingProduct) return;

        // Validation
        if (!formData.name) {
            alert('Məhsul adı tələb olunur!');
            return;
        }
        if (!formData.price) {
            alert('Məhsul qiyməti tələb olunur!');
            return;
        }
        if (!formData.parentCategoryId) {
            alert('Ana kateqoriya seçilməlidir!');
            return;
        }
        if (!formData.categoryId) {
            alert('Alt kateqoriya seçilməlidir!');
            return;
        }
        const totalImages = existingImages.length + selectedImages.length;
        if (totalImages === 0) {
            alert('Məhsul üçün ən azı 1 şəkil tələb olunur!');
            return;
        }

        setUploading(true);
        try {
            // 1) Upload new images first
            if (selectedImages.length > 0) {
                for (const image of selectedImages) {
                    const fd = new FormData();
                    fd.append('productId', editingProduct.id);
                    fd.append('image', image);
                    const upRes = await fetch(`/api/admin/products/images`, { method: 'POST', body: fd });
                    if (!upRes.ok) {
                        const err = await upRes.json().catch(() => ({} as any));
                        alert(err.error || 'Şəkil yüklənə bilmədi');
                        setUploading(false);
                        return;
                    }
                }
            }

            // 2) Delete images that were marked
            if (imagesMarkedForDeletion.size > 0) {
                for (const imageId of imagesMarkedForDeletion) {
                    const delRes = await fetch(`/api/admin/products/images/${imageId}`, { method: 'DELETE' });
                    if (!delRes.ok) {
                        const err = await delRes.json().catch(() => ({} as any));
                        alert(err.error || 'Şəkil silinə bilmədi');
                        setUploading(false);
                        return;
                    }
                }
            }

            // 3) Update product fields
            const formDataObj = new FormData();
            formDataObj.append('name', formData.name);
            formDataObj.append('price', formData.price);
            formDataObj.append('inStock', formData.inStock ? 'true' : 'false');
            // Fix category handling
            const finalCategoryId = formData.categoryId === 'none'
                ? formData.parentCategoryId
                : formData.categoryId;
            formDataObj.append('categoryId', finalCategoryId);
            if (formData.description) {
                formDataObj.append('description', formData.description);
            }
            if (formData.videoUrl) {
                formDataObj.append('videoUrl', formData.videoUrl);
            }
            if (formData.sku) {
                formDataObj.append('sku', formData.sku);
            }
            // Add discount fields
            formDataObj.append('hasDiscount', String(hasDiscount || false));
            if (hasDiscount && discountedPrice) {
                formDataObj.append('discountedPrice', discountedPrice);
            }

            const response = await fetch(`/api/admin/products/${editingProduct.id}`, {
                method: 'PUT',
                body: formDataObj,
            });

            if (response.ok) {
                const updatedProduct = await response.json();
                // Refresh the products list
                await fetchProducts();
                // Close the dialog and reset form
                setIsDialogOpen(false);
                resetForm();
                setEditingProduct(null);
            } else {
                const errorText = await response.text();
                try {
                    const error = JSON.parse(errorText);
                    alert(error.error || 'Məhsul yenilənə bilmədi');
                } catch {
                    alert('Məhsul yenilənə bilmədi: ' + errorText);
                }
            }
        } catch (error) {
            console.error('Error updating product:', error);
            alert('Məhsul yenilənə bilmədi');
        } finally {
            setUploading(false);
        }
    };

    const handleDeleteProduct = async (productId: string) => {
        if (!confirm('Bu məhsulu silmək istədiyinizə əminsiniz?')) return
        try {
            const response = await fetch(`/api/admin/products/${productId}`, {
                method: 'DELETE',
            })
            if (response.ok) {
                await fetchProducts()
            }
        } catch (error) {
            console.error('Error deleting product:', error)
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

    const openEditDialog = (product: Product) => {
        setEditingProduct(product)
        // ADD THESE LINES:
        setHasDiscount((product as any).hasDiscount || false);
        setDiscountedPrice((product as any).discountedPrice?.toString() || '');
        setIsDialogOpen(true);

        // Find the product's current category
        const currentCategory = allCategories.find(cat => cat.id === product.categoryId)
        // Check if it's a subcategory by seeing if it has a parentId
        const isSubcategory = currentCategory?.parentId
        setFormData({
            name: product.name,
            price: product.price.toString(),
            inStock: product.inStock,
            categoryId: isSubcategory ? product.categoryId : 'none',
            parentCategoryId: isSubcategory ? currentCategory.parentId || '' : product.categoryId,
            description: product.description || '',
            sku: product.sku || '',
            videoUrl: product.videoUrl || '',
            imageUrl: product.imageUrl || '' // Add this missing property
        })
        // NEW: Store original images and clear staged deletions
        setExistingImages(product.images || [])
        setOriginalExistingImages(product.images || [])
        setImagesMarkedForDeletion(new Set());

        setImagePreviews([])
        setSelectedImages([])
    }

    const resetForm = () => {
        setFormData({
            name: '',
            description: '',
            price: '',
            inStock: true,
            categoryId: '',
            parentCategoryId: '',
            imageUrl: '',
            videoUrl: '',
            sku: ''
        })
        setEditingProduct(null)
        setSelectedImages([])
        setImagePreviews([])
        // NEW: Restore original images and clear staged deletions
        setExistingImages(originalExistingImages)
        setImagesMarkedForDeletion(new Set());

        setHasDiscount(false)
        setDiscountedPrice('')
    }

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
                product.category?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                product.sku?.toLowerCase().includes(searchTerm.toLowerCase())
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
                        {/* Logo and Private Admin text */}
                        <div className="flex items-center">
                            <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Private Admin</h1>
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
            {/* Dialog for creating/editing products */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="w-full max-w-5xl max-h-[90vh] overflow-y-auto p-4 sm:p-6">
                    <DialogHeader>
                        <DialogTitle>
                            {editingProduct ? 'Məhsulu Redaktə Et' : 'Yeni Məhsul Yarat'}
                        </DialogTitle>
                        <DialogDescription>
                            Məhsul məlumatlarını daxil edin
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-8">
                        {/* Product Name and Price */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <Label htmlFor="name" className="text-lg font-medium">Məhsul Adı *</Label>
                                <Input
                                    id="name"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="Məhsul adı"
                                    className="mt-2 px-4 py-2 w-full border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                            </div>
                            <div>
                                <Label htmlFor="price" className="text-lg font-medium">Qiymət *</Label>
                                <Input
                                    id="price"
                                    value={formData.price}
                                    onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                                    className="mt-2 px-4 py-2 w-full border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    type="number"
                                    step="0.01"
                                />
                            </div>
                        </div>
                        {/* Discount Toggle */}
                        <div className="grid grid-cols-1 sm:grid-cols-4 items-center gap-4">
                            <Label htmlFor="hasDiscount" className="sm:text-right text-lg font-medium">Endirim</Label>
                            <div className="sm:col-span-3 flex items-center space-x-3">
                                <input
                                    type="checkbox"
                                    id="hasDiscount"
                                    checked={hasDiscount}
                                    onChange={(e) => {
                                        setHasDiscount(e.target.checked);
                                        if (!e.target.checked) setDiscountedPrice('');
                                    }}
                                    className="w-5 h-5 rounded-lg border-gray-300 checked:bg-indigo-600"
                                />
                                <span className="text-sm">Endirim var</span>
                            </div>
                        </div>
                        {/* Discounted Price */}
                        {hasDiscount && (
                            <div className="grid grid-cols-1 sm:grid-cols-4 items-center gap-4">
                                <Label htmlFor="discountedPrice" className="sm:text-right text-lg font-medium">Endirimli Qiymət</Label>
                                <Input
                                    id="discountedPrice"
                                    value={discountedPrice}
                                    onChange={(e) => setDiscountedPrice(e.target.value)}
                                    className="sm:col-span-3 mt-2 px-4 py-2 w-full border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    type="number"
                                    step="0.01"
                                    placeholder="Endirimli qiymət"
                                />
                            </div>
                        )}
                        {/* Stock and Categories */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <Label htmlFor="inStock" className="text-lg font-medium">Stok Durumu</Label>
                                <Select
                                    value={formData.inStock ? "true" : "false"}
                                    onValueChange={(value) => setFormData({ ...formData, inStock: value === "true" })}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Seçin" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="true">✅ Stokda var</SelectItem>
                                        <SelectItem value="false">❌ Stokda yoxdur</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <Label htmlFor="parentCategory" className="text-lg font-medium">Ana Kateqoriya *</Label>
                                <Select
                                    value={formData.parentCategoryId}
                                    onValueChange={(value) => setFormData({ ...formData, parentCategoryId: value, categoryId: "" })}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Ana kateqoriya seçin" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {categories.filter(c => !c.parentId).map(c => (
                                            <SelectItem key={c.id} value={c.id}>
                                                {c.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <Label htmlFor="category" className="text-lg font-medium">Alt Kateqoriya *</Label>
                                <Select
                                    value={formData.categoryId}
                                    onValueChange={(value) => setFormData({ ...formData, categoryId: value })}
                                    disabled={!formData.parentCategoryId}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder={!formData.parentCategoryId ? "Əvvəl ana kateqoriya seçin" : "Alt kateqoriya seçin"} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">Heç biri</SelectItem>
                                        {categories.filter(c => c.parentId === formData.parentCategoryId).map(c => (
                                            <SelectItem key={c.id} value={c.id}>
                                                {c.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        {/* Description */}
                        <div>
                            <Label htmlFor="description" className="text-lg font-medium">Təsvir</Label>
                            <Textarea
                                id="description"
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                placeholder="Məhsul təsviri"
                                className="mt-2 px-4 py-2 w-full border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                        {/* SKU */}
                        <div>
                            <Label htmlFor="sku" className="text-lg font-medium">Məhsulun kodu</Label>
                            <Input
                                id="sku"
                                value={formData.sku}
                                onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                                placeholder="SKU"
                                className="mt-2 px-4 py-2 w-full border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                        {/* Video */}
                        <div>
                            <Label htmlFor="videoUrl" className="text-lg font-medium">Video Linki</Label>
                            <div className="flex flex-col sm:flex-row items-center sm:items-center gap-2">
                                <div className="relative w-full sm:w-auto">
                                    <Video className="h-4 w-4 text-gray-500 mt-1 sm:mt-0" />
                                    <Input
                                        id="videoUrl"
                                        value={formData.videoUrl}
                                        onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
                                        placeholder="https://youtube.com/watch?v=..."
                                        className="mt-2 px-4 py-2 w-full sm:w-auto border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>
                            </div>
                            <p className="text-xs text-gray-500 mt-1">
                                YouTube, Vimeo və ya digər video platformalarından link daxil edin
                            </p>
                        </div>
                        {/* Images */}
                        <div className="space-y-4">
                            <div>
                                <Label htmlFor="images" className="text-lg font-medium">Şəkillər Əlavə Et *</Label>
                                <input
                                    type="file"
                                    id="images"
                                    multiple
                                    accept="image/*"
                                    onChange={handleImageUpload}
                                    className="hidden"
                                />
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => document.getElementById("images")?.click()}
                                    className="w-full mt-2"
                                    disabled={selectedImages.length + existingImages.length >= 10}
                                >
                                    <Upload className="h-4 w-4 mr-2" />
                                    Şəkil Seç ({selectedImages.length + existingImages.length}/10)
                                </Button>
                            </div>
                            {/* Existing Images */}
                            {existingImages.length > 0 && (
                                <div>
                                    <Label className="text-lg font-medium">Mövcud Şəkillər</Label>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 mt-2">
                                        {existingImages.map(image => (
                                            <div key={image.id} className="relative group rounded-lg border overflow-hidden">
                                                <img
                                                    src={image.url}
                                                    alt="Existing product image"
                                                    className={`w-full aspect-square object-cover transition-all duration-300 ${image.isMainImage
                                                        ? "border-2 border-blue-500 shadow-lg shadow-blue-300"
                                                        : "border border-gray-200 hover:border-blue-300"
                                                        }`}
                                                />
                                                {image.isMainImage && (
                                                    <div className="absolute top-1 left-1 bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-[10px] px-1 py-0.5 rounded-md shadow z-10">
                                                        <span className="flex items-center gap-0.5 font-normal leading-none">
                                                            <span className="text-yellow-300 text-[11px]">★</span> Ana Şəkil
                                                        </span>
                                                    </div>
                                                )}
                                                {/* NEW: Red ribbon for images marked for deletion */}
                                                {imagesMarkedForDeletion.has(image.id) && (
                                                    <div className="absolute top-6 left-1 bg-red-600 text-white text-[10px] px-1 py-0.5 rounded">Silinəcək</div>
                                                )}
                                                <div className="absolute top-2 right-2 flex flex-col gap-1.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-300 z-10">
                                                    {!image.isMainImage && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setMainImage(image.id)}
                                                            title="Ana şəkil et"
                                                            className="flex items-center justify-center h-7 w-7 rounded-full bg-white/90 hover:bg-blue-100 border border-blue-200 shadow-md hover:scale-110 transition-transform"
                                                        >
                                                            <span className="text-blue-600 font-bold text-xs">★</span>
                                                        </button>
                                                    )}
                                                    {/* NEW: Updated delete button with toggle functionality */}
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleMarkExistingImageForDeletion(image.id)}
                                                        title={imagesMarkedForDeletion.has(image.id) ? "Geri al" : "Sil (Saxla deyənə qədər silinməyəcək)"}
                                                        className={`flex items-center justify-center h-7 w-7 rounded-full border shadow-md hover:scale-110 transition-transform
                                                            ${imagesMarkedForDeletion.has(image.id)
                                                                ? 'bg-yellow-50 border-yellow-200'
                                                                : 'bg-red-50 border-red-200'}`}
                                                    >
                                                        <X className={`h-3.5 w-3.5 ${imagesMarkedForDeletion.has(image.id) ? 'text-yellow-700' : 'text-red-600'}`} />
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                            {/* New Uploaded Previews */}
                            {imagePreviews.length > 0 && (
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 mt-4">
                                    {imagePreviews.map((preview, index) => (
                                        <div key={index} className="relative group rounded-lg overflow-hidden">
                                            <img
                                                src={preview}
                                                alt={`Preview ${index + 1}`}
                                                className="w-full h-32 object-cover rounded-lg border"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => removeImage(index)}
                                                className="absolute top-2 right-2 flex items-center justify-center h-8 w-8 rounded-full bg-red-50 hover:bg-red-100 border border-red-200 shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                                            >
                                                <X className="h-4 w-4 text-red-600" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                            <X className="h-4 w-4 mr-2" />
                            Ləğv et
                        </Button>
                        <Button onClick={editingProduct ? handleUpdateProduct : handleCreateProduct} disabled={uploading}>
                            {uploading ? 'Gözləyin...' : (
                                <>
                                    <Save className="h-4 w-4 mr-2" />
                                    {editingProduct ? 'Yenilə' : 'Yarat'}
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            {/* Main content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Search and Title Section - Responsive */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                    <div className="w-full sm:w-auto">
                        <h1 className="text-2xl font-bold">Məhsul İdarəetməsi</h1>
                        <p className="text-gray-600 mt-1">
                            Məhsulları idarə edin. Yeni məhsul əlavə edin, mövcud məhsulları redaktə edin və ya silin.
                        </p>
                    </div>
                    {/* Search and New Product Button - Responsive */}
                    <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
                        {/* Search Input */}
                        <div className="relative w-full sm:w-64">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                            <Input
                                type="text"
                                placeholder="Məhsulları axtarın..."
                                className="w-full pl-10"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        {/* New Product Button */}
                        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                            <DialogTrigger asChild>
                                <Button onClick={resetForm} className="w-full sm:w-auto whitespace-nowrap">
                                    <Plus className="h-4 w-4 mr-2" />
                                    Yeni Məhsul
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
                        <div className="flex flex-wrap gap-2 overflow-x-auto py-1">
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
                {/* Products Grid */}
                {currentProducts.length === 0 ? (
                    <div className="text-center py-12">
                        <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-500">
                            {searchTerm || isFilterActive ? 'Axtarış nəticəsi tapılmadı' : 'Hazırda heç bir məhsul yoxdur'}
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 md:gap-6 mb-8">
                            {currentProducts.map((product) => (
                                <Card key={product.id} className="hover:shadow-lg transition-shadow flex flex-col h-full">
                                    <CardHeader className="p-3 sm:p-4 pb-2 flex-grow-0">
                                        <div className="aspect-square bg-gray-100 rounded-lg mb-3 sm:mb-4 flex items-center justify-center overflow-hidden">
                                            {product.imageUrl ? (
                                                <img
                                                    src={product.imageUrl}
                                                    alt={product.name}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <Package className="h-10 w-10 sm:h-12 sm:w-12 text-gray-400" />
                                            )}
                                        </div>
                                        <CardTitle className="text-base sm:text-lg line-clamp-2 h-12 sm:h-14 overflow-hidden">{product.name}</CardTitle>
                                        <CardDescription className="line-clamp-1 text-xs sm:text-sm">{product.category.name}</CardDescription>
                                        {product.videoUrl && (
                                            <div className="flex items-center mt-1 text-xs sm:text-sm text-blue-600">
                                                <Video className="h-3 w-3 mr-1" />
                                                Video mövcuddur
                                            </div>
                                        )}
                                    </CardHeader>
                                    <CardContent className="p-3 sm:p-4 pt-0 flex flex-col flex-grow">
                                        <div className="flex items-center justify-between mb-2 sm:mb-3 flex-grow-0">
                                            {product.hasDiscount && product.discountedPrice ? (
                                                <div className="flex flex-col space-y-1">
                                                    <span className="text-base sm:text-lg font-semibold text-red-600">
                                                        {product.discountedPrice} ₼
                                                    </span>
                                                    <span className="text-xs sm:text-sm text-gray-400 line-through">
                                                        {product.price} ₼
                                                    </span>
                                                    <span className="text-xs font-medium bg-red-500 text-white px-2 py-0.5 rounded-full">
                                                        ENDİRİM
                                                    </span>
                                                </div>
                                            ) : (
                                                <span className="text-lg sm:text-xl font-semibold text-gray-900">
                                                    {product.price} ₼
                                                </span>
                                            )}
                                        </div>
                                        <div className="text-xs sm:text-sm text-gray-600 mb-2 sm:mb-3 flex-grow-0">
                                            Stok: {product.inStock ? 'Stokda var' : 'Stokda yoxdur'}
                                        </div>
                                        <div className="flex space-x-2 mt-auto pt-2 flex-grow-0">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => openEditDialog(product)}
                                                className="flex-1 h-8 sm:h-9"
                                            >
                                                <Edit className="h-3 w-3 sm:h-4 sm:w-4" />
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => handleDeleteProduct(product.id)}
                                                className="flex-1 h-8 sm:h-9"
                                            >
                                                <Trash2 className="h-3 w-3 sm:h-4 sm:w-4" />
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
                                    Cəmi {filteredProducts.length} məhsul - Səhifə {currentPage} / {totalPages}
                                </div>
                                <div className="flex items-center space-x-1 sm:space-x-2 overflow-x-auto py-2 w-full sm:w-auto">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => paginate(1)}
                                        disabled={currentPage === 1}
                                        className="flex-shrink-0"
                                    >
                                        <ChevronsLeft className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => paginate(currentPage - 1)}
                                        disabled={currentPage === 1}
                                        className="flex-shrink-0"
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
                                                    className="w-10 h-10 p-0 flex-shrink-0"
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
                                        className="flex-shrink-0"
                                    >
                                        Növbəti
                                        <ChevronRight className="h-4 w-4 ml-1" />
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => paginate(totalPages)}
                                        disabled={currentPage === totalPages}
                                        className="flex-shrink-0"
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

export default function AdminProducts() {
    return (
        <AdminProtection>
            <Suspense fallback={
                <div className="min-h-screen flex items-center justify-center">
                    <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
                </div>
            }>
                <AdminProductsContent />
            </Suspense>
        </AdminProtection>
    )
}