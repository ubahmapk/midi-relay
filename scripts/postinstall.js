// Rebuild native modules (midi) for Electron when Electron is installed.
// Headless installs skip dev dependencies, so midi stays built for plain Node.
// To run `node index.js` from a full dev checkout: yarn rebuild midi
try {
	require.resolve('electron')
	require.resolve('electron-builder')
} catch {
	process.exit(0)
}

require('child_process').execSync('electron-builder install-app-deps', {
	stdio: 'inherit',
})
