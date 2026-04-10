const BASE = window.location.pathname.replace(/\/[^/]*$/, '');
const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
    'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

const tooltip = document.getElementById('tooltip');
const quoteCache = {};

async function init() {
    try {
        const res = await fetch(`${BASE}/api/list`);
        if (!res.ok) throw new Error();
        const json = await res.json();
        const dates = new Set(json.dates || []);
        renderCalendar(dates);
    } catch {
        document.getElementById('calendar-grid').innerHTML =
            '<div class="state-box error">Takvim verileri yüklenemedi.</div>';
    }
}

function renderCalendar(availableDates) {
    const grid = document.getElementById('calendar-grid');
    grid.innerHTML = '';

    const now = new Date();
    const todayStr = String(now.getMonth() + 1).padStart(2, '0') + '-' +
        String(now.getDate()).padStart(2, '0');

    for (let m = 0; m < 12; m++) {
        const block = document.createElement('div');
        block.className = 'month-block';

        const title = document.createElement('span');
        title.className = 'month-name';
        title.textContent = MONTHS[m];
        block.appendChild(title);

        const daysContainer = document.createElement('div');
        daysContainer.className = 'days-grid';

        const daysInMonth = new Date(2000, m + 1, 0).getDate();

        for (let d = 1; d <= daysInMonth; d++) {
            const dateStr = String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
            const cell = document.createElement('div');
            cell.className = 'day-cell';
            cell.textContent = d;
            cell.dataset.date = dateStr;

            if (availableDates.has(dateStr)) {
                cell.classList.add('has-quote');
                cell.addEventListener('click', () => {
                    window.location.href = `bugun?tarih=${dateStr}`;
                });
                cell.addEventListener('mouseenter', (e) => showTooltip(e, dateStr));
                cell.addEventListener('mouseleave', hideTooltip);
            } else {
                cell.classList.add('no-quote');
            }

            if (dateStr === todayStr) {
                cell.classList.add('today');
            }

            daysContainer.appendChild(cell);
        }

        block.appendChild(daysContainer);
        grid.appendChild(block);
    }
}

async function showTooltip(e, dateStr) {
    const rect = e.target.getBoundingClientRect();

    if (quoteCache[dateStr]) {
        renderTooltip(rect, quoteCache[dateStr]);
        return;
    }

    tooltip.innerHTML = '<em style="opacity:0.6;">Yükleniyor...</em>';
    positionTooltip(rect);
    tooltip.classList.add('visible');

    try {
        const res = await fetch(`${BASE}/api/date/${dateStr}`);
        if (!res.ok) throw new Error();
        const json = await res.json();
        quoteCache[dateStr] = json.data;
        renderTooltip(rect, json.data);
    } catch {
        tooltip.innerHTML = '<em style="opacity:0.6;">Veri alınamadı</em>';
    }
}

function renderTooltip(rect, data) {
    const preview = data.quote.length > 100
        ? data.quote.substring(0, 100) + '…'
        : data.quote;

    tooltip.innerHTML = `\u201c${preview}\u201d` +
        (data.theme ? `<br><span class="tooltip-theme">${data.theme}</span>` : '');

    positionTooltip(rect);
    tooltip.classList.add('visible');
}

function positionTooltip(rect) {
    let x = rect.left + rect.width / 2;
    let y = rect.top - 12;

    tooltip.style.left = x + 'px';
    tooltip.style.top = y + 'px';
    tooltip.style.transform = 'translate(-50%, -100%)';

    requestAnimationFrame(() => {
        const tr = tooltip.getBoundingClientRect();
        if (tr.left < 8) tooltip.style.left = (8 + tr.width / 2) + 'px';
        if (tr.right > window.innerWidth - 8) tooltip.style.left = (window.innerWidth - 8 - tr.width / 2) + 'px';
        if (tr.top < 8) {
            tooltip.style.top = (rect.bottom + 12) + 'px';
            tooltip.style.transform = 'translate(-50%, 0)';
        }
    });
}

function hideTooltip() {
    tooltip.classList.remove('visible');
}

init();
