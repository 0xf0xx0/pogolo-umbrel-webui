import { getSettings } from '../config/config.js'
import { getInfo } from '../pogolo/api-client.js'

import type {ConnectionDetails} from '#types'

// pogolo listens for miners on the stratum port. This is what we show in the
// connect modal / QR code so a miner can be pointed at the pool.
export async function getConnectionDetails(): Promise<ConnectionDetails> {
	const host = process.env['DEVICE_DOMAIN_NAME'] ?? 'umbrella.corp'
	const port = process.env['STRATUM_PORT'] ?? '5661'

	// Miners need the SV1 password when one is configured, so surface it here
	// rather than making the user go dig it out of Settings.
    const settings = await getSettings().catch(() => undefined)
	const pogoloInfo = await getInfo().catch(() => undefined)
	const password = typeof settings?.['password'] === 'string' ? (settings['password'] as string) : ''
	const authorityKeypair = settings?.['authority_keypair']
	const authorityKeyPinned = typeof authorityKeypair === 'string' && authorityKeypair.trim().length > 0

	return {
		stratum: {
			host,
			port,
			uri: `${host}:${port}`,
            password,
			authorityPubkey: pogoloInfo?.authorityPubkey ?? '',
			authorityKeyPinned,
		},
	}
}
