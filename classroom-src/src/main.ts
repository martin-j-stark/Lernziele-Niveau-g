import './styles/app.css';
import { mount } from 'svelte';
import App from './ui/App.svelte';
import { start } from './lib/start';
mount(App, { target: document.getElementById('root')! });
void start();
if ('serviceWorker' in navigator && import.meta.env.PROD) addEventListener('load', () => void navigator.serviceWorker.register('./sw.js', { scope: './' }).catch((e) => console.warn('sw', e)));
