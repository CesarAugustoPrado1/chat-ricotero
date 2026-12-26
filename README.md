# Chat ricotero

Un chat que contesta solo con versos textuales de un archivo de letras. El programa elige qué líneas mostrar, pero nunca escribe texto propio: lo que se ve sale tal cual del archivo.

## Cómo usarlo

Hace falta [Node.js](https://nodejs.org) 22.9 o más nuevo.

```
npm install
npm start
```

Después abrí http://localhost:3000. Sin letras cargadas arranca con unos versos de muestra inventados.

## Dónde van las letras

Guardá tu archivo como `datos/letras.txt` (texto plano) y reiniciá el chat. La estructura es el título del tema, abajo un verso por línea y, cuando termina, el título del tema siguiente, sin líneas vacías.

Los títulos se reconocen comparando con `datos/discografia.txt`, sin importar mayúsculas, tildes ni signos. Para revisar que se hayan reconocido bien:

```
npm run verificar
```

`datos/letras.txt` está en `.gitignore` a propósito: las letras tienen derechos de autor y este repositorio es público.

## Cómo elige los versos

- **Con Claude:** copiá `.env.example` como `.env` y poné tu clave de la API de Anthropic. Claude recibe los versos numerados y la charla, y devuelve solo números de verso. En cada mensaje se envía el archivo de letras a la API, que se cobra por uso.
- **Sin clave:** busca versos que compartan palabras o temas con el mensaje. Es gratis, pero las respuestas tienen bastante menos sentido.

Si Claude falla, contesta el buscador. Cada respuesta tiene como máximo tres versos.

## Pruebas

```
npm test
```
