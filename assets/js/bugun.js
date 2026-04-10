const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
    'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const BASE = window.location.pathname.replace(/\/[^/]*$/, '');

let currentDate = null;
let midnightTimer = null;

async function fetchQuote(dateStr) {
    const container = document.getElementById('container');
    container.innerHTML = '<div class="state-box"><div class="spinner"></div>Arşiv Yükleniyor...</div>';

    try {
        const url = dateStr ? `${BASE}/api/date/${dateStr}` : `${BASE}/api/today`;
        const res = await fetch(url);
        const json = await res.json();

        if (!res.ok) {
            const errMsg = escHtml(json.error ?? 'Kayıtlara ulaşılamadı.');
            container.innerHTML = `<div class="state-box error">
            <h2 style="font-family:var(--font-serif); font-size:3rem; margin-bottom:1rem;">${res.status}</h2>
            <p>${errMsg}</p>
          </div>`;
            return;
        }

        currentDate = json.date;
        renderCard(json.data, json.date);

        if (!dateStr) {
            scheduleMidnightRefresh();
        }

    } catch {
        container.innerHTML = '<div class="state-box error">Sisteme bağlanılamadı.</div>';
    }
}

function renderCard(data, date) {
    const [mm, dd] = date.split('-');
    const dateLabel = `${parseInt(dd)} ${MONTHS[parseInt(mm) - 1]}`;
    const container = document.getElementById('container');

    container.innerHTML = `
        <article class="quote-showcase">
          <div class="quote-content-wrapper" style="position:relative;">
            <div class="quote-watermark">A.</div>

            <div class="quote-content">
              <div class="quote-date">${dateLabel}</div>
              <h2 class="quote-text">&ldquo;${escHtml(data.quote)}&rdquo;</h2>

              <div class="quote-meta-grid">
                <div class="meta-item">
                  <span class="meta-label">Bağlam / Yıl</span>
                  <span class="meta-value">${escHtml(data.context)}</span>
                </div>
                <div class="meta-item">
                  <span class="meta-label">Tema</span>
                  <span class="meta-value theme">${escHtml(data.theme)}</span>
                </div>
                <div class="meta-item">
                  <span class="meta-label">Kaynak Eser</span>
                  <span class="meta-value">${escHtml(data.source)}</span>
                </div>
              </div>
            </div>

            <div class="controls">
              <button class="btn-nav" id="btn-prev" aria-label="Önceki Gün">
                <svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>
              </button>
              <button class="btn-today" id="btn-today">Bugünün Sözü</button>
              <button class="btn-nav" id="btn-next" aria-label="Sonraki Gün">
                <svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg>
              </button>
              <button class="btn-share" id="btn-share" aria-label="Paylaş">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
              </button>
            </div>
          </div>

          <div class="portrait-wrapper">
            <img src="assets/img/ata.webp" alt="Mustafa Kemal Atatürk" class="atatürk-portrait" referrerpolicy="no-referrer">
          </div>
        </article>
      `;

    queueQuoteFit(container);

    if (document.fonts?.ready) {
        document.fonts.ready.then(() => {
            if (container.isConnected) queueQuoteFit(container);
        });
    }

    const portraitImg = container.querySelector('.atatürk-portrait');
    if (portraitImg) {
        if (portraitImg.complete) {
            queueQuoteFit(container);
        } else {
            portraitImg.addEventListener('load', () => queueQuoteFit(container), { once: true });
        }
    }

    document.getElementById('btn-today').addEventListener('click', () => navigate(null));
    document.getElementById('btn-prev').addEventListener('click', () => {
        if (currentDate) navigate(shiftDate(currentDate, -1));
    });
    document.getElementById('btn-next').addEventListener('click', () => {
        if (currentDate) navigate(shiftDate(currentDate, +1));
    });
    document.getElementById('btn-share').addEventListener('click', () => shareQuote(data, date));
}

function navigate(dateStr, pushState = true) {
    if (pushState) {
        const url = dateStr ? `?tarih=${dateStr}` : window.location.pathname;
        history.pushState({ tarih: dateStr }, '', url);
    }
    fetchQuote(dateStr);
}

async function shareQuote(data, date) {
    const [mm, dd] = date.split('-');
    const dateLabel = `${parseInt(dd)} ${MONTHS[parseInt(mm) - 1]}`;

    const btn = document.getElementById('btn-share');
    btn?.classList.add('generating');

    try {
        await document.fonts.ready;
        const blob = await renderCardToBlob(data, dateLabel);
        showShareSheet(blob, date);
    } catch (err) {
        console.error('Kart üretilemedi:', err);
    } finally {
        document.getElementById('btn-share')?.classList.remove('generating');
    }
}

function showShareSheet(blob, date) {
    document.getElementById('share-overlay')?.remove();

    const imgUrl = URL.createObjectURL(blob);
    const file   = new File([blob], `ataturk-sozu-${date}.png`, { type: 'image/png' });
    const canNativeShare = !!navigator.canShare?.({ files: [file] });

    const overlay = document.createElement('div');
    overlay.id = 'share-overlay';
    overlay.innerHTML = `
      <div id="share-modal">
        <div class="share-handle"></div>
        <div class="share-img-wrap">
          <img src="${imgUrl}" class="share-preview-img" alt="Paylaşım kartı" draggable="false">
        </div>
        <div class="share-btns">
          <button class="share-btn share-btn-dl" id="share-dl-btn">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            Kaydet
          </button>
          ${canNativeShare ? `
          <button class="share-btn share-btn-native" id="share-native-btn">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
            Paylaş
          </button>` : ''}
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add('open'));

    document.getElementById('share-dl-btn').addEventListener('click', () => {
        const a = document.createElement('a');
        a.href = imgUrl;
        a.download = `ataturk-sozu-${date}.png`;
        a.click();
    });

    document.getElementById('share-native-btn')?.addEventListener('click', async () => {
        try { await navigator.share({ files: [file] }); } catch (e) { if (e?.name !== 'AbortError') console.error(e); }
    });

    const close = () => {
        overlay.classList.remove('open');
        overlay.addEventListener('transitionend', () => { overlay.remove(); URL.revokeObjectURL(imgUrl); }, { once: true });
    };
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    document.addEventListener('keydown', function onEsc(e) {
        if (e.key === 'Escape') { close(); document.removeEventListener('keydown', onEsc); }
    });
}

async function renderCardToBlob(data, dateLabel) {
    const W = 1080, H = 1920, PAD = 80;

    const [portrait, logo] = await Promise.all([
        loadImg(BASE + '/assets/img/ata.webp'),
        loadImg(BASE + '/assets/img/main-logo.svg'),
    ]);

    return new Promise((resolve, reject) => {
        const canvas = document.createElement('canvas');
        canvas.width = W; canvas.height = H;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#EAE8E1';
        ctx.fillRect(0, 0, W, H);

        ctx.save();
        ctx.font         = '900 1500px "Playfair Display"';
        ctx.fillStyle    = '#D91C24';
        ctx.globalAlpha  = 0.03;
        ctx.textAlign    = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('A', W / 2, H / 2);
        ctx.restore();

        if (portrait) {
            const targetH = H * 0.65;
            const sc = targetH / portrait.naturalHeight;
            const dW = portrait.naturalWidth * sc;
            const dH = targetH;
            const dX = W - dW + (dW * 0.15);
            const dY = H - dH;

            ctx.save();
            try { ctx.filter = 'grayscale(100%) sepia(20%) contrast(1.15)'; } catch (_) {}
            ctx.globalCompositeOperation = 'multiply';
            ctx.globalAlpha = 0.40;
            ctx.drawImage(portrait, dX, dY, dW, dH);
            ctx.restore();

            const fadeH = 250;
            const mask = ctx.createLinearGradient(0, dY, 0, dY + fadeH);
            mask.addColorStop(0, '#EAE8E1');
            mask.addColorStop(1, 'rgba(234,232,225,0)');
            ctx.fillStyle = mask;
            ctx.fillRect(0, dY - 2, W, fadeH + 2);
        }

        ctx.fillStyle = '#D91C24';
        ctx.fillRect(0, 0, W, 18);

        const logoH = 95;
        let logoW = logoH;
        if (logo) {
            const nw = logo.naturalWidth;
            const nh = logo.naturalHeight;
            if (nw && nh && nw > 0 && nh > 0) {
                logoW = logoH * (nw / nh);
            }
            try {
                ctx.drawImage(logo, PAD, 70, logoW, logoH);
            } catch(e) { }
        }

        const TX = PAD + logoW + 25;
        ctx.textAlign    = 'left';
        ctx.textBaseline = 'top';

        ctx.font      = '800 24px Outfit';
        ctx.fillStyle = '#D91C24';
        ctx.fillText('T.C. SİLİVRİ BELEDİYESİ', TX, 80);

        ctx.font        = '800 48px "Playfair Display"';
        ctx.fillStyle   = '#1C1C1A';
        ctx.fillText("Atatürk'ün Sözleri Arşivi", TX, 115);

        let currentY = 400;
        ctx.fillStyle = '#C09A53';
        ctx.fillRect(PAD, currentY + 16, 80, 4);
        ctx.font      = '800 40px Outfit';
        ctx.fillText(dateLabel.toUpperCase(), PAD + 100, currentY);
        currentY += 100;

        const maxQuoteW = W * 0.55;
        const reservedAfterQuote = measureShareMetaHeight(ctx, data, W) + 160;
        const quoteFit = fitCanvasTextToHeight(
            ctx,
            '\u201c' + data.quote + '\u201d',
            maxQuoteW,
            Math.max(220, H - currentY - reservedAfterQuote),
        );

        ctx.font      = `400 ${quoteFit.fontSize}px "Playfair Display"`;
        ctx.fillStyle = '#0A0A0A';

        quoteFit.lines.forEach((line, index) => {
            ctx.fillText(line, PAD, currentY + index * quoteFit.lineHeight);
        });
        currentY += quoteFit.lines.length * quoteFit.lineHeight + 60;

        ctx.strokeStyle = 'rgba(0,0,0,0.15)';
        ctx.lineWidth   = 3;
        ctx.beginPath();
        ctx.moveTo(PAD, currentY);
        ctx.lineTo(PAD + 300, currentY);
        ctx.stroke();
        currentY += 70;


        [
            { label: 'BAĞLAM / YIL', value: data.context, theme: false },
            { label: 'TEMA',         value: data.theme,   theme: true  },
            { label: 'KAYNAK ESER',  value: data.source,  theme: false },
        ].forEach((item, i) => {
            ctx.font      = '800 24px Outfit';
            ctx.fillStyle = '#73736D';
            ctx.fillText(item.label, PAD, currentY);
            currentY += 35;

            ctx.font      = item.theme
                ? 'italic 700 42px Outfit'
                : '700 42px "Playfair Display"';
            ctx.fillStyle = item.theme ? '#D91C24' : '#1C1C1A';
            
            const metaW = W * 0.50;
            const vl = wrapText(ctx, String(item.value || ''), metaW);
            vl.forEach((l, idx) => {
                ctx.fillText(l, PAD, currentY + idx * 52);
            });
            currentY += vl.length * 52 + 50;
        });

        const displayUrl = (window.location.host + BASE).replace(/\/$/, '');
        ctx.save();
        ctx.font = '700 26px Outfit';
        ctx.fillStyle = '#73736D';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText('API & Arşiv: ' + displayUrl, PAD, H - PAD + 10);
        ctx.restore();

        canvas.toBlob(b => b ? resolve(b) : reject(new Error('toBlob başarısız')), 'image/png');
    });
}

function loadImg(src) {
    return new Promise(res => {
        const img    = new Image();
        img.onload   = () => res(img);
        img.onerror  = () => res(null);
        img.src      = src;
    });
}

function fitCanvasTextToHeight(ctx, text, maxWidth, maxHeight, maxFontSize = 85, minFontSize = 28) {
    const safeMaxHeight = Math.max(maxHeight, minFontSize * 1.3);

    for (let fontSize = maxFontSize; fontSize >= minFontSize; fontSize -= 2) {
        ctx.font = `400 ${fontSize}px "Playfair Display"`;
        const lines = wrapText(ctx, text, maxWidth);
        const lineHeight = fontSize * 1.3;

        if ((lines.length * lineHeight) <= safeMaxHeight) {
            return { fontSize, lines, lineHeight };
        }
    }

    ctx.font = `400 ${minFontSize}px "Playfair Display"`;
    const lines = wrapText(ctx, text, maxWidth);
    const lineHeight = minFontSize * 1.3;
    const maxLines = Math.max(1, Math.floor(safeMaxHeight / lineHeight));
    const visibleLines = lines.slice(0, maxLines);

    if (visibleLines.length < lines.length) {
        visibleLines[visibleLines.length - 1] = visibleLines[visibleLines.length - 1]
            .replace(/\s+\S*$/, '') + '…\u201d';
    }

    return { fontSize: minFontSize, lines: visibleLines, lineHeight };
}

function measureShareMetaHeight(ctx, data, canvasWidth) {
    const metaWidth = canvasWidth * 0.65;
    const items = [
        { value: data.context, theme: false },
        { value: data.theme, theme: true },
        { value: data.source, theme: false },
    ];

    let totalHeight = 70;

    items.forEach((item) => {
        totalHeight += 35;
        ctx.font = item.theme
            ? 'italic 700 42px Outfit'
            : '700 42px "Playfair Display"';
        const lines = wrapText(ctx, String(item.value || ''), metaWidth);
        totalHeight += (lines.length * 52) + 50;
    });

    return totalHeight;
}

function wrapText(ctx, text, maxWidth) {
    const words = text.split(' ');
    const lines = [];
    let cur = '';
    for (const word of words) {
        const test = cur ? cur + ' ' + word : word;
        if (ctx.measureText(test).width > maxWidth && cur) {
            lines.push(cur);
            cur = word;
        } else {
            cur = test;
        }
    }
    if (cur) lines.push(cur);
    return lines;
}

function scheduleMidnightRefresh() {
    if (midnightTimer) clearTimeout(midnightTimer);
    const now = new Date();
    const istanbul = new Date(now.toLocaleString('en-US', { timeZone: 'Europe/Istanbul' }));
    const tomorrow = new Date(istanbul);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 5, 0);
    const ms = tomorrow - istanbul;
    midnightTimer = setTimeout(() => fetchQuote(null), ms);
}

function escHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function shiftDate(date, delta) {
    const [m, d] = date.split('-').map(Number);
    const dt = new Date(2000, m - 1, d + delta);
    return String(dt.getMonth() + 1).padStart(2, '0') + '-'
        + String(dt.getDate()).padStart(2, '0');
}

function fitQuoteToPortrait(container) {
    const qEl = container.querySelector('.quote-text');
    const portrait = container.querySelector('.atatürk-portrait');
    const content = container.querySelector('.quote-content');
    const controls = container.querySelector('.controls');
    if (!qEl || !portrait || !content) return;

    qEl.style.fontSize = '';

    if (window.innerWidth <= 900) {
        fitQuoteByLength(qEl);
        return;
    }
    if (!portrait.complete || !portrait.naturalHeight) return;

    const portraitRect = portrait.getBoundingClientRect();
    const portraitTop = portraitRect.top;

    const qLen = qEl.textContent.length;
    
    // Her zaman maksimum fontla başla
    const maxSize = 4.5;
    
    // Minimum font sadece uzun yazılar için düşük olsun
    let minSize = 1.4; // Kısa yazılar için yüksek minimum
    if (qLen > 1500) {
        minSize = 0.85;
    } else if (qLen > 1000) {
        minSize = 0.9;
    } else if (qLen > 600) {
        minSize = 1.0;
    } else if (qLen > 400) {
        minSize = 1.1;
    } else if (qLen > 200) {
        minSize = 1.2;
    }
    
    const step = 0.05;
    const safeGap = 30;
    let size = maxSize;

    const getContentBottom = () => {
        const controlsRect = controls ? controls.getBoundingClientRect() : content.getBoundingClientRect();
        return controlsRect.bottom;
    };

    while (size > minSize) {
        qEl.style.fontSize = size + 'rem';
        const contentBottom = getContentBottom();
        if (contentBottom <= portraitTop + safeGap) break;
        size -= step;
    }

    if (size <= minSize) {
        qEl.style.fontSize = minSize + 'rem';
    }
}

function fitQuoteByLength(qEl) {
    const qLen = qEl.textContent.length;
    
    if (qLen > 1500) {
        qEl.style.fontSize = 'clamp(0.75rem, 1.8vw, 1rem)';
    } else if (qLen > 1000) {
        qEl.style.fontSize = 'clamp(0.85rem, 2vw, 1.2rem)';
    } else if (qLen > 800) {
        qEl.style.fontSize = 'clamp(0.9rem, 2.2vw, 1.3rem)';
    } else if (qLen > 600) {
        qEl.style.fontSize = 'clamp(1rem, 2.5vw, 1.5rem)';
    } else if (qLen > 400) {
        qEl.style.fontSize = 'clamp(1.1rem, 3vw, 1.7rem)';
    } else if (qLen > 300) {
        qEl.style.fontSize = 'clamp(1.3rem, 3.8vw, 2.2rem)';
    } else if (qLen > 200) {
        qEl.style.fontSize = 'clamp(1.5rem, 4.2vw, 2.5rem)';
    } else if (qLen > 100) {
        qEl.style.fontSize = 'clamp(1.8rem, 4.8vw, 2.8rem)';
    } else {
        // Kısa yazılar için büyük font
        qEl.style.fontSize = 'clamp(2rem, 5vw, 3.2rem)';
    }
}

function queueQuoteFit(container) {
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            fitQuoteToPortrait(container);
        });
    });
}

let resizeTimer;
window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
        const c = document.getElementById('container');
        if (c && c.querySelector('.quote-text')) queueQuoteFit(c);
    }, 200);
});

document.addEventListener('keydown', (e) => {
    if (!currentDate || e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowLeft') navigate(shiftDate(currentDate, -1));
    if (e.key === 'ArrowRight') navigate(shiftDate(currentDate, +1));
});


window.addEventListener('popstate', (e) => {
    fetchQuote(e.state?.tarih ?? null);
});


const params = new URLSearchParams(window.location.search);
const initialDate = params.get('tarih');
if (initialDate) {
    history.replaceState({ tarih: initialDate }, '', `?tarih=${initialDate}`);
    fetchQuote(initialDate);
} else {
    history.replaceState({ tarih: null }, '', window.location.pathname);
    fetchQuote(null);
}
