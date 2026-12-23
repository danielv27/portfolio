<template>
  <!-- Orders come in from the left, and go out to warehouses and carriers. -->
  <svg v-if="name === 'flow'" class="visual" viewBox="0 0 480 360" role="img" aria-label="Parcels moving from web shops and marketplaces, through the platform, to warehouses and carriers">
    <g fill="none" stroke-linejoin="round">
      <g stroke="#0f5c47" stroke-width="26"><path v-for="d in belts" :key="d" :d="d" /></g>
      <g stroke="#ff8c00" stroke-width="15"><path v-for="(d, i) in belts" :key="d" class="parcels" :style="{ animationDelay: `${i * -0.9}s` }" :d="d" /></g>
    </g>
    <rect x="186" y="126" width="108" height="108" rx="28" fill="#fff" />
    <path d="M240 152 268 166V196L240 210 212 196V166ZM212 166 240 180 268 166M240 180V210" fill="none" stroke="#0f7859" stroke-width="6" stroke-linejoin="round" />
    <g v-for="stop in stops" :key="stop.name">
      <rect :x="stop.x" :y="stop.y" width="146" height="52" rx="26" fill="#002621" />
      <text :x="stop.x + 73" :y="stop.y + 32" fill="#fff" text-anchor="middle">{{ stop.name }}</text>
    </g>
  </svg>

  <!-- A scan passes over an app. What it finds is listed by severity, and then fixed. -->
  <svg v-else-if="name === 'scan'" class="visual" viewBox="0 0 480 360" role="img" aria-label="A security scan of an app: the problems it finds are listed by severity and fixed one by one">
    <rect x="12" y="16" width="456" height="328" rx="26" fill="#172b4f" />
    <circle v-for="x in [42, 64, 86]" :key="x" :cx="x" cy="42" r="6" fill="#2f6bf2" />
    <rect v-for="n in 24" :key="n" :x="cellX(n - 1)" :y="cellY(n - 1)" width="34" height="32" rx="8" fill="#27437a" />
    <g v-for="finding in findings" :key="finding.severity" :style="{ '--at': `${finding.at}s` }">
      <rect class="cell" :x="cellX(finding.cell)" :y="cellY(finding.cell)" width="34" height="32" rx="8" />
      <g class="finding">
        <rect x="226" :y="finding.y" width="218" height="54" rx="16" fill="#0c1a33" />
        <rect x="236" :y="finding.y + 11" width="88" height="32" rx="10" :fill="finding.color" />
        <text x="280" :y="finding.y + 33" fill="#0c1a33" text-anchor="middle">{{ finding.severity }}</text>
        <rect x="336" :y="finding.y + 23" :width="finding.length" height="8" rx="4" fill="#7f94ba" />
        <path class="fixed" :d="`M412 ${finding.y + 27}l7 7 12-14`" fill="none" stroke="#bfe3ff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />
      </g>
    </g>
    <rect class="scan" x="30" y="66" width="178" height="5" rx="2.5" fill="#fff" />
  </svg>

  <!-- The same app on a desktop, in a browser and on a phone. -->
  <svg v-else class="visual" viewBox="0 0 480 360" role="img" aria-label="The same app on a desktop screen, a tablet and a phone">
    <g v-for="device in devices" :key="device.x">
      <path v-if="device.stand" d="M172 262H228L240 316H160Z" fill="#1746c7" />
      <rect :x="device.x" :y="device.y" :width="device.w" :height="device.h" :rx="device.r" fill="#0c1a33" />
      <svg :x="device.x + 9" :y="device.y + 9" :width="device.w - 18" :height="device.h - 18">
        <rect width="100%" height="100%" :rx="device.r - 8" fill="#fff" />
        <rect x="8%" y="8%" width="40%" height="7%" rx="4" fill="#0c1a33" />
        <rect class="card" x="8%" y="22%" width="84%" height="34%" rx="9" />
        <rect x="8%" y="63%" width="39%" height="28%" rx="9" fill="#cddcff" />
        <rect x="53%" y="63%" width="39%" height="28%" rx="9" fill="#bfe3ff" />
      </svg>
    </g>
  </svg>
</template>

<script setup lang="ts">
export type Visual = 'flow' | 'scan' | 'devices'

defineProps<{ name: Visual }>()

const belts = [
  'M100 70H130Q160 70 160 100V130Q160 160 190 160H240',
  'M100 290H130Q160 290 160 260V230Q160 200 190 200H240',
  'M240 160H290Q320 160 320 130V100Q320 70 350 70H380',
  'M240 200H290Q320 200 320 230V260Q320 290 350 290H380',
]

const stops = [
  { name: 'Web shops', x: 0, y: 44 },
  { name: 'Marketplaces', x: 0, y: 264 },
  { name: 'Warehouses', x: 334, y: 44 },
  { name: 'Carriers', x: 334, y: 264 },
]

const cellX = (cell: number) => 36 + (cell % 4) * 44
const cellY = (cell: number) => 72 + Math.floor(cell / 4) * 42

// Each is found when the scan line reaches its cell.
const findings = [
  { severity: 'High', cell: 2, at: 0.45, y: 68, length: 56, color: '#ffab6b' },
  { severity: 'Critical', cell: 9, at: 1.3, y: 132, length: 40, color: '#ff7d70' },
  { severity: 'Medium', cell: 15, at: 1.85, y: 196, length: 62, color: '#f7f5ef' },
  { severity: 'Low', cell: 20, at: 2.95, y: 260, length: 48, color: '#bfe3ff' },
]

const devices = [
  { x: 40, y: 34, w: 320, h: 232, r: 20, stand: true },
  { x: 262, y: 120, w: 150, h: 200, r: 20 },
  { x: 374, y: 186, w: 88, h: 160, r: 18 },
]
</script>

<style scoped>
.visual {
  display: block;
  width: 100%;
  max-width: 32rem;
  margin-inline: auto;
}

text {
  font-size: 18px;
  font-weight: 600;
}

.parcels {
  stroke-dasharray: 18 58;
  animation: ride 2.4s linear infinite;
}

.scan {
  animation: scan 10s linear infinite;
}

.cell {
  fill: #bfe3ff;
  animation: cell 10s var(--at) infinite backwards;
}

.finding {
  animation: finding 10s var(--at) infinite backwards;
}

.fixed {
  stroke-dasharray: 32;
  animation: fixed 10s var(--at) infinite backwards;
}

.card {
  fill: #2f6bf2;
  animation: tint 9s infinite;
}

@keyframes ride {
  to {
    stroke-dashoffset: -76;
  }
}

@keyframes scan {
  0% {
    opacity: 1;
    transform: none;
  }

  32% {
    opacity: 1;
    transform: translateY(252px);
  }

  34%, 98% {
    opacity: 0;
    transform: translateY(252px);
  }

  99% {
    opacity: 0;
    transform: none;
  }
}

/* Found, then fixed, then cleared before the next scan. */
@keyframes cell {
  0%, 72%, 100% {
    fill: #27437a;
  }

  2%, 38% {
    fill: #ff7d70;
  }

  42%, 68% {
    fill: #bfe3ff;
  }
}

@keyframes finding {
  0% {
    opacity: 0;
    transform: translateX(-14px);
  }

  4%, 67% {
    opacity: 1;
    transform: none;
  }

  70%, 100% {
    opacity: 0;
    transform: none;
  }
}

@keyframes fixed {
  0%, 38% {
    stroke-dashoffset: 32;
  }

  42%, 100% {
    stroke-dashoffset: 0;
  }
}

@keyframes tint {
  0%, 28%, 100% {
    fill: #2f6bf2;
  }

  34%, 61% {
    fill: #0f7be0;
  }

  67%, 94% {
    fill: #ff7d70;
  }
}

@media (prefers-reduced-motion: reduce) {
  .parcels,
  .cell,
  .finding,
  .fixed,
  .card {
    animation: none;
  }

  .scan {
    display: none;
  }
}
</style>
