import type {ComponentProps} from 'react'

import {Switch} from '@/components/ui/switch'
import {Tooltip, TooltipContent, TooltipProvider, TooltipTrigger} from '@/components/ui/tooltip'

type ToggleProps = Omit<ComponentProps<typeof Switch>, 'checked' | 'onCheckedChange'> & {
	checked: boolean
	onToggle: (v: boolean) => void
	disabledMessage?: string
}

export default function Toggle({checked, onToggle, disabled, disabledMessage, ...props}: ToggleProps) {
	const core = (
		<Switch
			{...props}
			checked={checked}
			onCheckedChange={onToggle}
			disabled={disabled}
			className='h-5 w-9 border-2 shadow-[0_0_8.36px_0_hsla(29_100%_51%_0.2)]
                 data-[state=unchecked]:bg-surface-input
                 data-[state=checked]:bg-pogolo-body
                 data-disabled:bg-[hsl(0_0%_15%)]
                 *:data-[state=unchecked]:bg-body
                 *:data-[state=checked]:bg-surface-input
                 *:data-state:shadow-lg
                 *:data-[state=checked]:translate-x-4'
		/>
	)

	// Disabled buttons cannot receive focus, so the wrapper lets keyboard users reveal the explanation.
	if (disabled && disabledMessage) {
		return (
			<TooltipProvider delayDuration={300}>
				<Tooltip>
					<TooltipTrigger asChild>
						<span tabIndex={0} className='inline-flex'>
							{core}
						</span>
					</TooltipTrigger>
					<TooltipContent side='left' className='max-w-xs text-center'>
						{disabledMessage}
					</TooltipContent>
				</Tooltip>
			</TooltipProvider>
		)
	}
	return core
}
