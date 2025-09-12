'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { ArrowLeft, User, Phone, Save, Edit, Trash2 } from 'lucide-react'

interface User {
    id: string
    username: string
    name?: string
    email?: string
    role: string
    phoneNumbers?: PhoneNumber[]
}

interface PhoneNumber {
    id: string
    number: string
}

export default function ProfilePage() {
    const [user, setUser] = useState<User | null>(null)
    const [loading, setLoading] = useState(true)
    const [editing, setEditing] = useState(false)
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        newPhone: '',
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    })
    const router = useRouter()

    useEffect(() => {
        fetchUser()
    }, [])

    const fetchUser = async () => {
        try {
            const response = await fetch('/api/auth/me')
            if (response.ok) {
                const userData = await response.json()
                setUser(userData)
                setFormData({
                    name: userData.name || '',
                    email: userData.email || '',
                    newPhone: '',
                    currentPassword: '',
                    newPassword: '',
                    confirmPassword: ''
                })
            } else {
                router.push('/marketplace')
            }
        } catch (error) {
            console.error('Error fetching user:', error)
            router.push('/marketplace')
        } finally {
            setLoading(false)
        }
    }

    const handleSave = async () => {
        try {
            // Password validation
            if (formData.newPassword) {
                if (!formData.currentPassword) {
                    alert('Cari şifrəniz lazımdır')
                    return
                }
                if (formData.newPassword !== formData.confirmPassword) {
                    alert('Yeni şifrələr eyni deyil')
                    return
                }
                if (formData.newPassword.length < 6) {
                    alert('Yeni şifrə ən az 6 simvol olmalıdır')
                    return
                }
            }

            const response = await fetch('/api/auth/me', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: formData.name,
                    email: formData.email,
                    currentPassword: formData.currentPassword || undefined,
                    newPassword: formData.newPassword || undefined
                })
            })

            if (response.ok) {
                await fetchUser()
                setEditing(false)
                setFormData(prev => ({
                    ...prev,
                    currentPassword: '',
                    newPassword: '',
                    confirmPassword: ''
                }))
                alert(formData.newPassword ? 'Məlumatlar və şifrə yeniləndi' : 'Məlumatlar yeniləndi')
            } else {
                const errorData = await response.json()
                alert(errorData.error || 'Xəta baş verdi')
            }
        } catch (error) {
            console.error('Error updating user:', error)
            alert('Xəta baş verdi')
        }
    }

    const addPhoneNumber = async () => {
        if (!formData.newPhone.trim()) return

        try {
            const response = await fetch('/api/auth/phone', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ number: formData.newPhone })
            })

            if (response.ok) {
                await fetchUser()
                setFormData({ ...formData, newPhone: '' })
                alert('Telefon nömrəsi əlavə edildi')
            } else {
                alert('Xəta baş verdi')
            }
        } catch (error) {
            console.error('Error adding phone:', error)
            alert('Xəta baş verdi')
        }
    }

    const removePhoneNumber = async (phoneId: string) => {
        try {
            const response = await fetch(`/api/auth/phone/${phoneId}`, {
                method: 'DELETE'
            })

            if (response.ok) {
                await fetchUser()
                alert('Telefon nömrəsi silindi')
            } else {
                alert('Xəta baş verdi')
            }
        } catch (error) {
            console.error('Error removing phone:', error)
            alert('Xəta baş verdi')
        }
    }

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
            </div>
        )
    }

    if (!user) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <p>İstifadəçi tapılmadı</p>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <header className="bg-white shadow-sm border-b">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-16">
                        <div className="flex items-center space-x-4">
                            <Link href="/marketplace" className="flex items-center text-gray-600 hover:text-gray-900">
                                <ArrowLeft className="h-5 w-5 mr-2" />
                                Geri
                            </Link>
                            <h1 className="text-2xl font-bold text-gray-900">Profil</h1>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main content */}
            <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="space-y-6">
                    {/* Profile Info Card */}
                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-4">
                                    <Avatar className="h-16 w-16">
                                        <AvatarFallback className="text-xl">
                                            {user.name?.charAt(0) || user.username?.charAt(0) || 'U'}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <CardTitle className="text-xl">{user.name || user.username}</CardTitle>
                                        <CardDescription>@{user.username}</CardDescription>
                                        <Badge variant={user.role === 'ADMIN' ? 'default' : 'secondary'}>
                                            {user.role === 'ADMIN' ? 'Admin' : 'İstifadəçi'}
                                        </Badge>
                                    </div>
                                </div>
                                <Button
                                    variant={editing ? 'default' : 'outline'}
                                    onClick={() => setEditing(!editing)}
                                >
                                    <Edit className="h-4 w-4 mr-2" />
                                    {editing ? 'Ləğv et' : 'Redaktə et'}
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <Label htmlFor="name">Ad Soyad</Label>
                                    <Input
                                        id="name"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        disabled={!editing}
                                        placeholder="Adınızı daxil edin"
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="email">Email</Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        value={formData.email}
                                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                        disabled={!editing}
                                        placeholder="Email adresinizi daxil edin"
                                    />
                                </div>
                                {/* Password Change Section */}
                                <Card className="mt-6">
                                    <CardHeader>
                                        <CardTitle>Şifre Değiştir</CardTitle>
                                        <CardDescription>Cari şifrənizi yeni şifrə ilə dəyişdirin</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div>
                                            <Label htmlFor="currentPassword">Mevcut Şifre</Label>
                                            <Input
                                                id="currentPassword"
                                                type="password"
                                                value={formData.currentPassword}
                                                onChange={(e) => setFormData(prev => ({ ...prev, currentPassword: e.target.value }))}
                                                disabled={!editing}
                                            />
                                        </div>
                                        <div>
                                            <Label htmlFor="newPassword">Yeni Şifrə</Label>
                                            <Input
                                                id="newPassword"
                                                type="password"
                                                value={formData.newPassword}
                                                onChange={(e) => setFormData(prev => ({ ...prev, newPassword: e.target.value }))}
                                                disabled={!editing}
                                            />
                                        </div>
                                        <div>
                                            <Label htmlFor="confirmPassword">Yeni Şifrə Təkrar</Label>
                                            <Input
                                                id="confirmPassword"
                                                type="password"
                                                value={formData.confirmPassword}
                                                onChange={(e) => setFormData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                                                disabled={!editing}
                                            />
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>

                            {editing && (
                                <div className="flex justify-end">
                                    <Button onClick={handleSave}>
                                        <Save className="h-4 w-4 mr-2" />
                                        Yadda saxla
                                    </Button>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Phone Numbers Card */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Phone className="h-5 w-5" />
                                Telefon Nömrələri
                            </CardTitle>
                            <CardDescription>
                                Hesabınıza əlavə edilmiş telefon nömrələri
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {user.phoneNumbers?.map((phone) => (
                                <div key={phone.id} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
                                    <span className="font-medium">{phone.number}</span>
                                    <Button
                                        size="sm"
                                        variant="destructive"
                                        onClick={() => removePhoneNumber(phone.id)}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            ))}

                            <div className="flex space-x-2">
                                <Input
                                    placeholder="Yeni telefon nömrəsi"
                                    value={formData.newPhone}
                                    onChange={(e) => setFormData({ ...formData, newPhone: e.target.value })}
                                />
                                <Button onClick={addPhoneNumber}>
                                    Əlavə et
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    )
}