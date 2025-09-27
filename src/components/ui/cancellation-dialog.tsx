'use client'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'

interface CancellationDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    onConfirm: (reason: string) => void
    orderNumber: string
    isLoading?: boolean
}

export function CancellationDialog({
    open,
    onOpenChange,
    onConfirm,
    orderNumber,
    isLoading = false
}: CancellationDialogProps) {
    const [reason, setReason] = useState('')

    const handleSubmit = () => {
        if (reason.trim()) {
            onConfirm(reason.trim())
            setReason('')
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Sifarişi ləğv et #{orderNumber}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                    <div>
                        <Label htmlFor="reason">Ləğv edilmə səbəbi *</Label>
                        <Textarea
                            id="reason"
                            placeholder="Sifarişin ləğv edilmə səbəbini yazın..."
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            className="mt-1"
                            rows={3}
                        />
                    </div>
                    <div className="flex justify-end space-x-2">
                        <Button
                            variant="destructive"
                            onClick={handleSubmit}
                            disabled={!reason.trim() || isLoading}
                        >
                            {isLoading ? 'Ləğv edilir...' : 'Sifarişi ləğv et'}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}