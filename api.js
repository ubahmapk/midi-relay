const express = require('express')
const http = require('http')
const socketio = require('socket.io')

const util = require('./util.js')
const config = require('./config.js')
const notifications = require('./notifications.js')
const { isAllowedRequest } = require('./origin.js')
const path = require('path')

const package_json = require('./package.json')
const VERSION = package_json.version

let server = null
let httpServer = null
let io = null

// Every API send goes through here: honors the remote-control toggle and never throws.
function sendIfAllowed(midiObj, callback) {
	if (!config.get('allowControl')) {
		callback({ result: 'remote-control-disabled' })
		return
	}

	try {
		util.sendMIDI(midiObj, callback)
	} catch (error) {
		console.warn('Rejected MIDI message:', error.message)
		callback({ result: 'invalid-midi-message' })
	}
}

function isAllowed(req) {
	let allowed = false
	try {
		allowed = isAllowedRequest(req.headers, config.get('allowedHosts'))
	} catch (error) {
		console.warn('Could not check the request origin, refusing it:', error.message)
	}
	if (!allowed) {
		console.warn(
			`Refused request from another website or unknown host name. Host: ${req.headers.host} Origin: ${req.headers.origin}`,
		)
	}
	return allowed
}

function handleHTTPSend(midiObj, res) {
	sendIfAllowed(midiObj, function (result) {
		if (result.result === 'midi-sent-successfully') {
			//this is just a hack for older versions
			res.send({ result: midiObj.midicommand + '-sent-successfully' })
		} else {
			res.status(result.result === 'remote-control-disabled' ? 403 : 400).send({ result: result.result })
		}
	})
}

class API {
	static start(port) {
		//starts the REST API
		server = express()

		httpServer = new http.Server(server)
		io = new socketio.Server(httpServer, {
			allowEIO3: true,
			allowRequest: (req, callback) => callback(null, isAllowed(req)),
		})

		server.use(function (req, res, next) {
			if (isAllowed(req)) return next()
			res.status(403).send({ result: 'request-origin-not-allowed' })
		})

		server.use(express.json()) //parse json in body

		server.use(express.static(path.join(__dirname, 'static')))

		server.get('/', (req, res) => {
			res.sendFile('index.html', { root: path.join(__dirname, 'static') })
		})

		server.get('/version', function (req, res) {
			res.send({ version: VERSION })
		})

		server.get('/control_status', function (req, res) {
			res.send({ control_status: config.get('allowControl') })
		})

		server.get('/midi_outputs', function (req, res) {
			res.send(util.getMIDIOutputs())
		})

		// GET is the documented method; POST is what the Companion module sends in its
		// "midi-relay 2.x or less" mode, so both do the same thing
		const refresh = function (req, res) {
			util.refreshPorts()
			res.send({ result: 'refresh-command-sent' })
		}
		server.get('/refresh', refresh)
		server.post('/refresh', refresh)

		server.post('/sendmidi', function (req, res) {
			handleHTTPSend(req.body, res)
		})

		server.get('/', function (req, res) {
			res.redirect('/index.html')
		})

		server.use(function (req, res) {
			res.status(404).send({ error: true, url: req.originalUrl + ' not found.' })
		})

		io.sockets.on('connection', (socket) => {
			let ipAddr = socket.handshake.address
			socket.emit('control_status', config.get('allowControl'))

			// An exception thrown inside a socket handler would take down the whole app.
			const on = (event, handler) => {
				socket.on(event, (...args) => {
					try {
						handler(...args)
					} catch (error) {
						console.warn(`Error handling "${event}" from ${ipAddr}:`, error.message)
					}
				})
			}

			// Events that change something are refused while remote control is off.
			const onControl = (event, handler) => {
				on(event, (data) => {
					if (!data) return

					if (!config.get('allowControl')) {
						socket.emit('result', { result: 'remote-control-disabled' })
						return
					}

					handler(data)
				})
			}

			on('version', function () {
				socket.emit('version', VERSION)
			})

			on('control_status', function () {
				socket.emit('control_status', config.get('allowControl'))
			})

			on('midi_outputs', function () {
				socket.emit('midi_outputs', util.getMIDIOutputs())
			})

			on('refresh', function () {
				util.refreshPorts()
			})

			on('sendmidi', function (midiObj) {
				if (midiObj) {
					sendIfAllowed(midiObj, function (result) {
						socket.emit('result', result)
					})
				}
			})

			on('getMidiInputs', function () {
				socket.emit('midi_inputs', util.getMIDIInputs())
			})

			on('getTriggers', function () {
				socket.emit('triggers', util.getTriggers())
			})

			on('getTriggers_download', function () {
				socket.emit('triggers_download', util.getTriggers())
			})

			onControl('trigger_add', function (triggerObj) {
				if (typeof triggerObj === 'object') {
					util.addTrigger(triggerObj)
				}
			})

			onControl('trigger_update', function (triggerObj) {
				if (typeof triggerObj === 'object') {
					util.updateTrigger(triggerObj)
				}
			})

			onControl('trigger_delete', function (triggerId) {
				util.deleteTrigger(triggerId)
			})
		})

		try {
			httpServer.listen(port)
			console.log('REST/Socket.io API server started on: ' + port)
		} catch (error) {
			if (error.code === 'EADDRINUSE') {
				notifications.showNotification({
					title: 'Error',
					body: 'Unable to start server. is midi-relay already running?',
					showNotification: true,
				})
			}
		}

		util.startUp()
	}

	static sendControlStatus() {
		io.sockets.emit('control_status', config.get('allowControl'))
	}

	static sendMIDIBack(midiObj) {
		io.sockets.emit('midi_back', midiObj)
	}
}

module.exports = API
