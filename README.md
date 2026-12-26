# Noel Aerial Photography

Statisk portfolio för drönarfoto och film. Första versionen behöver inget backend eller build-steg.

## Material
Lägg till eller byt media i `media`-arrayen i `app.js`. Varje objekt använder:

```js
{
  type: "photo",
  category: "coast",
  title: "Bildtitel",
  src: "https://..."
}
```

För video kan du även lägga till `poster` med en bild-URL.

## Kör lokalt
Starta en statisk server i repositoryts rot:

```sh
python3 -m http.server 4173
```

Öppna sedan `http://localhost:4173`.

## Publicera på Vercel
1. Importera repositoryt i Vercel.
2. Välj Framework Preset: **Other**.
3. Lämna build command och output directory tomma.
4. Publicera projektet.

Supabase och ett skyddat administrationsgränssnitt är inte aktiverade i denna statiska version.
