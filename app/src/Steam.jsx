import React, { useEffect, useRef } from 'react'

// Thin translucent ribbons share a rising disturbance. The outer strands
// drift apart with height and fade before reaching the edge of the image.
function draw(ctx, time) {
  const { sin, cos, PI } = Math
  ctx.clearRect(0, 0, 240, 240)
  ctx.globalCompositeOperation = 'lighter'
  for (let plume = -1; plume <= 1; plume++) {
    const t = time * (1.45 + plume * 0.12) + plume * 2.4
    for (let strand = -5; strand <= 5; strand++) {
      const u = strand / 5
      ctx.beginPath()
      for (let j = 0; j <= 64; j++) {
        const h = j / 64
        const rise = h * 9 - t
        const curl = sin(rise + 0.8 * sin(1.6 * rise + 0.35 * t))
        const drift = h * (23 * curl + 14 * sin(4 * h - 0.52 * t) + 6 * cos(2 * rise + u))
        const width = 8 + 14 * h + 8 * sin(rise + plume)
        const x = 119 + plume * (22 + 7 * h) + drift + width * sin(u * PI * 0.48 + rise * 0.75)
        ctx.lineTo(x, 240 * (1 - h))
      }
      ctx.lineWidth = 2.4 + (1 - u * u) * 3.2
      ctx.globalAlpha = (0.022 + 0.019 * (1 - u * u)) * (1 + 0.26 * sin(t + u))
      ctx.stroke()
    }
  }
}

export default function Steam({ running }) {
  const canvas = useRef(null)
  const elapsed = useRef(0)
  useEffect(() => {
    const ctx = canvas.current.getContext('2d')
    if (!ctx) return
    const light = ctx.createLinearGradient(0, 240, 0, 0)
    light.addColorStop(0, 'rgba(255,235,207,0)')
    light.addColorStop(0.24, 'rgba(255,238,219,.75)')
    light.addColorStop(0.53, 'rgba(255,241,222,.95)')
    light.addColorStop(1, 'rgba(255,242,223,0)')
    ctx.strokeStyle = light
    draw(ctx, elapsed.current)
    if (!running) return
    let frame,
      last = performance.now()
    function tick(now) {
      if (now - last >= 1000 / 30) {
        elapsed.current += Math.min(now - last, 80) / 1000
        last = now
        draw(ctx, elapsed.current)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [running])
  return <canvas className="mist" width="240" height="240" ref={canvas} aria-hidden="true" />
}
