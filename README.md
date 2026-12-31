# Adiós año viejo

Página web para decorar una piñata del año viejo, romperla a palazos (entre 5 y 12, al azar; casi siempre entre 5 y 9; a la cuarta falla se acaba la partida) y compartir un video corto de feliz año nuevo. También hay piñata compartida: de 3 a 10 personas se pasan un solo celular y una ruleta dice cuántos palazos, de 1 a 4, le tocan a cada quien. Creado por Creativedition y Navi.

- No pide registro ni tiene servidor: el diseño, las capturas y el último video se guardan en el celular de cada quien.
- Es una página sin paso de compilación: basta con servir esta carpeta, en la raíz o en cualquier ruta.
- Los años y la temporada salen de `js/anio.js`: se abre el 1 de diciembre, el último día es el 6 de enero y los números cambian solos. Para probar otra fecha: `?fecha=2027-12-20`.
- El nombre que se escribe ("Adiós año viejo de…") es opcional, sale en la página y al inicio del video, y no sale del celular más que en el video que cada quien comparte.
- Las figuras están en `js/figuras.js`; ahí dice cómo agregar otra.
- La música son arreglos propios, hechos por código, de melodías de dominio público (de Dale, dale, dale y Auld Lang Syne al Jarabe tapatío, Sobre las olas y la Marcha Radetzky), más piezas originales de varios géneros. La lista completa está en `CANCIONES`, en `js/sonido.js`.
- Al publicar cambios: subir los `?v=` y el número de `sw.js`. Si la página se muda, cambiar `og:image` en `index.html`.

De terceros: Mediabunny y su codificador AAC (`vendor/`, con sus licencias) y las letras Chicle y Rubik (`fuentes/`, licencia OFL).
