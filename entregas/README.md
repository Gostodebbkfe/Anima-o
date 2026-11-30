# Curta de Natal em 3D — 20 segundos

- **Vídeo novo:** `natal_3d_20s.mp4`
- **Formato:** MP4 (H.264 + AAC), 1920×1080, 30 fps, 20 s
- **Cena:** curta cinematográfico baseado no layout anexado, com o mesmo Papai Noel e o menino, chegada com presente, entrega, reação e aceno final. O vídeo usa quadros 3D novos, movimentos de câmera, neve animada, narração em português do Brasil (voz escolhida `voice-00`) e trilha instrumental original.
- **Miniatura:** `natal_3d_miniatura.jpg`
- **Versão anterior:** `natal_20s.mp4`

## Download direto

[Assistir ou baixar o novo curta 3D (MP4)](https://raw.githubusercontent.com/Gostodebbkfe/Anima-o/arena/0329c6bb-anima-o/entregas/natal_3d_20s.mp4)

## Recriar o novo curta

Na pasta `kit-animacao-3d/projeto`:

```bash
npm ci
python3 -m pip install -r requirements-render.txt
npm run render:natal3d
```

O renderer está em `scripts/render_natal_cinematico.py`; as cenas e os quadros-chave ficam em `public/natal/`.
