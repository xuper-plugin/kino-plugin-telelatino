# kino-plugin-telelatino

Plugin de Kino para TeleLatino, solo VOD (peliculas y series). Cada persona inicia sesion con su propia cuenta en el formulario de Ajustes del plugin (campos `email` y `password`, declarados en `settings` del manifest). Ambos son `required`: sin configurar, Kino bloquea el Home y pide configurar la cuenta.

Exports que Kino invoca: `home`, `search`, `browse`, `episodes`, `resolve`. Los errores del portal se mapean a `kino.error` (`auth_required` / `unavailable`).

E2E de red real (manual): `TL_EMAIL=... TL_PASSWORD=... node test/e2e.mjs`.

## Uso

```
npm install
npm test
npm run build   # genera plugin.js (bundle ESM)
```
