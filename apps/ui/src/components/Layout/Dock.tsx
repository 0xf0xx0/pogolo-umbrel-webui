import {NavLink, useLocation} from 'react-router-dom'
import {motion} from 'framer-motion'

// We import SVGs as React components via `?react` (SVGR):
// This inlines the <svg>, so there’s no extra HTTP request.
// It also gives us the same behaviors as normal DOM elements—easy to size, recolor, and animate.
import HomeIcon from '@/assets/home.svg?react'
import InsightsIcon from '@/assets/insights.svg?react'
import SettingsIcon from '@/assets/settings.svg?react'

import {GradientBorderFromTop} from '@/components/shared/GradientBorders'

import {cn} from '@/lib/utils'

export default function Dock({className}: {className?: string}) {
	const {pathname} = useLocation()
	// We don't have subroutes, so exact matching covers all valid paths
	// and leaves every destination unmarked on 404 routes that start with a valid route (e.g. '/insightss')
	// Query parameters (?tab=advanced) don't affect pathname, so this is safe
	const activeTab =
		pathname === '/'
			? '/'
			: pathname === '/insights'
				? 'insights'
				: pathname === '/settings'
					? 'settings'
					: // On 404 routes we don't highlight any tab
						'none'

	return (
		<nav aria-label='Primary' className={cn('w-max', className)}>
			<div className='relative inline-flex h-9 w-fit items-center justify-center rounded-full bg-dock-gradient py-6 px-1.5 backdrop-blur-2xl ring-white/6'>
				<GradientBorderFromTop />

				<DockTrigger to='/' Icon={HomeIcon} label='Home' active={activeTab === '/'} />
				<DockTrigger to='/insights' Icon={InsightsIcon} label='Insights' active={activeTab === 'insights'} />
				<DockTrigger to='/settings' Icon={SettingsIcon} label='Settings' active={activeTab === 'settings'} />
			</div>
		</nav>
	)
}

function DockTrigger({
	to,
	Icon,
	label,
	active,
}: {
	to: string
	Icon: React.FC<React.SVGProps<SVGSVGElement>>
	label: string
	active: boolean
}) {
	return (
		<NavLink
			to={to}
			end={to === '/'}
			data-state={active ? 'active' : 'inactive'}
			className='group relative inline-flex h-[calc(100%-1px)] flex-1 cursor-pointer items-center justify-center gap-1 rounded-full border border-transparent px-3 py-4.5 text-body-muted text-sm font-medium whitespace-nowrap transition-colors focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:outline-ring focus-visible:ring-[3px] focus-visible:outline-1 data-[state=active]:bg-transparent data-[state=active]:text-body data-[state=active]:delay-200 data-[state=active]:shadow-sm'
		>
			{/* This sliding pill only exists inside the active link, creating the illusion that it slides between destinations.*/}
			{active && (
				<motion.span
					layoutId='dock-pill'
					className='absolute inset-0 -z-10 rounded-full bg-surface-input'
					transition={{type: 'tween', ease: 'easeInOut', duration: 0.2}}
				>
					<GradientBorderFromTop />
				</motion.span>
			)}

			{/* icon: only rendered when active, but animates in/out smoothly */}
			<motion.div
				layout
				initial={false}
				animate={active ? 'show' : 'hide'}
				variants={{
					show: {width: 18, opacity: 1, marginRight: 0},
					hide: {width: 0, opacity: 0, marginRight: 0},
				}}
				transition={{duration: 0.15}}
				className='overflow-hidden shrink-0'
			>
				{active && <Icon aria-hidden='true' focusable='false' className='h-5 w-5' />}
			</motion.div>

			<span className='text-xs font-bold'>{label}</span>
		</NavLink>
	)
}
