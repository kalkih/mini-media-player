import { build, context } from 'esbuild';

const watch = process.argv.includes('--watch');
const options = {
  entryPoints: ['src/main.ts'],
  outfile: 'dist/mini-media-player-bundle.js',
  bundle: true,
  format: 'esm',
  target: 'es2022',
  minify: !watch,
  logLevel: 'info',
};

if (watch) {
  const ctx = await context(options);
  await ctx.watch();
  await ctx.serve({ servedir: 'dist', host: '0.0.0.0', port: 5059, cors: { origin: ['*'] } });
} else {
  await build(options);
}
