import {X as XIcon, Info} from 'lucide-react'

import Logo from '@/assets/logo.svg?react'

import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from '@/components/ui/dialog'
import {Button} from '@/components/ui/button'

import {GradientBorderFromTop} from '@/components/shared/GradientBorders'
import {usePoolInfo} from '@/hooks/usePogolo'
import {useConnectionDetails} from '@/hooks/useConnectionDetails'
import {chainColor} from '@/lib/chainColor'

export default function About() {
	const {data: connDetails} = useConnectionDetails()
	const {data: info, isLoading} = usePoolInfo()

	const chainClass = chainColor(info?.activeChain)
	const apiLicenseHost = connDetails?.stratum.host
	const apiLicense = apiLicenseHost
		? `${window.location.protocol}//${apiLicenseHost}:5662/license.txt`
		: undefined
	return (
		<Dialog>
			<DialogTrigger asChild>
				<Button
					type='button'
					aria-label='About pogolo'
					className='not-last-of-type:cursor-pointer rounded-full bg-button-gradient backdrop-blur-xl'
				>
					<GradientBorderFromTop />
					<Info className='w-5 h-5' />
					<span className='text-sm text-body font-medium hidden md:flex'>About</span>
				</Button>
			</DialogTrigger>
			<DialogContent
				className='bg-card-gradient overflow-auto backdrop-blur-2xl border-line border-[0.5px] rounded-2xl max-h-[90vh] flex flex-col sm:max-w-[100vw] sm:max-h-screen md:max-w-3xl xl:max-w-5xl 2xl:max-w-7xl'
				showCloseButton={false}
			>
				<GradientBorderFromTop />
				<DialogClose asChild>
					<button
						type='button'
						aria-label='Close about dialog'
						className='absolute top-4 right-4 w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors'
					>
						<XIcon className='w-3 h-3 text-body-muted' />
					</button>
				</DialogClose>
				<DialogHeader>
					<DialogTitle asChild className='font-bold text-body text-lg text-left'>
						<h2 className='flex items-center gap-2'>
							<Logo aria-hidden='true' className='w-15 h-15 text-body' />

							<span>
								pogolo{' '}
								{isLoading ? (
									<span>v—</span>
								) : info?.version ? (
									<span>
										v{info.version}
										{info.activeChain && (
											<>
												{' '}on <span className={chainClass}>{info.activeChain}</span>
											</>
										)}
									</span>
								) : (
									<span>Version unavailable</span>
								)}
								<br />
								<span className='text-sm'>
									<a className='text-blue-400 hover:underline' href='https://git.0xf0xx0.eth.limo/0xf0xx0/pogolo'>
										repository
									</a>{' '}
									|{' '}
									<a className='text-blue-400 hover:underline' href='https://github.com/0xf0xx0/pogolo/issues'>
										issue tracker
                                    </a>{' '}
                                    |{' '}
                                    <a className='text-blue-400 hover:underline' href='https://osmu.xyz/t/pogolo-local-golang-pool/28'>
										forum thread
                                    </a>{' '}
                                    |{' '}
                                    <a className='text-blue-400 hover:underline' href='bitcoin:?sp=sp1qqwe4hnp6yzaa548f5snn6v22l47mkc5dvwqv0lrghklakfns0v67kqknueh9kjelwl25stc7jtm4sp34ykn9ysjrhumxx95cdep934yyjs5vrgw5&label=pogolo%20donation&amount=0.00001'>
										donate (silent payment)
                                    </a>
								</span>
							</span>
						</h2>
					</DialogTitle>
					<DialogDescription className='text-body text-left text-sm'>
						<div>
							<p>thanks for runnin pogolo :3</p>
							<p>feedback is welcome, i'd love to know how pogolo is servin you uwu</p>
						</div>
					</DialogDescription>
				</DialogHeader>
				<div className='md:gap-4 text-body-muted text-sm'>
					<div>
						<i>
							<p>
								This program is free software: you can redistribute it and/or modify it under the terms of the GNU
								Affero General Public License as published by the Free Software Foundation, either version 3 of the
								License, or (at your option) any later version.
							</p>
							<br />
							<p>
								This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even
								the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU Affero General
								Public License for more details.
							</p>
							<br />
							<p>
								A copy of the GNU Affero General Public License is embedded within this program. It can be acquired via{' '}
								<code>pogolo --license</code> and the API endpoint{' '}
								{apiLicense ? (
									<a className='text-blue-400 hover:underline' href={apiLicense}>
										/license.txt
									</a>
								) : (
									<span aria-disabled='true' className='text-body-muted'>
										/license.txt (unavailable)
									</span>
								)}
								. Otherwise, see{' '}
								<a className='text-blue-400 hover:underline' href='https://www.gnu.org/licenses/'>
									https://www.gnu.org/licenses/
								</a>
								.
							</p>
						</i>
					</div>
				</div>
			</DialogContent>
		</Dialog>
	)
}
