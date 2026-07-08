import { defineConfig } from 'tsup';
export default defineConfig({
    entry: ['src/server.ts'],
    format: ['esm'], // keep this as esm
    target: 'esnext',
    outDir: 'dist',
    clean: true,
    bundle: true,
    splitting: false,
    sourcemap: true,
    // Add this banner to shim require() for cjs dependencies
    banner: {
        js: `import { createRequire } from 'module';
    const require = createRequire(import.meta.url);`,
    },
});
//# sourceMappingURL=tsup.config.js.map