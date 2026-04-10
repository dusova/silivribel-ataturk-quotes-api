const BASE = window.location.pathname.replace(/\/[^/]*$/, '');
const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
    'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

const input = document.getElementById('search-input');
const hint = document.getElementById('search-hint');
const area = document.getElementById('results-area');

let debounceTimer = null;

input.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    const q = input.value.trim();

    if (q.length === 0) {
        hint.textContent = '';
        area.innerHTML = `<div class="empty-state" id="empty-state">
            <div class="empty-icon">\u201c</div>
            <p>Atatürk'ün sözleri arasında aramak için yukarıdaki kutuyu kullanın.</p>
        </div>`;
        return;
    }

    if (q.length < 2) {
        hint.textContent = 'En az 2 karakter gerekli.';
        return;
    }

    hint.textContent = 'Aranıyor...';
    debounceTimer = setTimeout(() => search(q), 350);
});

async function search(q) {
    try {
        const res = await fetch(`${BASE}/api/search?q=${encodeURIComponent(q)}`);
        if (!res.ok) throw new Error();
        const json = await res.json();

        if (json.count === 0) {
            hint.textContent = '';
            area.innerHTML = `<div class="no-results">
                <span>∅</span>
                "${escHtml(q)}" ile eşleşen sonuç bulunamadı.
            </div>`;
            return;
        }

        hint.textContent = `${json.count} sonuç bulundu.`;
        renderResults(json.data, q);
    } catch {
        hint.textContent = 'Arama sırasında bir hata oluştu.';
    }
}

function renderResults(results, query) {
    area.innerHTML = '';

    results.forEach(item => {
        const card = document.createElement('div');
        card.className = 'result-card';
        card.addEventListener('click', () => {
            window.location.href = `bugun?tarih=${item.date}`;
        });

        const [mm, dd] = (item.date || '01-01').split('-');
        const dateLabel = `${parseInt(dd)} ${MONTHS[parseInt(mm) - 1]}`;

        const highlighted = highlightQuery(escHtml(item.quote || ''), query);

        card.innerHTML = `
            <div class="result-quote">\u201c${highlighted}\u201d</div>
            <div class="result-meta">
                <span class="result-badge badge-date">${dateLabel}</span>
                ${item.theme ? `<span class="result-badge badge-theme">${escHtml(item.theme)}</span>` : ''}
                ${item.context ? `<span class="badge-context">${escHtml(item.context)}</span>` : ''}
            </div>
        `;

        area.appendChild(card);
    });
}

function highlightQuery(text, query) {
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'gi');
    return text.replace(regex, '<mark>$1</mark>');
}

function escHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const urlParams = new URLSearchParams(window.location.search);
const initialQ = urlParams.get('q');
if (initialQ) {
    input.value = initialQ;
    input.dispatchEvent(new Event('input'));
}
