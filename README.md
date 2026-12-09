# kino-plugin-telelatino

Plugin de Kino para TeleLatino, solo VOD (peliculas y series). El login esta embebido en el plugin (sin configuracion del usuario).

Exports que Kino invoca: `home`, `search`, `browse`, `episodes`, `resolve`. Los errores del portal se mapean a `kino.error` (`auth_required` / `unavailable`).

## Uso

```
npm install
npm test
npm run build   # genera plugin.js (bundle ESM)
```
