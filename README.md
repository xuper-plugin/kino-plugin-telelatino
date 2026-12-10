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

## Constantes en el vault

Las constantes del protocolo (salt, cripto, cabeceras, device y las tablas de la firma `sign_o3`) no van en el codigo: se cargan en runtime desde el vault de Kino como blob cifrado (AES-128-CBC), con la clave sellada en el manifest (`secrets.constKey`).

1. Pon los valores en `.kino-vault.json` (local, no versionado).
2. `npm run vault:blob` cifra ese archivo en `.kino-vault-blob.json` (tampoco versionado) y escribe `secrets.constKey` en `kino-plugin.json`. Cada ejecucion rota la clave: el blob anterior deja de servir.
3. Pega el contenido de `.kino-vault-blob.json` en https://secrets.kinoverse.app.
4. Vuelve a firmar el manifest.

Requiere ser miembro del grupo de Kino en Telegram. Los tests de vectores reales leen `.kino-vault.json` y se saltan si no existe.
