
type Rpc = (fn: string, a?: Record<string, unknown>) => Promise<any>;
/** Anmeldung und Start. Die Abläufe selbst stehen in start.ts. */
class App {
  phase = $state<'load' | 'login' | 'ready' | 'error'>('load'); msg = $state(''); email = $state(''); relogin = $state(false);
  rpc = $state.raw<Rpc | null>(null);
  /** Prüft, ob sich eine Website einbetten lässt (null = unbekannt) */
  probe = $state.raw<((url: string) => Promise<{ ok: boolean | null; url?: string; status?: number } | null>) | null>(null);
  importOld: () => Promise<void> = async () => {}; signOut: () => Promise<void> = async () => {}; login: (e: string, p: string) => Promise<string | null> = async () => null; retry: () => void = () => {};
}
export const app = new App();

