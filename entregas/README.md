# Vídeo de Natal — 20 segundos

- **Arquivo:** `natal_20s.mp4`
- **Formato:** MP4 (H.264 + AAC), 1920×1080, 30 fps, 20 s
- **Direção visual:** usa o layout fornecido como referência para o cenário da entrega de presentes e a vila nevada. O Papai Noel 3D aparece em duas poses — entregando um presente e acenando — com neve, legendas, locução em português do Brasil (voz escolhida `voice-00`) e trilha instrumental original.
- **Miniatura:** `natal_miniatura.jpg`

## Download direto

[Baixar o vídeo natalino (MP4)](https://raw.githubusercontent.com/Gostodebbkfe/Anima-o/arena/0329c6bb-anima-o/entregas/natal_20s.mp4)

## Recriar o vídeo

Na pasta `kit-animacao-3d/projeto`:

```bash
npm ci
python3 -m pip install -r requirements-render.txt
npm run render:natal
```

O renderer é `scripts/render_natal.py`; os recortes do personagem e a referência visual ficam em `public/natal/`.
