import {formatDistanceToNowStrict} from 'date-fns'

import {usePoolInfo} from '@/hooks/usePogolo'
import {useExplorer} from '@/hooks/useExplorer'
import {formatDifficulty} from '@/lib/formatPool'

// Blocks this pool has found. Newest first.
export default function FoundBlocks() {
	const {data, isLoading} = usePoolInfo()
	const {blockUrl} = useExplorer()

	const blocks = [...(data?.blocksFound ?? [])].sort((a, b) => b.height - a.height)

	if (isLoading) {
		return <div className='h-30 flex items-center px-4 text-body-subtle text-sm'>Loading…</div>
	}

	if (blocks.length === 0) {
		return (
			<div className='h-30 flex flex-col justify-center px-4'>
				<span className='text-body-muted text-sm'>No blocks yet!</span>
				<span className='text-body-subtle text-xs mt-1'>Blocks your gophers mine will show up here.</span>
			</div>
		)
	}

	return (
		<div className='flex gap-3 px-4 py-2'>
			{blocks.map((block) => {
				const difficulty = formatDifficulty(block.difficulty)
				const href = blockUrl(block.hash)

				const height = block.height.toLocaleString()

				return (
					<div
						key={block.hash}
						className='shrink-0 w-45 rounded-2xl bg-surface-raised border-line border-[0.5px] p-3 flex flex-col gap-1'
					>
						{/* Only a link when an explorer is configured */}
						{href ? (
							<a
								href={href}
								target='_blank'
								rel='noreferrer'
								aria-label={`View block ${height} in the explorer (opens in a new tab)`}
								title={`View block ${height} in the explorer`}
								className='text-blue-400 hover:underline text-base font-medium w-fit'
							>
								{height}
							</a>
						) : (
							<span className='text-body text-base font-medium'>{height}</span>
						)}

						<span className='text-body-subtle text-xs'>
							{formatDistanceToNowStrict(new Date(block.timestamp * 1000), {addSuffix: true})}
						</span>
						<span className='text-body-subtle text-xs truncate' title={block.gopher}>
							by {block.gopher}
						</span>
						<span className='text-body-faint text-xs' title={String(block.difficulty)}>
							diff <span className='text-green-400'>{difficulty.value}</span>
							<span className='text-green-400/50'>{difficulty.unit}</span>
						</span>
					</div>
				)
			})}
		</div>
	)
}
