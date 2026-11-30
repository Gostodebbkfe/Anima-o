# Vídeos de Natal

## YouTube Shorts — “Presente ou carvão?”

- **Arquivo:** `natal_shorts_carvao.mp4`
- **Formato:** MP4 (H.264 + AAC), vertical 1080×1920, 30 fps, 34 s
- **História:** na tradição antiga, Ana recebe um brinquedo por ser gentil e compartilhar; Pedro, que aprontou e não quis dividir, encontra carvão na meia. Um bilhete oferece uma nova chance, e ele decide ajudar a irmã.
- **Visual e áudio:** cenas 3D em formato vertical, câmera e neve animadas, narração em português do Brasil com a voz escolhida `voice-00` e trilha instrumental.
- **Capa:** `natal_shorts_capa.jpg`

[Assistir ou baixar o YouTube Short (MP4)](https://raw.githubusercontent.com/Gostodebbkfe/Anima-o/arena/0329c6bb-anima-o/entregas/natal_shorts_carvao.mp4)

## Curta em 16:9 — “Uma história de Natal”

- **Arquivo:** `natal_3d_20s.mp4`
- **Formato:** MP4 (H.264 + AAC), 1920×1080, 30 fps, 20 s
- **Capa:** `natal_3d_miniatura.jpg`

[Assistir ou baixar o curta de 20 segundos](https://raw.githubusercontent.com/Gostodebbkfe/Anima-o/arena/0329c6bb-anima-o/entregas/natal_3d_20s.mp4)

## Renderizar

Na pasta `kit-animacao-3d/projeto`:

```bash
npm ci
python3 -m pip install -r requirements-render.txt
npm run render:shorts      # YouTube Shorts vertical
npm run render:natal3d     # curta horizontal de 20 s
```

Os renderizadores e quadros-chave ficam em `scripts/` e `public/natal/`.
