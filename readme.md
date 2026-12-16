# midi-relay

![License](https://img.shields.io/badge/license-MIT-blue)
![Node](https://img.shields.io/badge/node-%3E%3D22.12-green)
![Platform](https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20%7C%20Linux-lightgrey)
![MIDI](https://img.shields.io/badge/protocol-MIDI-orange)

**MIDI over HTTP --- simple, powerful, and production-ready.**

`midi-relay` allows you to send and receive MIDI messages across a
network using JSON-based HTTP requests. It is designed for automation,
control systems, live production environments, and integration with
tools like Bitfocus Companion.

> **About this fork.** This is a maintained fork of
> [josephdadams/midi-relay](https://github.com/josephdadams/midi-relay), which has had no release since 3.6.1.
> It adds stability and security fixes and builds for macOS (Apple Silicon and Intel), Windows and Linux.
> Support is best effort, from a volunteer. Please report problems at
> [github.com/ubahmapk/midi-relay/issues](https://github.com/ubahmapk/midi-relay/issues).

---

## 🚀 Why midi-relay?

- Trigger MIDI from HTTP requests
- Integrate with control systems and automation platforms
- Deploy as a desktop utility or rack-mounted headless service
- Lightweight and reliable
- Built for real-world production environments

Created by **Joseph Adams**\
MIT Licensed\
More projects: https://www.josephadams.dev

---

# ✨ Features

- Send MIDI messages via HTTP POST (JSON payload)
- Receive incoming MIDI and trigger automation
- Cross-network / cross-subnet support
- Bitfocus Companion friendly
- Desktop app (macOS / Windows)
- Headless Linux service (ideal for Raspberry Pi)

---

# 🖥 Desktop Installation (macOS / Windows)

1.  Download the latest release:
    https://github.com/ubahmapk/midi-relay/releases
    (macOS: `arm64` is Apple Silicon, `x64` is Intel)
2.  Launch the application
3.  MIDI ports scan automatically on startup
4.  HTTP server runs on port `4000` (default)

That's it.

## macOS: opening an unsigned app

The macOS builds are not signed with an Apple Developer ID or notarized, so macOS blocks the first launch.
Do one of these once:

- Try to open the app, then go to System Settings, Privacy & Security, scroll down and choose **Open Anyway**.
- Or run `xattr -cr /Applications/midi-relay.app` in Terminal, then open it.

After an update macOS may ask again for Local Network and Automation permission.

---

# ⚠️ Known Issues

- **Windows is untested in this fork.** The installer is built by CI but has not been run. Windows cannot
  create virtual MIDI ports, so no `midi-relay` port appears there; use a tool such as loopMIDI. Reports against
  the original project that are still open: [#50](https://github.com/josephdadams/midi-relay/issues/50) (app does
  not launch on some PCs), [#57](https://github.com/josephdadams/midi-relay/issues/57) (temp folder fills with
  icon files) and [#59](https://github.com/josephdadams/midi-relay/issues/59) (repeated "port opened" notices).
- **Linux and Raspberry Pi** builds and the installer have not been run on real hardware by the maintainer.
  There are no 32-bit (`armv7l`) desktop builds, because Electron 45 does not provide them.
- **macOS** builds are unsigned, as described above.

---

# 🍓 Raspberry Pi / Linux Installation (Headless Mode)

For rack deployments, automation servers, and embedded systems, run
`midi-relay` as a system service.

## Installer

Run this directly on your Raspberry Pi:

```bash
curl -fsSLO https://raw.githubusercontent.com/ubahmapk/midi-relay/main/install.sh
less install.sh   # read it before running it
bash install.sh
```

The installer will:

- Install Node.js (ARM64)
- Install required system libraries (ALSA)
- Clone the repository into `/opt/midi-relay`
- Build native MIDI modules correctly for ARM
- Create a dedicated `midi` system user
- Install and enable a systemd service
- Configure automatic startup on boot

---

## 🔍 Service Management

Check service status:

```bash
sudo systemctl status midi-relay
```

View live logs:

```bash
journalctl -u midi-relay -f
```

The service automatically restarts if it crashes.

---

# 🧪 Development Mode

For development or testing:

```bash
git clone https://github.com/ubahmapk/midi-relay.git
cd midi-relay
corepack enable
yarn install
yarn rebuild midi   # build MIDI for plain Node (install builds it for Electron)
node index.js
```

On macOS / Windows (Electron GUI):

```bash
yarn start
```

---

To build an unsigned macOS `.dmg` on your own machine:

```bash
yarn dist:local
```

---

# 📡 API Example

Send MIDI via HTTP POST:

```json
{
	"type": "noteon",
	"channel": 1,
	"note": 60,
	"velocity": 127
}
```

Default endpoint:

    http://localhost:4000

Full documentation:

📘 See `api.md`

---

# 🛠 Deployment Use Cases

- Church AVL control systems
- Companion integrations
- Remote MIDI triggering
- Automation servers
- Network-controlled hardware
- Rack-mounted MIDI appliances

---

# 📄 License

MIT License © Joseph Adams. This fork keeps the same license.
