import {motion, AnimatePresence} from 'framer-motion'

import {Card, CardContent} from '@/components/ui/card'
import {GradientBorderTopBottom, GradientBorderFromCorners} from '@/components/shared/GradientBorders'
import HorizontalFadeScroll from '@/components/shared/HorizontalFadeScroll'
import StatusDot from './StatusDot'
import LogStream from './LogStream'
import PoolStats from './PoolStats'
import FoundBlocks from './FoundBlocks'

import {usePoolStatus, usePoolInfo} from '@/hooks/usePogolo'
import {formatUptimeSeconds} from '@/lib/formatPool'

export default function HomePage() {
	const {data: status, isError, isLoading: isStatusLoading} = usePoolStatus()
	const {data: info} = usePoolInfo()

	const running = !isError && status?.running === true
	const uptime = running && info?.uptime ? formatUptimeSeconds(info.uptime) : null

	return (
		<>
			<Card
				role='region'
				aria-labelledby='pool-overview-heading'
				className='bg-card-gradient backdrop-blur-2xl border-none mb-5 pt-4 pb-0 md:pb-4 rounded-3xl'
			>
				<h2 id='pool-overview-heading' className='sr-only'>
					Pool overview
				</h2>
				<GradientBorderTopBottom depth='7%' />
				<CardContent className='flex flex-col md:flex-row px-4 items-center'>
					{/* Live pogolo log output + running status */}
					<div className='relative w-full flex-none md:flex-1 h-64 md:h-96 rounded-2xl bg-surface-sunken border-line border-[0.5px] overflow-hidden'>
						<GradientBorderFromCorners />

						<LogStream />

						{/* Running status floats above the log output */}
						<AnimatePresence mode='wait'>
							{/* Only show status when we have data (not loading) */}
							{!isStatusLoading && (
								<motion.div
									// the key prop tells Motion when state flips
									key={running ? 'running' : 'stopped'}
									initial={{opacity: 0}}
									animate={{opacity: 1}}
									exit={{opacity: 0}}
									transition={{duration: 0.25}}
									className='absolute top-3 left-3 flex items-center gap-1 justify-center pointer-events-none select-none bg-surface/60 backdrop-blur-sm rounded-full pl-1 pr-3 py-0.5'
								>
									<StatusDot running={running} />

									{running ? (
										<>
											<span role='status' className='text-running text-sm font-medium ml-1'>Running</span>
											{uptime && <span className='text-body-muted text-sm font-normal'>for {uptime}</span>}
										</>
									) : (
										<span role='status' className='text-stopped text-sm font-medium ml-1'>Not running</span>
									)}
								</motion.div>
							)}
						</AnimatePresence>
					</div>

					{/* Pool stats - to the right on desktop and below on mobile */}
					<div className='w-full md:w-55 flex flex-col items-center mt-4 md:mt-0 pb-7 md:pb-0'>
						<PoolStats />
					</div>
				</CardContent>
			</Card>

			{/* Found blocks — horizontally scrollable on mobile */}
			<div className='w-full mt-4'>
				<h2 id='found-blocks-heading' className='text-body-subtle text-sm font-normal ml-4'>
					Blocks Found
				</h2>
				<HorizontalFadeScroll aria-labelledby='found-blocks-heading'>
					<FoundBlocks />
				</HorizontalFadeScroll>
			</div>
		</>
	)
}
