# Klientra

PWA para llevar los pagos y abonos de clientes. Funciona sin conexión y guarda todo en el teléfono.

## Comandos

```bash
pnpm dev     # desarrollo (sin service worker)
pnpm build   # genera el sitio estático en out/, con su sw.js
pnpm test    # pruebas en Chrome; requiere pnpm build antes
pnpm start   # sirve out/ para probar la versión final
```

## Publicar

Sube la carpeta `out/` a cualquier hosting estático **con HTTPS** y sírvela en la raíz del dominio. Abre la dirección una vez con internet, instálala con "Agregar a pantalla de inicio" y desde entonces funciona sin red.

## Flujo de ramas

Cada push a `testing` corre lint, build y pruebas. Si todo pasa, se abre un PR de `testing` a `main`; si ya hay uno abierto, se actualiza solo.

## Cómo funciona

- `lib/db.ts`: IndexedDB. Un registro por cliente, con sus abonos dentro.
- `lib/money.ts`: montos en centavos enteros.
- `scripts/build-sw.mjs`: crea el service worker con la lista de archivos del build.

Los datos existen solo en ese teléfono: no hay respaldo ni sincronización.
