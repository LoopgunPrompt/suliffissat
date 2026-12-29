// Forsidens billede ligger i public/forside.webp. Sneen forrest går over i den hvide side.
export function Fjord() {
  return (
    <div className="fjord" aria-hidden="true">
      <img onError={e => { e.currentTarget.style.display = 'none' }} src="/forside.webp" alt="" />
      <svg viewBox="0 0 1440 130" preserveAspectRatio="none"><path fill="#cfdfe6" d="M0 34C120 6 220 20 350 30S590 2 740 18 980 40 1130 16 1340 8 1440 26V130H0Z" /><path fill="#fff" d="M0 48C150 26 260 40 390 46S640 24 780 36 1010 54 1160 34 1350 30 1440 42V130H0Z" /></svg>
    </div>
  )
}
