import InsightCard from './InsightsCard'
import {CardContent, CardHeader, CardTitle} from '@/components/ui/card'
import {Field, SplitField, BigStat} from '@/components/shared/Field'
import {usePoolInfo, useGophers} from '@/hooks/usePogolo'
import {useSettings} from '@/hooks/useSettings'
import {formatHashrate, formatDifficulty, formatUptimeSeconds} from '@/lib/formatPool'

import type {GopherInfo, MiniGopherInfo} from '#types'

function ClientCard({ mini, info }: { mini: MiniGopherInfo; info: GopherInfo | undefined }) {
    const { data: settings } = useSettings()
    const isMiningToPoolAddr = settings?.['pool_address'] === info?.address
	const hashrate = formatHashrate(info?.hashrate ?? 0)
	const bestDiff = formatDifficulty(info?.bestDifficulty ?? 0)
    const targetDiff = formatDifficulty(info?.targetDifficulty ?? 0)

	// pogolo reports SV1 as 1 and SV2 as 2
	const protocolVersion = info?.protocolVersion ?? mini.protocolVersion
	const protocol = protocolVersion === 2 ? 'SV2' : protocolVersion === 1 ? 'SV1' : '—'

	return (
		<div className='rounded-2xl bg-surface-raised border-line border-[0.5px] p-4 flex flex-col gap-3'>
			<div className='flex items-baseline justify-between gap-2 min-w-0'>
				<h3 className='text-body text-sm font-medium truncate' title={info?.nickname || mini.extranonce1}>
					{info?.nickname || mini.extranonce1}
					{info?.nickname && (
						<span className='text-body-subtle text-xs font-normal'> ({mini.extranonce1})</span>
					)}
				</h3>
				<span className='text-body-faint text-xs italic shrink-0'>{protocol}</span>
			</div>

			<BigStat
				value={hashrate.value || '—'}
				unit={hashrate.unit}
				tone='good'
				title={info ? `${info.hashrate} Mh/s` : undefined}
			/>

			<div className='grid grid-cols-2 gap-x-3 gap-y-2'>
				<Field label='User Agent' value={mini.userAgent || '—'} tone='muted' title={mini.userAgent} />

				{/* Accepted and rejected get their own tones, and the label spells out
				    which is which so the meaning does not rest on colour alone. */}
				<SplitField
					label='Shares (acc / rej)'
					segments={
						info
							? [
									{value: info.sharesAccepted.toLocaleString(), tone: 'good'},
									{value: info.sharesRejected.toLocaleString(), tone: info.sharesRejected > 0 ? 'bad' : 'muted'},
								]
							: [{value: '—', tone: 'muted'}]
					}
					title={info ? `${info.sharesAccepted} accepted, ${info.sharesRejected} rejected` : undefined}
				/>

				<Field
					label='Best Share'
					value={bestDiff.value || '—'}
					unit={bestDiff.unit}
					tone='highlight'
					title={info ? String(info.bestDifficulty) : undefined}
				/>
				<Field
					label='Target Diff'
					value={targetDiff.value || '—'}
					unit={targetDiff.unit}
					tone='accent'
					title={info ? String(info.targetDifficulty) : undefined}
				/>
				<Field
					label='Avg Share Time'
					// pogolo reports averageShareTime in milliseconds
					value={info ? formatUptimeSeconds(info.averageShareTime / 1000) : '—'}
					tone='muted'
				/>
				<Field label='Uptime' value={info ? formatUptimeSeconds(info.uptime) : '—'} tone='muted' />
			</div>

			{info?.address && (
				<Field label='Address' value={isMiningToPoolAddr ? '(mining to pool address)' : info.address} tone='muted' title={isMiningToPoolAddr ? '(mining to pool address)' : info.address} />
			)}
		</div>
	)
}

export default function ClientList() {
    const {data: gophersInfo, isLoading: isLoadingGophers} = useGophers()
	const {data, isLoading: isLoadingInfo} = usePoolInfo()
	const gophers = data?.gophers ?? []
	// /api/v1/info only carries a user agent and id per miner, so fetch the full
	// stats for each connected miner alongside it.
    const details = gophersInfo ?? []


	return (
		<InsightCard role='region' aria-labelledby='connected-gophers-heading'>
			<CardHeader>
				<CardTitle
					id='connected-gophers-heading'
					role='heading'
					aria-level={2}
					className='text-body text-xl font-normal'
				>
					Connected Gophers
					{gophers.length > 0 && (
						<span className='text-body-subtle text-base font-light ml-2'>{gophers.length}</span>
					)}
				</CardTitle>
			</CardHeader>
			<CardContent>
				{isLoadingInfo || isLoadingGophers ? (
					<p className='text-body-subtle text-sm'>Loading…</p>
				) : gophers.length === 0 ? (
					<div className='flex flex-col gap-1 py-4'>
						<span className='text-body-muted text-sm'>No gophers connected</span>
						<span className='text-body-subtle text-xs'>Point your miner at pogolo and it will show up here.</span>
					</div>
				) : (
					<div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
                        {gophers.map((gopher: MiniGopherInfo, _) => (
							<ClientCard key={gopher.extranonce1} mini={gopher} info={details?.find((v: GopherInfo) => v.extranonce1 === gopher.extranonce1)} />
						))}
					</div>
				)}
			</CardContent>
		</InsightCard>
	)
}
