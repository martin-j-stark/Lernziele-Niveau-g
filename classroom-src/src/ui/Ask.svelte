<script lang="ts">
  let { msg = '', input, buttons, done }: { msg?: string; input?: string; buttons: { v: string; l: string; cls?: string }[]; done: (r: any) => void } = $props();
  // svelte-ignore state_referenced_locally
  let text = $state(input ?? ''); const focus = (el: HTMLInputElement) => { el.focus(); el.select(); };
</script>
<form onsubmit={(e) => { e.preventDefault(); if (input !== undefined) done({ v: buttons[0].v, text }); }}>
  {#if input !== undefined}<div class="form"><label class="fld"><span>{msg}</span><input type="text" bind:value={text} {@attach focus} /></label></div>{:else}<p class="ask-p">{msg}</p>{/if}
  <div class="modal-f"><button type="button" class="btn" onclick={() => done(null)}>Abbrechen</button>{#each buttons as b}<button type={input !== undefined ? 'submit' : 'button'} class="btn {b.cls ?? 'pri'}" onclick={() => input === undefined && done({ v: b.v, text })}>{b.l}</button>{/each}</div>
</form>
