<script lang="ts">
  import { cleanHtml } from '../lib/html';
  let { w } = $props(); let el: HTMLDivElement, mine = '';
  $effect(() => { const h = w.data.html || ''; if (h !== mine) { mine = h; el.innerHTML = cleanHtml(h); } });
  const input = () => { mine = el.innerHTML; w.data.html = mine; };
  const paste = (e: ClipboardEvent) => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData?.getData('text/plain') ?? ''); };
</script>
<div class="tx" bind:this={el} contenteditable="true" spellcheck="false" role="textbox" tabindex="0" style:text-align={w.data.align} style:--fs={w.data.fs} oninput={input} onpaste={paste}></div>
