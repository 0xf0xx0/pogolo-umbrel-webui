import React from 'react'
import {X as XIcon} from 'lucide-react'

import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from '@/components/ui/dialog'

interface InfoDialogProps {
	trigger: React.ReactNode
	title: string
	description: string
	className?: string
}

export default function InfoDialog({trigger, title, description, className}: InfoDialogProps) {
	return (
		<Dialog>
			<DialogTrigger asChild>{trigger}</DialogTrigger>
			<DialogContent
				className={`sm:max-w-106 bg-card-gradient backdrop-blur-2xl border-line border-[0.5px] rounded-2xl ${className || ''}`}
				showCloseButton={false}
			>
				<DialogClose asChild>
					<button
						type='button'
						aria-label={`Close ${title} information`}
						className='absolute top-4 right-4 w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors'
					>
						<XIcon className='w-3 h-3 text-body-muted' />
					</button>
				</DialogClose>
				<DialogHeader>
					<DialogTitle className='text-body text-left'>{title}</DialogTitle>
					<DialogDescription className='text-body-muted whitespace-pre-line text-left'>
						<p>{description}</p>
					</DialogDescription>
				</DialogHeader>
			</DialogContent>
		</Dialog>
	)
}
