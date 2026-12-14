const blocks = Array.from({ length: 96 }, (_, index) => {
  const x = (index % 12) * 110
  const y = Math.floor(index / 12) * 88
  return <g key={index} transform={`translate(${x} ${y})`}>
    <rect width="103" height="81" rx="6" fill={index % 11 === 3 ? '#1a4847' : '#192e42'} />
    {index % 11 !== 3 && Array.from({ length: 6 }, (_, i) => {
      const height = 10 + (index * 7 + i * 11) % 20
      return <rect key={i} x={8 + i % 3 * 31} y={7 + Math.floor(i / 3) * 36}
        width={12 + (index + i * 9) % 15} height={height} rx="1" fill="#294156" stroke="#355169" />
    })}
  </g>
})

export function OutageCity({ links, live }: { links: number[]; live: boolean }) {
  const river = 'M-20 445 Q180 360 370 450 T720 455 T1050 405'
  return <svg viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
    <rect width="1000" height="600" fill="#40536a" />
    <g transform="rotate(-14 500 300) translate(-150 -80)">{blocks}</g>
    <path d={river} stroke="#47738a" strokeWidth="61" />
    <path d={river} stroke="#0c3856" strokeWidth="56" />
    <path d="M-10 350 L1050 85 M195 -10 L350 610 M685 -10 L840 610 M0 50 Q500 500 1010 250" stroke="#58687a" strokeWidth="9" />
    <path d="M165 150 H835" stroke="#85aabb" strokeWidth="3" strokeDasharray="6 8" />
    {links.map((node, index) => {
      const x = (index + .5) * 1000 / 3
      const line = node ? `M${node === 2 ? 166 : 834} 150 V${node === 2 ? 325 : 365} H${x} V450` : `M500 150 V285 H${x} V450`
      return <g key={index}>
        <path d={line} stroke="#071a2b" strokeWidth="12" />
        <path d={line} stroke={node ? (live ? '#62ffdb' : '#ffcf79') : '#ff806e'} strokeWidth="4" strokeDasharray={live ? undefined : '12 8'} />
        {live && !!node && <path className="signal" d={line} stroke="white" strokeWidth="6" strokeDasharray="18 180" />}
        {live && !!node && Array.from({ length: 36 }, (_, i) =>
          <rect key={i} x={x - 144 + (i * 79) % 285} y={510 + (i * 31) % 86}
            width="6" height="4" fill="#ffda88" className="outage-light" />)}
      </g>
    })}
  </svg>
}
