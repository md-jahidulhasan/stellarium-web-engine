/* The share window: Facebook, Messenger, WhatsApp, Instagram, LinkedIn, copy the link, and the phone's own list.
   Articles: <script src="/assets/share.js" data-article defer></script> puts a button under the opening text and one at the end.
   Other pages: data-page puts one under the opening text, and one in the round buttons beside the sky or the globe.
   data-text="…": the words sent with the link. Any <button data-share="words"> opens the window too.
   From another script: voltShare({ url, title, text, card }). card: a File made from the visitor's own picture, or null.
   Nothing is loaded from these sites; a click only opens their own page. The icons are our own drawings. */
(() => {
  const look = document.createElement('style'); look.textContent = `
.share-tool{display:grid;place-items:center;padding:0}
@media (max-height:500px){.share-tool{display:none!important}} /* a phone on its side: no room in the column */
.share-row{margin:16px 0}.share-row .btn{white-space:nowrap}.share-row .btn svg{width:18px!important;height:18px;flex:none;margin:0}.enc>.share-row:last-child,.wrap>.share-row:last-child{margin-top:34px}
dialog.share{margin:auto;box-sizing:border-box;line-height:1.5;width:min(440px,calc(100% - 24px));max-height:calc(100% - 24px);overflow:auto;padding:20px;border:1px solid var(--line2,#3a4569);border-radius:20px;background:#10162b;color:var(--ink,#eef1fa);font-family:var(--sans,"Noto Sans Bengali",system-ui,sans-serif)}
dialog.share::backdrop{background:rgba(3,5,12,.66)}
[data-theme="day"] dialog.share{background:#fff}
.share-top{display:flex;align-items:center;justify-content:space-between;gap:12px}.share-top h2{font:400 22px/1.4 "Tiro Bangla",serif;margin:0}
.share-x{width:44px;height:44px;margin:-8px -8px -8px 0;border:0;border-radius:50%;background:none;color:var(--mut,#a5aec8);font-size:18px;cursor:pointer}.share-x:hover{color:var(--ink,#eef1fa)}
.share-what{margin:6px 0 16px;color:var(--mut,#a5aec8);font-size:15px;overflow-wrap:anywhere}
dialog.share>.btn{width:100%;margin-bottom:16px}
.share-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px 6px}
.share-grid :is(a,button){display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0;padding:4px 0;border:0;background:none;color:var(--ink,#eef1fa);font:500 13px/1.4 var(--sans,"Noto Sans Bengali",system-ui,sans-serif);text-align:center;text-decoration:none;cursor:pointer}
.share-grid i{display:grid;place-items:center;width:52px;height:52px;border-radius:50%;background:#3a4569;color:#fff;transition:transform .15s}.share-grid :is(a,button):hover i{transform:translateY(-2px)}
.share-grid .s-facebook i{background:#1877f2}.share-grid .s-messenger i{background:#0a7cff}.share-grid .s-whatsapp i{background:#1fa855}.share-grid .s-linkedin i{background:#0a66c2}
.share-grid .s-instagram i{background:linear-gradient(45deg,#f09433,#dc2743 50%,#bc1888)}
.share-note{min-height:1.5em;margin:16px 0 0;font-size:15px;overflow-wrap:anywhere}.share-note a{color:inherit;font-weight:600;white-space:nowrap}`;
  document.head.prepend(look);
  const me = document.currentScript, svg = (inner, more = '') => `<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" fill="currentColor" ${more}>${inner}</svg>`, line = 'style="fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round"';
  const ICON = {
    share: `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" ${line}><path d="M12 15V4M12 4L7.5 8.5M12 4l4.5 4.5M5 13v7h14v-7"/></svg>`,
    facebook: svg('<path d="M14 8.5h2.6V5H14c-2.5 0-4.3 1.8-4.3 4.3v1.9H7v3.5h2.7V22h3.6v-7.3h2.8l.6-3.5h-3.4V9.4c0-.6.3-.9.7-.9z"/>'),
    messenger: svg('<path d="M12 3C6.9 3 3 6.7 3 11.4c0 2.6 1.2 4.8 3.1 6.3V21l3-1.7c.9.3 1.9.4 2.9.4 5.1 0 9-3.7 9-8.3S17.1 3 12 3z"/><path fill="#0a7cff" d="M6.8 13.9l3.7-5.5 3.1 2.5 3.6-2.5-3.7 5.5-3.1-2.5z"/>'),
    whatsapp: svg(`<path ${line} d="M12 3.5a8.5 8.5 0 00-7.3 12.8l-1.2 4.2 4.3-1.1A8.5 8.5 0 1012 3.5z"/><path d="M9.6 8.1c-.2-.5-.5-.6-.9-.6-.8 0-1.5.9-1.4 2 .2 1.5 1.2 2.9 2.5 4.1 1.3 1.2 2.8 2.1 4.2 2.2 1.1.1 2-.6 2.2-1.4.1-.4 0-.6-.4-.8l-1.6-.8c-.4-.2-.6-.1-.9.2l-.6.7c-1.3-.5-2.4-1.5-3-2.7l.6-.7c.3-.3.3-.5.2-.9z"/>`),
    instagram: svg(`<g ${line}><rect x="4" y="4" width="16" height="16" rx="4.8"/><circle cx="12" cy="12" r="3.7"/></g><circle cx="16.6" cy="7.4" r="1.2"/>`),
    linkedin: svg('<circle cx="6.5" cy="6.4" r="1.8"/><path d="M5 9.6h3V19H5zM10.4 9.6h2.9v1.3c.5-.9 1.6-1.6 3-1.6 2.9 0 3.6 1.8 3.6 4.4V19h-3v-4.7c0-1.3-.2-2.4-1.7-2.4s-1.8 1.1-1.8 2.4V19h-3z"/>'),
    link: svg(`<g ${line}><path d="M10 14a4 4 0 005.7 0l3-3A4 4 0 0013 5.3l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3A4 4 0 0011 18.7l1-1"/></g>`),
    more: svg('<circle cx="5.5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="18.5" cy="12" r="1.9"/>'),
  };
  const phone = () => matchMedia('(pointer: coarse)').matches && (/Android|iPhone|iPad|Mobile/.test(navigator.userAgent) || navigator.maxTouchPoints > 1);
  const canSend = files => { try { return !!navigator.canShare?.({ files }); } catch { return false; } };
  async function copy(t) {                                  // the old way first: it is done before a new tab takes the focus
    const a = document.createElement('textarea'), had = document.activeElement; a.value = t; a.readOnly = true; a.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px'; box.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* tried again below */ } a.remove(); had?.focus?.({ preventScroll: true });
    if (ok) return true; try { await navigator.clipboard.writeText(t); return true; } catch { return false; }
  }
  const native = async (what, failed) => { try { await navigator.share(what); box.close(); } catch (e) { if (e.name !== 'AbortError') failed ? failed() : note('পাঠানো গেল না। লিংক কপি করে দেখুন।'); } };
  let box = null, now = null;
  function note(text, href, label) { const n = box.querySelector('.share-note'); n.textContent = text; if (href) { const a = document.createElement('a'); a.href = href; a.target = '_blank'; a.rel = 'noopener'; a.textContent = label; n.append(' ', a); } }
  const copied = async (then, href, label) => note(await copy(now.url) ? `লিংক কপি হয়েছে। ${then}` : `লিংকটা নিজে কপি করুন: ${now.url}`, href, label);
  // Messenger and Instagram take no link from a web page. A phone's own list hands it to the app; elsewhere the link is copied and the site opens in a new tab (the <a> itself)
  function paste(e, name) {
    const href = e.currentTarget.href, told = () => copied(`${name} খুলে পেস্ট করুন।`, href, `${name} খুলুন`);
    if (phone() && navigator.share) { e.preventDefault(); native({ title: now.title, text: now.text, url: now.url }, told); } else told();
  }
  function picture(e) {
    const href = e.currentTarget.href; if (phone() && canSend([now.card])) { e.preventDefault(); return native({ files: [now.card] }); }
    const a = document.createElement('a'); a.href = URL.createObjectURL(now.card); a.download = now.card.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); note('কার্ডের ছবি নামানো হলো। ইনস্টাগ্রামে ছবিটা পোস্ট করুন।', href, 'ইনস্টাগ্রাম খুলুন');
  }
  const DO = {
    link: () => copied('যেখানে খুশি পেস্ট করুন।'),
    more: () => native({ title: now.title, text: now.text, url: now.url }),
    card: () => native({ files: [now.card] }),
    messenger: e => paste(e, 'মেসেঞ্জার'), instagram: e => now.card ? picture(e) : paste(e, 'ইনস্টাগ্রাম'),
  };
  function open(what) {
    now = what; const u = encodeURIComponent(now.url), t = encodeURIComponent(`${now.text || now.title}\n${now.url}`);
    if (!box) {
      box = document.createElement('dialog'); box.className = 'share'; box.setAttribute('aria-labelledby', 'share-h'); document.body.append(box);
      box.addEventListener('click', e => { if (e.target === box || e.target.closest('[data-close]')) return box.close(); const b = e.target.closest('[data-do]'); if (b) DO[b.dataset.do]({ currentTarget: b, preventDefault: () => e.preventDefault() }); });
    }
    const a = (k, name, href, act) => `<a class="s-${k}"${act ? ` data-do="${k}"` : ''} href="${href}" target="_blank" rel="noopener"><i>${ICON[k]}</i>${name}</a>`, b = (k, name) => `<button type="button" class="s-${k}" data-do="${k}"><i>${ICON[k]}</i>${name}</button>`;
    box.innerHTML = `<div class="share-top"><h2 id="share-h">শেয়ার করুন</h2><button type="button" class="share-x" data-close aria-label="বন্ধ করুন">✕</button></div><p class="share-what"></p>
      ${now.card && canSend([now.card]) ? '<button type="button" class="btn" data-do="card">নিজের কার্ডের ছবি পাঠান</button>' : ''}
      <div class="share-grid">${a('facebook', 'ফেসবুক', `https://www.facebook.com/sharer/sharer.php?u=${u}`)}${a('messenger', 'মেসেঞ্জার', 'https://www.facebook.com/messages/', 1)}${a('whatsapp', 'হোয়াটসঅ্যাপ', `https://wa.me/?text=${t}`)}${a('instagram', 'ইনস্টাগ্রাম', now.card ? 'https://www.instagram.com/' : 'https://www.instagram.com/direct/inbox/', 1)}${a('linkedin', 'লিংকডইন', `https://www.linkedin.com/sharing/share-offsite/?url=${u}`)}${b('link', 'লিংক কপি')}${navigator.share ? b('more', 'আরও') : ''}</div><p class="share-note" role="status"></p>`;
    box.querySelector('.share-what').textContent = now.title; box.showModal();
    if (!(phone() && navigator.share)) note(now.card ? 'মেসেঞ্জারে লিংকটা পেস্ট করতে হবে, চাপলে নিজেই কপি হবে।' : 'মেসেঞ্জার ও ইনস্টাগ্রামে লিংকটা পেস্ট করতে হবে, চাপলে নিজেই কপি হবে।');
  }
  window.voltShare = open;

  const meta = p => document.querySelector(`meta[property="${p}"]`)?.content, title = (meta('og:title') || document.title).replace(/ · ভোল্ট স্পেস$/, ''), main = document.getElementById('main');
  const here = text => open({ url: document.querySelector('link[rel=canonical]').href, title, text: text || me.dataset.text || title });
  document.addEventListener('click', e => { const b = e.target.closest('[data-share]'); if (b) here(b.dataset.share); });
  const article = me.hasAttribute('data-article'); if (!article && !me.hasAttribute('data-page')) return;
  const add = (words, put) => { const p = document.createElement('p'); p.className = 'share-row'; p.innerHTML = `<button type="button" class="btn ghost small">${ICON.share}${words}</button>`; p.firstChild.dataset.share = ''; put(p); };
  const lead = main.querySelector('.lead'); if (lead) add('শেয়ার করুন', p => lead.after(p)); if (article) add('লেখাটা শেয়ার করুন', p => main.append(p));
  const tools = document.querySelector('.sky-tools,.g-tools'); if (tools) { const b = document.createElement('button'); b.type = 'button'; b.className = 'share-tool'; b.title = 'শেয়ার করুন'; b.setAttribute('aria-label', b.title); b.dataset.share = ''; b.innerHTML = ICON.share; tools.append(b); }
})();
