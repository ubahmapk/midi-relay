'use strict'

// Checks that the native MIDI module inside every built app matches the architecture the
// app was built for. A build that bundles the wrong one still looks fine until someone
// runs it, so CI runs this after electron-builder.
//
// Usage: node scripts/check-arch.js [dist-folder]

const fs = require('fs')
const path = require('path')

function archOf(file) {
	const fd = fs.openSync(file, 'r')
	const head = Buffer.alloc(4096)
	fs.readSync(fd, head, 0, head.length, 0)
	fs.closeSync(fd)

	if (head.readUInt32BE(0) === 0x7f454c46) {
		// ELF: machine at offset 18
		const machine = head.readUInt16LE(18)
		return { 0x3e: 'x64', 0xb7: 'arm64' }[machine] || `elf-0x${machine.toString(16)}`
	}
	if (head.readUInt32LE(0) === 0xfeedfacf) {
		// Mach-O 64-bit: cpu type at offset 4
		const cpu = head.readUInt32LE(4)
		return { 0x01000007: 'x64', 0x0100000c: 'arm64' }[cpu] || `macho-0x${cpu.toString(16)}`
	}
	if (head.readUInt32BE(0) === 0xcafebabe) return 'universal'
	if (head[0] === 0x4d && head[1] === 0x5a) {
		// PE: offset to the header at 0x3c, machine right after the signature
		const pe = head.readUInt32LE(0x3c)
		const machine = head.readUInt16LE(pe + 4)
		return { 0x8664: 'x64', 0xaa64: 'arm64' }[machine] || `pe-0x${machine.toString(16)}`
	}
	return 'unknown'
}

function walk(dir, found = []) {
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name)
		if (entry.isDirectory()) walk(full, found)
		else if (entry.name === 'midi.node') found.push(full)
	}
	return found
}

const dist = path.resolve(process.argv[2] || 'dist')
let bad = 0
let count = 0

// each unpacked app folder is named for its target: mac, mac-arm64, win-unpacked,
// linux-unpacked, linux-arm64-unpacked; a name without "arm64" is x64
for (const entry of fs.readdirSync(dist, { withFileTypes: true })) {
	if (!entry.isDirectory() || !/^(mac|win|linux)/.test(entry.name)) continue
	const expected = entry.name.includes('arm64') ? 'arm64' : 'x64'
	for (const file of walk(path.join(dist, entry.name))) {
		const actual = archOf(file)
		const ok = actual === expected
		count++
		if (!ok) bad++
		console.log(`${ok ? 'ok     ' : 'WRONG  '} ${entry.name}: midi.node is ${actual}, expected ${expected}`)
	}
}

if (count === 0) {
	console.error(`No midi.node found under ${dist}; nothing was checked`)
	process.exit(1)
}
process.exit(bad ? 1 : 0)
