// The "under construction" notice, shown every time the site is opened in a fresh tab, on whichever page that is. Once closed it stays away in that tab,
// also after a refresh or on the other pages. When the site is finished: delete this file, its line in the 5 pages and its block in style.css.
const KEY = 'notice';
let seen = false;
try { seen = sessionStorage.getItem(KEY) === 'seen'; } catch (e) {}
if (!seen && window.HTMLDialogElement) {
  const d = document.createElement('dialog');
  d.className = 'notice';
  d.tabIndex = -1;
  d.setAttribute('aria-labelledby', 'notice-title');
  d.setAttribute('aria-describedby', 'notice-text');
  // the drawing: the solid floors are what is online, the dashed floors are what is still to come (same parts as the drawing on About)
  d.innerHTML = `<div class="notice-text">
<h2 id="notice-title">Under construction</h2>
<p id="notice-text">This website is a work in progress, not the finished product. Nothing here is final.</p>
<dl>
<div><dt>May change</dt><dd>Layout, drawings and text</dd></div>
<div><dt>Still to come</dt><dd>Our projects, real photographs and news</dd></div>
</dl>
<form method="dialog"><button>Continue to the website<svg viewBox="0 0 28 10" aria-hidden="true"><path d="M0 5H27M22 0.5L27 5L22 9.5"/></svg></button></form>
</div>
<div class="notice-art art" aria-hidden="true"><svg viewBox="0 0 330 470" focusable="false">
<path d="M-600 452H930"/>
<rect class="fl" style="--d:0.0s" x="92" y="412" width="120" height="40"/><rect class="fl" style="--d:1.4s" x="92" y="372" width="120" height="40"/><rect class="fl" style="--d:2.8s" x="92" y="332" width="120" height="40"/><rect class="fl" style="--d:4.2s" x="92" y="292" width="120" height="40"/>
<path d="M92 412H212M92 372H212M92 332H212M92 292H212M92 452V292M132 452V292M172 452V292M212 452V292"/><path class="dash" d="M92 292V172H212V292M92 252H212M92 212H212"/>
<path class="dim" d="M236 452V292M233 455L239 449M233 295L239 289M236 292V172M233 295L239 289M233 175L239 169"/>
<g transform="translate(-228 74)"><path d="M297 378V16M303 378V16M297 378L303 368L297 352L303 336L297 320L303 304L297 288L303 272L297 256L303 240L297 224L303 208L297 192L303 176L297 160L303 144L297 128L303 112L297 96L303 80L297 64L303 48L297 32"/>
<path class="acc" d="M240 16H446M300 4L240 16M300 4L446 16M297 16V4H303V16"/><rect class="acc" x="242" y="16" width="14" height="12"/>
<g class="swing"><path class="acc cable" d="M372 16V56"/><rect class="acc hook" x="368" y="56" width="8" height="7"/></g></g>
<g class="cap"><text x="152" y="272.5" text-anchor="middle" dominant-baseline="central">Projects</text><text x="152" y="232.5" text-anchor="middle" dominant-baseline="central">Photographs</text><text x="152" y="192.5" text-anchor="middle" dominant-baseline="central">News</text><text x="248" y="225" dominant-baseline="central">Still</text><text x="248" y="239" dominant-baseline="central">to come</text><text x="248" y="365" dominant-baseline="central">Online</text><text x="248" y="379" dominant-baseline="central">now</text></g>
</svg></div>`;
  // it leaves as softly as it came
  const leave = (e) => { e.preventDefault(); if (d.classList.contains('out')) return; d.style.opacity = getComputedStyle(d).opacity; d.classList.add('out'); setTimeout(() => d.close(), 320); };
  d.addEventListener('submit', leave);
  d.addEventListener('cancel', leave);
  d.addEventListener('keydown', (e) => { if (e.key === 'Escape') leave(e); });   // Esc before any click would otherwise close it at once
  d.addEventListener('close', () => {
    try { sessionStorage.setItem(KEY, 'seen'); } catch (e) {}
    document.documentElement.classList.remove('locked');
    d.remove();
  });
  const show = () => {
    document.body.append(d);
    document.documentElement.classList.add('locked');
    d.showModal();
    d.focus();                                   // on the notice itself, so it opens at the top and is read out from the start
    d.scrollTop = 0;
  };
  // the page is seen first, then the notice fades in (style.css). In a tab opened in the background it waits until someone looks at it.
  const wait = () => {
    if (document.hidden) document.addEventListener('visibilitychange', wait, { once: true });
    else setTimeout(() => (document.hidden ? wait() : show()), 600);
  };
  wait();
}
