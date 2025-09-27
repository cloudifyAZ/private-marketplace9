'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useRouter } from 'next/navigation'

export default function Home() {
    // Add this at the top of your main page component
    useEffect(() => {
        const attemptedAdmin = document.cookie.includes('attempted-admin-access=true')
        if (attemptedAdmin) {
            alert('Bu səhifəyə giriş icazəniz yoxdur.')
            // Clear the cookie
            document.cookie = 'attempted-admin-access=; Max-Age=0'
        }
    }, [])

    const [isLoading, setIsLoading] = useState(false)
    const router = useRouter()

    const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setIsLoading(true)

        const formData = new FormData(e.currentTarget)
        const username = formData.get('username') as string
        const password = formData.get('password') as string

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username, password }),
            })

            if (response.ok) {
                router.push('/marketplace')
            } else {
                alert('Login failed. Please check your credentials.')
            }
        } catch (error) {
            console.error('Login error:', error)
            alert('An error occurred during login.')
        } finally {
            setIsLoading(false)
        }
    }

    const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setIsLoading(true)

        const formData = new FormData(e.currentTarget)
        const registerData = {
            name: formData.get('name') as string,
            surname: formData.get('surname') as string,
            username: formData.get('username') as string,
            mobileNumber: formData.get('mobileNumber') as string,
            password: formData.get('password') as string,
        }

        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(registerData),
            })

            const result = await response.json()

            if (response.ok) {
                alert(result.message)
                // Reset form by reloading or switching to login tab
                window.location.reload()
            } else {
                alert(result.error || 'Qeydiyyat zamanı xəta baş verdi')
            }
        } catch (error) {
            console.error('Register error:', error)
            alert('Qeydiyyat zamanı xəta baş verdi')
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
            <div className="w-full max-w-md">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-gray-900">Private</h1>
                    <p className="text-gray-600 mt-2">Xoş gəlmisiniz</p>
                </div>

                <Tabs defaultValue="login" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="login">Daxil ol</TabsTrigger>
                        <TabsTrigger value="register">Qeydiyyat</TabsTrigger>
                    </TabsList>

                    <TabsContent value="login">
                        <Card>
                            <CardHeader>
                                <CardTitle>Daxil ol</CardTitle>
                                <CardDescription>
                                    İstifadəçi adı və şifrənizlə daxil olun
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <form onSubmit={handleLogin} className="space-y-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="username">İstifadəçi adı</Label>
                                        <Input
                                            id="username"
                                            name="username"
                                            type="text"
                                            placeholder="İstifadəçi adınızı daxil edin"
                                            required
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="password">Şifrə</Label>
                                        <Input
                                            id="password"
                                            name="password"
                                            type="password"
                                            placeholder="Şifrənizi daxil edin"
                                            required
                                        />
                                    </div>
                                    <Button type="submit" className="w-full" disabled={isLoading}>
                                        {isLoading ? 'Gözləyin...' : 'Daxil ol'}
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    <TabsContent value="register">
                        <Card>
                            <CardHeader>
                                <CardTitle>Qeydiyyat</CardTitle>
                                <CardDescription>
                                    Yeni hesab yaratmaq üçün məlumatları doldurun
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <form onSubmit={handleRegister} className="space-y-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="name">Ad</Label>
                                            <Input
                                                id="name"
                                                name="name"
                                                type="text"
                                                placeholder="Adınızı daxil edin"
                                                required
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="surname">Soyad</Label>
                                            <Input
                                                id="surname"
                                                name="surname"
                                                type="text"
                                                placeholder="Soyadınızı daxil edin"
                                                required
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="reg-username">İstifadəçi adı</Label>
                                        <Input
                                            id="reg-username"
                                            name="username"
                                            type="text"
                                            placeholder="İstifadəçi adınızı daxil edin"
                                            required
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="mobileNumber">Telefon nömrəsi</Label>
                                        <Input
                                            id="mobileNumber"
                                            name="mobileNumber"
                                            type="tel"
                                            placeholder="+994xxxxxxxxx"
                                            required
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="reg-password">Şifrə</Label>
                                        <Input
                                            id="reg-password"
                                            name="password"
                                            type="password"
                                            placeholder="Şifrənizi daxil edin"
                                            required
                                        />
                                    </div>
                                    <Button
                                        type="submit"
                                        className="w-full"
                                        disabled={isLoading}
                                    >
                                        {isLoading ? 'Gözləyin...' : 'Qeydiyyat'}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="w-full mt-2"
                                        onClick={() => {
                                            const name = (document.getElementById('name') as HTMLInputElement)?.value
                                            const surname = (document.getElementById('surname') as HTMLInputElement)?.value
                                            const username = (document.getElementById('reg-username') as HTMLInputElement)?.value
                                            const mobileNumber = (document.getElementById('mobileNumber') as HTMLInputElement)?.value
                                            const password = (document.getElementById('reg-password') as HTMLInputElement)?.value

                                            const message = `*Salam hərvaxtınız xeyir, qeydiyyatdan keçmək üçün müraciət edirdim:*

Ad: ${name}
Soyad: ${surname}
İstifadəçi adı: ${username}
Telefon: ${mobileNumber}
Şifrə: ${password}`

                                            const phoneNumber = '994512011125'
                                            const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`

                                            window.open(whatsappUrl, '_blank')
                                        }}
                                    >
                                        WhatsApp-a Göndər
                                    </Button>

                                </form>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    )
}