import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';

export default defineConfig({
    build: {
        lib: {
            entry: './src/index.ts',
            name: 'react-services-locator',
            fileName: () => `index.js`,
            formats: ['es'],
        },
        rollupOptions: {
            // Also matches subpaths such as react/jsx-runtime, which must come from the app's own React
            external: /^react(-dom)?(\/|$)/,
        },
        sourcemap: true,
        emptyOutDir: true,
    },
    plugins: [
        dts({
            outDir: 'dist',
            insertTypesEntry: true,
            cleanVueFileName: true,
            rollupTypes: true,
            tsconfigPath: './tsconfig.app.json',
        }),
    ],
});
