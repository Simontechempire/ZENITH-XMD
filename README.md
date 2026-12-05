<svg width="1200" height="1200" viewBox="0 0 1200 1200" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="zenithBg" x1="0" y1="0" x2="1200" y2="1200" gradientUnits="userSpaceOnUse">
      <stop stop-color="#050607"/>
      <stop offset="0.45" stop-color="#0B1F1A"/>
      <stop offset="0.78" stop-color="#1A1206"/>
      <stop offset="1" stop-color="#050607"/>
    </linearGradient>
    <linearGradient id="zenithGold" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="#FFF3B0"/>
      <stop offset="0.5" stop-color="#F5C518"/>
      <stop offset="1" stop-color="#B8860B"/>
    </linearGradient>
    <linearGradient id="zenithEmerald" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="#7CFFC4"/>
      <stop offset="1" stop-color="#00C27A"/>
    </linearGradient>
    <linearGradient id="zenithAura" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="#FFE9A8"/>
      <stop offset="0.5" stop-color="#00E5A0"/>
      <stop offset="1" stop-color="#7CFFC4"/>
    </linearGradient>
    <filter id="zenithGlow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="10" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="zenithSoft" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="4" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>

  <rect width="1200" height="1200" fill="url(#zenithBg)"/>

  <!-- Aurora rings -->
  <g opacity="0.55" fill="none">
    <circle cx="600" cy="480" r="340" stroke="url(#zenithEmerald)" stroke-width="1.5" opacity="0.35"/>
    <circle cx="600" cy="480" r="285" stroke="url(#zenithGold)" stroke-width="1.2" opacity="0.4"/>
    <circle cx="600" cy="480" r="410" stroke="#FFFFFF" stroke-width="0.8" opacity="0.12"/>
  </g>
  <g opacity="0.22">
    <circle cx="190" cy="190" r="150" fill="#00C27A"/>
    <circle cx="1030" cy="220" r="130" fill="#F5C518"/>
    <circle cx="1020" cy="1010" r="160" fill="#00E5A0"/>
    <circle cx="170" cy="1020" r="130" fill="#F5C518"/>
  </g>

  <!-- Top labels -->
  <g>
    <text x="90" y="110" fill="#FFFFFF" font-family="Verdana, Arial, sans-serif" font-weight="700" font-size="34" letter-spacing="6">WHATSAPP • MULTI-DEVICE</text>
    <text x="90" y="148" fill="#7CFFC4" font-family="Verdana, Arial, sans-serif" font-weight="700" font-size="26" letter-spacing="4">EST. 2026 — SIMON EDITION</text>
  </g>

  <!-- Crown -->
  <g filter="url(#zenithGlow)">
    <path d="M465 235 L510 145 L600 210 L690 145 L735 235 L735 260 L465 260 Z" fill="url(#zenithGold)"/>
    <circle cx="600" cy="175" r="14" fill="#FFFFFF"/>
    <circle cx="510" cy="145" r="9" fill="#00E5A0"/>
    <circle cx="690" cy="145" r="9" fill="#00E5A0"/>
  </g>

  <!-- Main Orb -->
  <g>
    <circle cx="600" cy="480" r="235" fill="#07100D" stroke="url(#zenithGold)" stroke-width="10"/>
    <circle cx="600" cy="480" r="195" fill="#0A1F18" stroke="url(#zenithEmerald)" stroke-width="3"/>
    <!-- Z mark -->
    <path d="M495 395 L705 395 L495 565 L705 565" fill="none" stroke="url(#zenithAura)" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="705" cy="395" r="14" fill="#FFF3B0"/>
    <circle cx="495" cy="565" r="14" fill="#00E5A0"/>
    <!-- Check badge -->
    <g filter="url(#zenithSoft)">
      <circle cx="760" cy="340" r="52" fill="#07100D" stroke="#00E5A0" stroke-width="6"/>
      <path d="M732 340 L755 363 L790 315" stroke="#7CFFC4" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    </g>
    <!-- Small dots -->
    <circle cx="600" cy="680" r="10" fill="#F5C518"/>
    <text x="600" y="730" text-anchor="middle" fill="#FFFFFF" font-family="Verdana, Arial, sans-serif" font-weight="700" font-size="22" letter-spacing="8">AURA PRIME</text>
  </g>

  <!-- Title -->
  <g>
    <text x="600" y="830" text-anchor="middle" fill="#FFFFFF" font-family="Verdana, Arial, sans-serif" font-weight="900" font-size="132" letter-spacing="4">ZENITH</text>
    <text x="600" y="945" text-anchor="middle" fill="url(#zenithGold)" font-family="Verdana, Arial, sans-serif" font-weight="900" font-size="148" letter-spacing="6">XMD</text>
    <text x="600" y="1000" text-anchor="middle" fill="url(#zenithEmerald)" font-family="Verdana, Arial, sans-serif" font-weight="900" font-size="46" letter-spacing="10">AURA PRIME EDITION</text>
  </g>

  <!-- Bottom badges -->
  <g>
    <rect x="90" y="1045" width="195" height="68" rx="18" fill="#0A0A0A" stroke="#00E5A0" stroke-width="3"/>
    <text x="187" y="1088" text-anchor="middle" fill="#FFFFFF" font-family="Verdana, Arial, sans-serif" font-weight="700" font-size="22">⚡ FAST</text>
    <rect x="310" y="1045" width="195" height="68" rx="18" fill="#0A0A0A" stroke="#F5C518" stroke-width="3"/>
    <text x="407" y="1088" text-anchor="middle" fill="#FFFFFF" font-family="Verdana, Arial, sans-serif" font-weight="700" font-size="22">✓ SECURE</text>
    <rect x="530" y="1045" width="195" height="68" rx="18" fill="#0A0A0A" stroke="#7CFFC4" stroke-width="3"/>
    <text x="627" y="1088" text-anchor="middle" fill="#FFFFFF" font-family="Verdana, Arial, sans-serif" font-weight="700" font-size="22">∞ NO LIMIT</text>
    <rect x="750" y="1045" width="195" height="68" rx="18" fill="#0A0A0A" stroke="#FFF3B0" stroke-width="3"/>
    <text x="847" y="1088" text-anchor="middle" fill="#FFFFFF" font-family="Verdana, Arial, sans-serif" font-weight="700" font-size="22">◉ MULTI</text>
    <rect x="970" y="1045" width="140" height="68" rx="18" fill="#0A0A0A" stroke="#FFFFFF" stroke-width="3"/>
    <text x="1040" y="1088" text-anchor="middle" fill="#FFFFFF" font-family="Verdana, Arial, sans-serif" font-weight="700" font-size="22">✦ 365</text>
  </g>
</svg>

<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=12&height=200&section=header&text=Zenith%20Tech%2026%20By%20Simon&fontSize=40&fontColor=fff&animation=fadeIn&fontAlignY=35" />
</p>
<p align="center">
  <img src="https://readme-typing-svg.herokuapp.com?font=Orbitron&weight=800&size=38&duration=3000&pause=1000&color=36BCF7&center=true&vCenter=true&width=800&height=100&lines=Zenith+AND+XMD" />
</p>
<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=12&height=100&section=header&text=%20&fontSize=1" />
</p>

