import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
export default { preprocess: vitePreprocess(), compilerOptions: { runes: true }, onwarn: (w, h) => { if (!w.code.startsWith('a11y') && w.code !== 'state_referenced_locally') h(w); } };
