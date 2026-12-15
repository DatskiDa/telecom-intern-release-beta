export function MeetingArt({ index }: { index: 0 | 1 | 2 }) {
  return <svg className="center-meeting__art" aria-hidden="true" viewBox="0 0 64 64" shapeRendering="crispEdges">
    <circle cx="32" cy="32" r="29" fill="#dbeeff" />
    <path fill="#aacff8" d="M1 54V42h6v-8h8v12h6v-6h23v4h5V32h7v8h6v14z" />
    <path stroke="#235196" strokeWidth="2" d="M0 55h64" />
    {index === 0 && <>
      <path stroke="#183e7b" strokeWidth="3" fill="none" d="M18 54L32 14l14 40M21 45h22L26 32h12L21 45M32 14V6" />
      <path stroke="#3179eb" strokeWidth="3" fill="none" d="M23 7l-6 6v7l6 6M16 3L8 11v11l8 8M41 7l6 6v7l-6 6M48 3l8 8v11l-8 8" />
      <path fill="#ff7049" d="M29 12h6v8h-6zM17 51h30v3H17z" />
      <path fill="#4289ef" d="M21 24h22v4H21zM18 38h28v4H18z" />
    </>}
    {index === 1 && <>
      <path fill="#173669" d="M7 54V43h4v-4h10v-6h-5V18h24v15h-5v6h9v4h4v11z" />
      <path fill="#ffbe86" d="M19 21h18v10h-4v4H23v-4h-4z" />
      <path fill="#173669" d="M24 24h3v4h-3zM33 24h3v4h-3z" />
      <path fill="#ffaf23" d="M12 21v-4h4v-6h5V8h14v3h5v6h4v4z" />
      <path fill="#fff1ac" d="M25 8h5v8h-5z" />
      <path fill="#337be6" d="M10 54V44h5v-3h7l6 7 6-7h7v3h4v10z" />
      <path fill="white" d="M16 41h3v13h-3zM37 41h3v13h-3z" />
      <path fill="#164fb6" d="M41 25h23v13H51l-6 6v-6h-4z" />
      <path stroke="white" strokeWidth="3" strokeDasharray="3 3" d="M45 32h16" />
    </>}
    {index === 2 && <>
      <path fill="#2356ad" d="M12 9h38v45H12z" />
      <path fill="white" d="M16 13h30v37H16z" />
      <path fill="#15356a" d="M22 7h5V4h8v3h5v9H22z" />
      {[22,32,42].map(y => <g key={y} transform={`translate(20 ${y})`}>
        <path stroke="#3078e5" strokeWidth="2" fill="none" d="M0 0l2 2 4-5M10 0h11" />
      </g>)}
      <g transform="rotate(35 48 34)">
        <path fill="#ffad20" d="M44 13h8v35h-8z" />
        <path fill="#ff7049" d="M44 13h8v6h-8z" />
        <path fill="#183e7b" d="M44 48h8l-4 7zM44 19h8v3h-8z" />
      </g>
    </>}
  </svg>
}
