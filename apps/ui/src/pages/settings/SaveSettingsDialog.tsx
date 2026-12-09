import type {RefObject} from 'react'

import {
	AlertDialog,
	AlertDialogContent,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogCancel,
	AlertDialogConfirm,
} from '@/components/ui/alert-dialog'

interface SaveSettingsDialogProps {
	open: boolean
	onOpenChange: (open: boolean) => void
	onSave: () => void
	triggerRef: RefObject<HTMLButtonElement | null>
}

export default function SaveSettingsDialog({open, onOpenChange, onSave, triggerRef}: SaveSettingsDialogProps) {
	return (
		<AlertDialog open={open} onOpenChange={onOpenChange}>
			<AlertDialogContent
				onCloseAutoFocus={(event) => {
					event.preventDefault()
					triggerRef.current?.focus()
				}}
				className='bg-card-gradient backdrop-blur-2xl border-line border-[0.5px] rounded-2xl'
			>
				<AlertDialogHeader>
					<AlertDialogTitle className='font-normal text-body text-xl text-left'>
						Save changes?
					</AlertDialogTitle>
					<AlertDialogDescription className='text-body-muted text-left text-sm space-y-3'>
						<span className='text-sm'>
							These settings are written to pogolo's config file. Restart pogolo for them to take effect.
						</span>
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel type='button'>Cancel</AlertDialogCancel>
					<AlertDialogConfirm
						type='button'
						onClick={() => {
							onOpenChange(false)
							onSave()
                        }}
					>
						Yes
					</AlertDialogConfirm>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	)
}
