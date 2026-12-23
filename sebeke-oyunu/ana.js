/* Bölümler arası geçiş: adresteki # işaretinden sonrası hangi bölümün görüneceğini söyler. */
function bolumAc() {
  const ad = SAYFA[location.hash.slice(1)] ? location.hash.slice(1) : 'tezgah';
  document.querySelectorAll('.sayfa').forEach(b => { b.hidden = b.id !== ad; });
  document.querySelectorAll('header nav a').forEach(a => { if (a.hash === '#' + ad) { a.setAttribute('aria-current', 'page'); a.scrollIntoView({ block: 'nearest', inline: 'center' }); } else a.removeAttribute('aria-current'); });
  id('ipucuKutu').hidden = true; SAYFA[ad](); scrollTo(0, 0);
}
addEventListener('hashchange', bolumAc);
let boyutSaat; addEventListener('resize', () => { clearTimeout(boyutSaat); boyutSaat = setTimeout(() => { const b = document.querySelector('.sayfa:not([hidden])'); if (b) SAYFA[b.id](); }, 150); });
bolumAc();
