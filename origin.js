'use strict'

// Decides whether a request may reach the API. Clients without an Origin header
// (Companion, curl, scripts) pass. Browsers must be on a page this server served.
const net = require('net')
const os = require('os')

// A web page on a public domain can point that domain at this machine (DNS
// rebinding) and then look same-origin, so only local-style host names are
// accepted unless listed in the "allowedHosts" setting.
function isAllowedHostName(hostname, allowedHosts) {
	const name = hostname.replace(/^\[|\]$/g, '').replace(/\.$/, '')
	if (net.isIP(name)) return true
	if (!name.includes('.')) return true // localhost and other single-label names
	if (name.endsWith('.local')) return true
	if (name === os.hostname().toLowerCase()) return true
	// a setting that is not a list (a single string, for example) allows nothing extra
	if (!Array.isArray(allowedHosts)) return false
	return allowedHosts.some((host) => String(host).toLowerCase() === name)
}

function parse(url) {
	try {
		return new URL(url)
	} catch {
		return null
	}
}

function isAllowedRequest(headers, allowedHosts) {
	const host = parse(`http://${headers.host}`)
	if (!headers.host || !host || !isAllowedHostName(host.hostname, allowedHosts)) return false

	if (headers.origin === undefined) return true

	const origin = parse(headers.origin)
	return origin !== null && origin.host === host.host
}

module.exports = { isAllowedRequest }
