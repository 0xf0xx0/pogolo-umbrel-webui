// HTTP client for pogolo's REST API.
//
// pogolo runs as a sibling container, so this is the only way we read pool state.
// /api/v1/info is polled by several consumers (widget, UI home, insights), so we
// cache it briefly to avoid hammering pogolo when multiple clients poll at once.

import type {PogoloInfo, GopherInfo, MiniGopherInfo} from '#types'

const POGOLO_API_URL = process.env['POGOLO_API_URL'] || 'http://127.0.0.1:5662'

// How long a fetched info snapshot stays fresh. The UI polls on a ~2s cadence,
// so this collapses concurrent pollers onto one upstream request without
// making the data feel stale.
const INFO_CACHE_MS = 1000

const REQUEST_TIMEOUT_MS = 5000

type CachedInfo = {
	fetchedAt: number
	value: PogoloInfo
}
type CachedGophers = {
	fetchedAt: number
	value: GopherInfo[]
}

let cachedInfo: CachedInfo | undefined
let cachedGophers: CachedGophers | undefined

// Shared promise so concurrent callers during a fetch await the same request
// rather than each starting their own.
let inflightInfo: Promise<PogoloInfo> | undefined
let inflightGophers: Promise<GopherInfo[]> | undefined

async function fetchJson<T>(path: string): Promise<T> {
	const response = await fetch(`${POGOLO_API_URL}${path}`, {
		signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
	})

	if (!response.ok) {
		throw new Error(`pogolo API ${path} responded ${response.status}`)
	}

	return (await response.json()) as T
}

function compareGophers(a: GopherInfo | MiniGopherInfo, b: GopherInfo | MiniGopherInfo) {
	const aNickname = 'nickname' in a ? a.nickname : ''
	const bNickname = 'nickname' in b ? b.nickname : ''

	if (aNickname && bNickname) {
		return aNickname.localeCompare(bNickname) || a.extranonce1.localeCompare(b.extranonce1)
	}
	if (aNickname) return -1
	if (bNickname) return 1
	return a.extranonce1.localeCompare(b.extranonce1)
}

// Get a snapshot of pool stats, served from cache when recent.
export async function getInfo(): Promise<PogoloInfo> {
	if (cachedInfo && Date.now() - cachedInfo.fetchedAt < INFO_CACHE_MS) {
		return cachedInfo.value
	}

	// Fold concurrent callers into the in-flight request
    if (inflightInfo) return inflightInfo

	inflightInfo = fetchJson<PogoloInfo>('/api/v1/info')
        .then((value) => {
            value.gophers.sort(compareGophers)
            // value.blocksFound.push({
            //     "hash": "000000000000000079a9aeebf8ab51a6448b0db1a556eca26cbedf1d6f55b67b",
            //     "gopher": "rental",
            //     "extranonce2": "6a000000",
            //     "difficulty": 9037229305.242638,
            //     "timestamp": 1789162232,
            //     "height": 151973,
            //     "nonce": 2776910114,
            //     "version": 733806592
            // })
            // value.blocksFound.push({
            //     "hash": "000000000000000175e11bb8c8acac417d290746a798bff7c3f53c36aa9cef3c",
            //     "gopher": "yipaxe",
            //     "extranonce2": "2e000000",
            //     "difficulty": 2940774641.812398,
            //     "timestamp": 1789165836,
            //     "height": 151981,
            //     "nonce": 2657912799,
            //     "version": 537395200
            // })
			cachedInfo = {fetchedAt: Date.now(), value}
			return value
		})
		.finally(() => {
			inflightInfo = undefined
		})

	return inflightInfo
}

// Get full stats for a single miner by extranonce1 or nickname.
export async function getGopher(idOrNickname: string): Promise<GopherInfo> {
    return fetchJson<GopherInfo>(`/api/v1/gopher/${encodeURIComponent(idOrNickname)}`)
}
// Get full stats for all miners.
export async function getGophers(): Promise<GopherInfo[]> {
    if (cachedGophers && Date.now() - cachedGophers.fetchedAt < INFO_CACHE_MS) {
		return cachedGophers.value
	}

	// Fold concurrent callers into the in-flight request
    if (inflightGophers) return inflightGophers

    inflightGophers = fetchJson<GopherInfo[]>(`/api/v1/gophers`)
        .then((value) => {
            value.sort(compareGophers)
			cachedGophers = {fetchedAt: Date.now(), value}
			return value
		})
		.finally(() => {
			inflightGophers = undefined
		})

    return inflightGophers
}

// Whether pogolo is reachable. Used for the running indicator on the home page.
export async function isReachable(): Promise<boolean> {
	try {
		await getInfo()
		return true
	} catch {
		return false
	}
}
