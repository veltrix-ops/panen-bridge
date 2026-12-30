/// <reference types="vite/client" />
/** Deklarasi tipe: env Vite dan import file .vue biar TypeScript paham. */

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<Record<string, unknown>, Record<string, unknown>, unknown>
  export default component
}
