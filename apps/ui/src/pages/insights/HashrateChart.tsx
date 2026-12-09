import {useEffect, useId, useLayoutEffect, useMemo, useRef, useState} from 'react'
import type {FocusEvent, KeyboardEvent, PointerEvent as ReactPointerEvent} from 'react'
import {useQuery} from '@tanstack/react-query'

import InsightCard from './InsightsCard'
import {CardContent, CardHeader, CardTitle} from '@/components/ui/card'
import {api} from '@/lib/api'
import {formatHashrate} from '@/lib/formatPool'

import type {MetricHistory} from '#types'

// The pool total is stored under this reserved series id by the backend.
const POOL_SERIES = 'pool'
const NICKNAME_SERIES_PREFIX = 'nickname:'
const ID_SERIES_PREFIX = 'id:'

// Series colours. Chosen to stay distinguishable for the common forms of colour
// blindness: they differ in lightness as well as hue, and avoid a red/green
// pairing. The pool total is always the first (lightest) colour.
const SERIES_COLORS = [
	'var(--color-cyan-400)',
	'var(--color-blue-400)',
	'var(--color-amber-400)',
	'var(--color-violet-400)',
	'var(--color-teal-400)',
	'var(--color-orange-400)',
	'var(--color-sky-300)',
	'var(--color-fuchsia-400)',
]

// Dashed strokes give each series a second, non-colour cue.
const SERIES_DASHES = ['0', '0', '5 3', '2 3', '8 3', '5 3 2 3', '3 2', '1 3']

const VIEW_WIDTH = 720
const VIEW_HEIGHT = 180
const DEFAULT_PLOT_LEFT = 64
const LABEL_WIDTH_PX = 88
const PLOT_TOP = 3
const PLOT_BOTTOM = VIEW_HEIGHT - 3
const TICK_COUNT = 5
const OUTAGE_GAP_MULTIPLIER = 1.5

type Series = {
	id: string
	label: string
	color: string
	dash: string
	// One value per sample, null where the series had no data
	values: (number | null)[]
}

type LogDomain = {
	min: number
	max: number
}

type ActiveSample = {
	timestamp: number
	x: number
	y: number
	points: {
		seriesId: string
		label: string
		color: string
		value: number | null
	}[]
}

function yFor(value: number, domain: LogDomain): number {
	const position = (Math.log(value) - Math.log(domain.min)) / (Math.log(domain.max) - Math.log(domain.min))
	return PLOT_BOTTOM - position * (PLOT_BOTTOM - PLOT_TOP)
}

function buildTicks(domain: LogDomain) {
	const logMin = Math.log(domain.min)
	const logMax = Math.log(domain.max)

	return Array.from({length: TICK_COUNT}, (_, index) => {
		const position = index / (TICK_COUNT - 1)
		const formatted = formatHashrate(Math.exp(logMax - position * (logMax - logMin)))
		return {
			y: PLOT_TOP + position * (PLOT_BOTTOM - PLOT_TOP),
			label: `${formatted.value} ${formatted.unit}`,
		}
	})
}

function xForTimestamp(timestamp: number, startTimestamp: number, endTimestamp: number, plotLeft: number): number {
	const position = endTimestamp === startTimestamp ? 0 : (timestamp - startTimestamp) / (endTimestamp - startTimestamp)
	return plotLeft + position * (VIEW_WIDTH - plotLeft)
}

function buildPath(
	values: (number | null)[],
	domain: LogDomain,
	timestamps: number[],
	intervalMs: number,
	plotLeft: number,
): string {
	if (timestamps.length < 2) return ''

	const startTimestamp = timestamps[0]
	const endTimestamp = timestamps[timestamps.length - 1]
	let path = ''
	let penDown = false

	for (const [index, value] of values.entries()) {
		const timestamp = timestamps[index]
		const previousTimestamp = index > 0 ? timestamps[index - 1] : undefined
		if (
			timestamp === undefined ||
			(previousTimestamp !== undefined && timestamp - previousTimestamp > intervalMs * OUTAGE_GAP_MULTIPLIER)
		) {
			penDown = false
		}

		if (timestamp === undefined || value === null || value <= 0) {
			// Break the line where the series has no data. Zero cannot be shown on a
			// logarithmic scale, so it is a gap too.
			penDown = false
			continue
		}
		path += `${penDown ? 'L' : 'M'}${xForTimestamp(timestamp, startTimestamp, endTimestamp, plotLeft).toFixed(1)} ${yFor(value, domain).toFixed(1)} `
		penDown = true
	}

	return path.trim()
}

export default function HashrateChart() {
	const chartId = useId()
	const headingId = `${chartId}-heading`
	const svgTitleId = `${chartId}-svg-title`
	const svgDescriptionId = `${chartId}-svg-description`
	const instructionsId = `${chartId}-instructions`

	const {data: history, isLoading} = useQuery({
		queryKey: ['pool', 'history'],
		queryFn: () => api<MetricHistory>('/pool/history'),
		refetchInterval: 10_000,
	})

	const {series, domain, count, timestamps} = useMemo(() => {
		// Names are part of the series id, so they remain available after a disconnect.
		const labelFor = (id: string) => {
			if (id === POOL_SERIES) return 'Total'
			if (id.startsWith(NICKNAME_SERIES_PREFIX)) return id.slice(NICKNAME_SERIES_PREFIX.length)
			if (id.startsWith(ID_SERIES_PREFIX)) return id.slice(ID_SERIES_PREFIX.length)
			return id
		}

		const samples = history?.samples ?? []
		if (samples.length === 0) return {series: [] as Series[], domain: null, count: 0, timestamps: [] as number[]}

		// Every series that appears anywhere in the window, pool first
		const ids = new Set<string>()
		for (const sample of samples) for (const id of Object.keys(sample.hashrate)) ids.add(id)
		ids.delete(POOL_SERIES)
		const ordered = [POOL_SERIES, ...[...ids].sort()]

		let peak = 0
		let minimum = Infinity
		const built: Series[] = ordered.map((id, index) => {
			const values = samples.map((sample) => {
				const value = sample.hashrate[id]
				if (value === undefined || !Number.isFinite(value)) return null
				if (value > 0) {
					peak = Math.max(peak, value)
					minimum = Math.min(minimum, value)
				}
				return value
			})

			return {
				id,
				label: labelFor(id),
				color: SERIES_COLORS[index % SERIES_COLORS.length] as string,
				dash: SERIES_DASHES[index % SERIES_DASHES.length] as string,
				values,
			}
		})

		// A flat history still needs a non-zero log domain. Otherwise, use the
		// actual extremes so small clients remain visible beside much larger ones.
		const domain: LogDomain | null =
			peak > 0 && Number.isFinite(minimum)
				? {
						min: peak === minimum ? minimum / 10 : minimum,
						max: peak === minimum ? peak * 10 : peak,
					}
				: null

		return {series: built, domain, count: samples.length, timestamps: samples.map((sample) => sample.timestamp)}
	}, [history])

	const [activeSample, setActiveSample] = useState<ActiveSample | null>(null)
	const [announceSample, setAnnounceSample] = useState(false)
	const [plotLeft, setPlotLeft] = useState(DEFAULT_PLOT_LEFT)
	const chartRef = useRef<HTMLDivElement>(null)
	const ticks = domain ? buildTicks(domain) : []

	useLayoutEffect(() => {
		const chart = chartRef.current
		if (!chart) return

		const updatePlotLeft = () => {
			if (chart.clientWidth === 0) return
			// SVG units scale with the viewport, but HTML labels do not. Convert a
			// readable pixel width into the equivalent responsive SVG offset.
			setPlotLeft(Math.min(VIEW_WIDTH * 0.5, (LABEL_WIDTH_PX / chart.clientWidth) * VIEW_WIDTH))
		}

		updatePlotLeft()
		const observer = new ResizeObserver(updatePlotLeft)
		observer.observe(chart)
		return () => observer.disconnect()
	}, [])

	useEffect(() => {
		const dismissOnOutsidePointer = (event: PointerEvent) => {
			if (!event.target || !chartRef.current?.contains(event.target as Node)) {
				setActiveSample(null)
				setAnnounceSample(false)
			}
		}

		document.addEventListener('pointerdown', dismissOnOutsidePointer)
		return () => document.removeEventListener('pointerdown', dismissOnOutsidePointer)
	}, [])

	const showSample = (sampleIndex: number, y: number) => {
		const startTimestamp = timestamps[0]
		const endTimestamp = timestamps[count - 1]
		const timestamp = timestamps[sampleIndex]
		if (startTimestamp === undefined || endTimestamp === undefined || timestamp === undefined) return

		setActiveSample({
			timestamp,
			x: (xForTimestamp(timestamp, startTimestamp, endTimestamp, plotLeft) / VIEW_WIDTH) * 100,
			y,
			points: series.map((s) => ({
				seriesId: s.id,
				label: s.label,
				color: s.color,
				value: s.values[sampleIndex] ?? null,
			})),
		})
	}

	const showValues = (event: ReactPointerEvent<SVGSVGElement>) => {
		if (count < 2) return
		const bounds = event.currentTarget.getBoundingClientRect()
		if (bounds.width === 0 || bounds.height === 0) return

		const startTimestamp = timestamps[0]
		const endTimestamp = timestamps[count - 1]
		if (startTimestamp === undefined || endTimestamp === undefined) return

		const viewX = Math.min(VIEW_WIDTH, Math.max(plotLeft, ((event.clientX - bounds.left) / bounds.width) * VIEW_WIDTH))
		const targetTimestamp =
			startTimestamp + ((viewX - plotLeft) / (VIEW_WIDTH - plotLeft)) * (endTimestamp - startTimestamp)
		let sampleIndex = 0
		let nearestDistance = Infinity
		for (const [index, timestamp] of timestamps.entries()) {
			const distance = Math.abs(timestamp - targetTimestamp)
			if (distance < nearestDistance) {
				sampleIndex = index
				nearestDistance = distance
			}
		}

		// Announce deliberate taps/clicks, but not continuous pointer movement.
		setAnnounceSample(event.type === 'pointerdown')
		showSample(sampleIndex, Math.min(1, Math.max(0, (event.clientY - bounds.top) / bounds.height)) * VIEW_HEIGHT)
	}

	const hideValue = (event: ReactPointerEvent<SVGSVGElement>) => {
		// Touch pointers leave the SVG immediately after a tap; keep that tooltip
		// visible until the chart is tapped again.
		if (event.pointerType !== 'touch') {
			setActiveSample(null)
			setAnnounceSample(false)
		}
	}

	const showKeyboardSample = (event: KeyboardEvent<HTMLDivElement>) => {
		const currentIndex = activeSample ? timestamps.indexOf(activeSample.timestamp) : count - 1
		const lastIndex = count - 1
		let nextIndex: number

		switch (event.key) {
			case 'ArrowLeft':
			case 'ArrowDown':
				nextIndex = Math.max(0, (currentIndex >= 0 ? currentIndex : lastIndex) - 1)
				break
			case 'ArrowRight':
			case 'ArrowUp':
				nextIndex = Math.min(lastIndex, (currentIndex >= 0 ? currentIndex : lastIndex) + 1)
				break
			case 'Home':
				nextIndex = 0
				break
			case 'End':
				nextIndex = lastIndex
				break
			case 'Escape':
				setActiveSample(null)
				setAnnounceSample(false)
				return
			default:
				return
		}

		event.preventDefault()
		setAnnounceSample(true)
		showSample(nextIndex, VIEW_HEIGHT / 2)
	}

	const focusChart = () => {
		setAnnounceSample(true)
		if (!activeSample) showSample(count - 1, VIEW_HEIGHT / 2)
	}

	const blurChart = (event: FocusEvent<HTMLDivElement>) => {
		if (event.relatedTarget && event.currentTarget.contains(event.relatedTarget as Node)) return
		setActiveSample(null)
		setAnnounceSample(false)
	}

	const activeSampleText = activeSample
		? `${new Date(activeSample.timestamp).toLocaleString()}: ${activeSample.points
				.map((point) => {
					const hashrate = point.value === null ? null : formatHashrate(point.value)
					return `${point.label}: ${hashrate ? `${hashrate.value} ${hashrate.unit}` : 'no data'}`
				})
				.join('; ')}`
		: ''

	return (
		<InsightCard role='region' aria-labelledby={headingId}>
			<CardHeader>
				<CardTitle id={headingId} role='heading' aria-level={2} className='text-body text-xl font-normal'>
					Hashrate <span className='text-body-faint text-xs'>log scale</span>
				</CardTitle>
			</CardHeader>
			<CardContent>
				{isLoading ? (
					<p className='text-body-subtle text-sm'>Loading…</p>
				) : domain === null || count < 2 ? (
					<div className='flex flex-col gap-1 py-4'>
						<span className='text-body-muted text-sm'>Not enough history yet</span>
						<span className='text-body-subtle text-xs'>The chart fills in as pogolo runs; check back in a minute.</span>
					</div>
				) : (
					<div className='flex flex-col gap-3'>
						<div
							ref={chartRef}
							role='group'
							aria-labelledby={headingId}
							aria-describedby={instructionsId}
							tabIndex={0}
							onKeyDown={showKeyboardSample}
							onFocus={focusChart}
							onBlur={blurChart}
							className='relative h-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
						>
							<svg
								viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
								preserveAspectRatio='none'
								className='w-full h-50 overflow-visible cursor-crosshair touch-pan-y'
								role='img'
								aria-labelledby={svgTitleId}
								aria-describedby={svgDescriptionId}
								onPointerMove={showValues}
								onPointerDown={showValues}
								onPointerLeave={hideValue}
							>
								<title id={svgTitleId}>Hashrate over time</title>
								<desc id={svgDescriptionId}>
									Log-scaled hashrate for the pool total and each connected miner. Use the arrow keys on the chart to
									inspect individual samples.
								</desc>
								{/* Five log-spaced grid lines on md+, reduced to three below md. */}
								{ticks.map((tick, index) => (
									<line
										key={tick.y}
										x1={plotLeft}
										x2={VIEW_WIDTH}
										y1={tick.y}
										y2={tick.y}
										stroke='var(--color-line)'
										strokeDasharray='2 4'
										vectorEffect='non-scaling-stroke'
										pointerEvents='none'
										className={index % 2 === 0 ? 'block' : 'hidden md:block'}
									/>
								))}

								{series.map((s) => (
									<path
										key={s.id}
										d={buildPath(s.values, domain, timestamps, history?.intervalMs ?? 0, plotLeft)}
										fill='none'
										stroke={s.color}
										strokeDasharray={s.dash}
										strokeWidth={s.id === POOL_SERIES ? 2 : 1.25}
										strokeLinejoin='round'
										strokeLinecap='round'
										vectorEffect='non-scaling-stroke'
										pointerEvents='none'
									/>
								))}
							</svg>

							{ticks.map((tick, index) => (
								<span
									key={tick.y}
									aria-hidden='true'
									className={`absolute left-0 -translate-y-1/2 truncate px-2 text-[10px] leading-4 text-good pointer-events-none ${index % 2 === 0 ? 'block' : 'hidden md:block'}`}
									style={{
										top: `${(tick.y / VIEW_HEIGHT) * 100}%`,
										width: `${(plotLeft / VIEW_WIDTH) * 100}%`,
									}}
								>
									{tick.label}
								</span>
							))}

							{activeSample && (
								<>
									<div
										className='absolute top-0 bottom-0 w-px -translate-x-1/2 bg-line-strong pointer-events-none'
										style={{left: `${activeSample.x}%`}}
									/>
									<div
										aria-hidden='true'
										className='absolute z-10 w-48 rounded-lg border border-line-strong bg-surface-input/95 px-2.5 py-2 text-xs shadow-lg pointer-events-none'
										style={{
											left: `clamp(96px, ${activeSample.x}%, calc(100% - 96px))`,
											top: `${(activeSample.y / VIEW_HEIGHT) * 100}%`,
											transform:
												activeSample.y < VIEW_HEIGHT * 0.55
													? 'translate(-50%, 12px)'
													: 'translate(-50%, calc(-100% - 12px))',
										}}
									>
										<div className='flex flex-col gap-1'>
											{activeSample.points.map((point) => {
												const hashrate = point.value === null ? null : formatHashrate(point.value)
												return (
													<div key={point.seriesId} className='flex items-center gap-1.5'>
														<span className='h-2 w-2 shrink-0 rounded-full' style={{backgroundColor: point.color}} />
														<span className='min-w-0 truncate text-body-muted'>{point.label}</span>
														<span className='ml-auto whitespace-nowrap text-body font-medium'>
															{hashrate ? `${hashrate.value} ${hashrate.unit}` : '—'}
														</span>
													</div>
												)
											})}
										</div>
										<time
											className='mt-1.5 block border-t border-line pt-1 text-[10px] text-body-subtle'
											dateTime={new Date(activeSample.timestamp).toISOString()}
										>
											{new Date(activeSample.timestamp).toLocaleTimeString([], {
												hour: '2-digit',
												minute: '2-digit',
												second: '2-digit',
											})}
										</time>
									</div>
								</>
							)}
						</div>

						<p id={instructionsId} className='sr-only'>
							Use the left and right arrow keys to inspect samples, Home and End to jump to the first or last sample,
							and Escape to dismiss the values.
						</p>
						<div aria-live='polite' aria-atomic='true' className='sr-only'>
							{announceSample ? activeSampleText : ''}
						</div>

						{/* Legend pairs each colour with its dash pattern and label */}
						<div className='flex flex-wrap gap-x-4 gap-y-1'>
							{series.map((s) => (
								<span key={s.id} className='flex items-center gap-1.5 min-w-0'>
									<svg width='18' height='6' aria-hidden className='shrink-0'>
										<line
											x1='0'
											y1='3'
											x2='18'
											y2='3'
											stroke={s.color}
											strokeDasharray={s.dash}
											strokeWidth={s.id === POOL_SERIES ? 2 : 1.25}
										/>
									</svg>
									<span className='text-body-subtle text-xs truncate' title={s.label}>
										{s.label}
									</span>
								</span>
							))}
						</div>
					</div>
				)}
			</CardContent>
		</InsightCard>
	)
}
