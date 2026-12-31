# TeleLatino TV

<img src="previews/1.jpg" width="280" alt="TeleLatino TV en Kino">

Plugin de [Kino](https://kinotvapp.github.io/kino-plugins/) para ver películas, series, novelas y TV en vivo de TeleLatino.

- **Entra con un toque.** No pide cuenta ni contraseña: abre una sesión anónima de prueba y la renueva sola.
- **Pantalla propia** con lo nuevo, novelas y series por país, cine y canales. También hay filas en el Inicio, búsqueda y descargas.
- **Canales** en la pestaña En vivo de Kino.
- La sección para adultos solo se abre con el control parental de Kino desbloqueado (Kino 1.0.0 o más nuevo).

## Instalar

En Kino toca **Plugins ▸ Agregar plugins** y busca «TeleLatino TV», o toca **+** y pega la dirección de este repositorio. En la TV, la tienda está en
**Ajustes ▸ Plugins**.

Necesita Kino 0.9.94 o más nuevo, haber validado tu Telegram en Kino y estar en el grupo de Kino.

En los ajustes está **Aportar una sesión anónima**, que viene encendido: cada pocas horas crea una prueba anónima para quienes están en otras
regiones. No usa tu cuenta y puedes apagarlo.

## Desarrollo

```
npm install
npm test
npm run build   # genera plugin.js
```

Las constantes del protocolo no van en el código: se leen cifradas de la bóveda de Kino, con la clave sellada en el manifiesto
(`secrets.constKey`). Para cambiarlas:

1. Pon los valores en `.kino-vault.json` (local, no se sube).
2. `npm run vault:blob` lo cifra en `.kino-vault-blob.json` (tampoco se sube) y escribe la clave sellada en `kino-plugin.json`. Cada vez rota
   la clave: el archivo anterior deja de servir.
3. Pega el resultado en https://secrets.kinoverse.app y vuelve a firmar el manifiesto.
