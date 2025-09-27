import { NextRequest } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
    try {
        const admin = await requireAdmin(request)
        if (admin instanceof Response) {
            return admin
        }

        // Set headers for SSE
        const headers = new Headers({
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive',
            'Access-Control-Allow-Origin': '*',
        })

        // Create a readable stream
        const stream = new ReadableStream({
            async start(controller) {
                // Function to send updates
                const sendUpdate = async () => {
                    try {
                        // Get the latest pending orders
                        const orders = await db.order.findMany({
                            where: { status: 'PENDING' },
                            include: {
                                user: {
                                    select: {
                                        id: true,
                                        username: true,
                                        name: true,
                                        phoneNumbers: true,
                                    },
                                },
                                items: {
                                    include: {
                                        product: {
                                            select: {
                                                id: true,
                                                name: true,
                                                imageUrl: true,
                                            },
                                        },
                                    },
                                },
                            },
                            orderBy: { createdAt: 'desc' },
                        })

                        // Send the orders as an event
                        const data = JSON.stringify(orders)
                        controller.enqueue(`data: ${data}\n\n`)
                    } catch (error) {
                        console.error('Error sending SSE update:', error)
                        controller.close()
                    }
                }

                // Send initial data
                await sendUpdate()

                // Set up interval to check for updates every 5 seconds
                const intervalId = setInterval(sendUpdate, 5000)

                // Clean up when the connection is closed
                request.signal.addEventListener('abort', () => {
                    clearInterval(intervalId)
                    controller.close()
                })
            },
        })

        return new Response(stream, { headers })
    } catch (error) {
        console.error('Error setting up SSE:', error)
        return new Response('Error setting up SSE', { status: 500 })
    }
}