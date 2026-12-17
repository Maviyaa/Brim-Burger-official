// Use the same switch on Windows, macOS and Linux without a shell-specific env assignment.
const { spawnSync } = require('node:child_process');
const build = spawnSync(process.execPath, [require.resolve('next/dist/bin/next'), 'build'], {
  stdio: 'inherit',
  env: { ...process.env, NEXT_PUBLIC_BRIM_STATIC: '1' },
});
if (build.error) throw build.error;
process.exitCode = build.status ?? 1;
