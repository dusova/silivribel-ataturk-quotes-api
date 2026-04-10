const API_BASE = window.location.pathname.replace(/\/[^/]*$/, '') + '/api';
const params = new URLSearchParams(window.location.search);
const mode = params.get('mode') || 'today';
const theme = params.get('theme') || '';

const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

let ep = `${API_BASE}/today`;
if (mode === 'random') ep = `${API_BASE}/random`;
else if (mode === 'theme' && theme) ep = `${API_BASE}/theme/${encodeURIComponent(theme)}`;

async function load() {
    try {
        const res = await fetch(ep);
        if (!res.ok) throw new Error('Sunucu hatası.');
        const json = await res.json();

        let data = Array.isArray(json.data) ? json.data[Math.floor(Math.random() * json.data.length)] : json.data;
        let pDate = json.date;

        if (!data || !data.quote) throw new Error('Söz dizisi hatalı.');

        let dStr = 'Arşiv';
        if (pDate && pDate.includes('-')) {
            const [mm, dd] = pDate.split('-');
            dStr = `${parseInt(dd)} ${MONTHS[parseInt(mm) - 1]}`;
        } else if (mode === 'theme') {
            dStr = 'Günün Sözü: ' + theme;
        }

        document.getElementById('w-date').textContent = dStr;
        document.getElementById('w-quote').innerHTML = data.quote;
        document.getElementById('w-theme').textContent = data.theme || '-';
        document.getElementById('w-context').textContent = data.context || data.source || '-';

        let qLen = data.quote.length;
        let qEl = document.getElementById('w-quote');

        if (qLen > 800) {
            qEl.style.fontSize = 'clamp(7px, 1.8cqmin, 11px)';
        } else if (qLen > 600) {
            qEl.style.fontSize = 'clamp(8px, 2cqmin, 13px)';
        } else if (qLen > 400) {
            qEl.style.fontSize = 'clamp(9px, 2.5cqmin, 16px)';
        } else if (qLen > 300) {
            qEl.style.fontSize = 'clamp(10px, 3cqmin, 20px)';
        } else if (qLen > 200) {
            qEl.style.fontSize = 'clamp(12px, 3.5cqmin, 24px)';
        } else if (qLen > 100) {
            qEl.style.fontSize = 'clamp(14px, 4.5cqmin, 30px)';
        } else {
            qEl.style.fontSize = 'clamp(16px, 5cqmin, 38px)';
        }

        document.getElementById('loader').classList.add('hidden');

    } catch (err) {
        document.getElementById('loader').classList.add('hidden');
        const errEl = document.getElementById('error');
        errEl.textContent = "Veri okunamadı: " + err.message;
        errEl.style.display = 'flex';
    }
}

window.addEventListener('load', load);