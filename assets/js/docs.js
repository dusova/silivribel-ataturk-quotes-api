const BASE = window.location.pathname.replace(/\/[^/]*$/, '') || '';
const API_URL = window.location.origin + BASE;

document.getElementById('base-url-display').textContent = API_URL;



const epSelect = document.getElementById('ep-select');
const dateInput = document.getElementById('date-input');

epSelect.addEventListener('change', () => {
    dateInput.style.display = 'none';
    dateInput.value = '';
    
    if (epSelect.value === 'date') {
        dateInput.style.display = 'block';
        dateInput.placeholder = '10-29';
        dateInput.value = '10-29';
    } else if (epSelect.value === 'theme') {
        dateInput.style.display = 'block';
        dateInput.placeholder = 'Tema (Örn: Eğitim)';
        dateInput.value = 'Cumhuriyet';
    } else if (epSelect.value === 'search') {
        dateInput.style.display = 'block';
        dateInput.placeholder = 'Aranacak kelime';
        dateInput.value = 'millet';
    }
});

document.getElementById('send-btn').addEventListener('click', async () => {
    const area = document.getElementById('response-area');
    const pre = document.getElementById('res-pre');
    const statusLab = document.getElementById('res-status');
    const btn = document.getElementById('send-btn');

    let path = `${BASE}/api/today`;
    const val = encodeURIComponent(dateInput.value.trim());
    
    if (epSelect.value === 'date') path = `${BASE}/api/date/${val}`;
    else if (epSelect.value === 'random') path = `${BASE}/api/random`;
    else if (epSelect.value === 'list') path = `${BASE}/api/list`;
    else if (epSelect.value === 'theme') path = `${BASE}/api/theme/${val}`;
    else if (epSelect.value === 'search') path = `${BASE}/api/search?q=${val}`;

    btn.textContent = '...';
    btn.disabled = true;
    area.style.display = 'block';
    pre.innerHTML = '';
    statusLab.style.display = 'none';

    const addLine = (html, className = '') => {
        const div = document.createElement('div');
        div.className = `term-line ${className}`;
        div.innerHTML = html;
        pre.appendChild(div);
        pre.scrollTop = pre.scrollHeight;
        return div;
    };

    const cmdLine = addLine(`<span class="term-cmd">developer@silivribel-ataturk-api:~$</span> curl -i -X GET "${window.location.origin}${path}"<span class="cursor-blink"></span>`);
    
    await new Promise(r => setTimeout(r, 600));
    const cursor = cmdLine.querySelector('.cursor-blink');
    if (cursor) cursor.remove();

    try {
        const res = await fetch(path);
        
        addLine(`HTTP/1.1 ${res.status} ${res.ok ? 'OK' : 'Not Found'}`);
        const serverTime = new Date(new Date().getTime() + (3 * 60 * 60 * 1000)).toUTCString().replace('GMT', '+0300 (TRT)');
        addLine(`Date: ${serverTime}`);
        addLine(`Content-Type: application/json; charset=utf-8`);
        addLine(`Connection: keep-alive`);
        addLine(`X-Powered-By: PHP/8.2`);
        addLine(``);
        
        await new Promise(r => setTimeout(r, 400));
        
        const json = await res.json();
        const raw = JSON.stringify(json, null, 2);
        const safe = raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const styled = safe
            .replace(/"([^"]+)":/g, '<span class="ck">"$1"</span>:')
            .replace(/: "([^"]*)"/g, ': <span class="cs">"$1"</span>')
            .replace(/[{}[\]]/g, '<span class="cp">$&</span>');
        
        addLine(styled, 'term-json');
    } catch (e) {
        addLine(`curl: (7) Failed to connect to ${window.location.host} port 443: ${e.message}`, 'term-err');
    } finally {
        addLine(`<br><span class="term-cmd">developer@silivribel-ataturk-api:~$</span> <span class="cursor-blink"></span>`);
        btn.textContent = 'Çalıştır';
        btn.disabled = false;
    }
});


document.querySelectorAll('.copy-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const target = document.getElementById(btn.dataset.target);
        navigator.clipboard.writeText(target.textContent).then(() => {
            const oldText = btn.textContent;
            btn.textContent = 'Kopyalandı';
            setTimeout(() => btn.textContent = oldText, 2000);
        });
    });
});


const navLinks = document.querySelectorAll('.nav-menu a');
const spySections = Array.from(navLinks).map(link => document.querySelector(link.getAttribute('href')));

function onScroll() {
    let current = 'intro';

    const scrollPos = window.scrollY + window.innerHeight / 3;

    spySections.forEach(section => {
        if (section && section.offsetTop <= scrollPos) {
            current = section.getAttribute('id');
        }
    });

    navLinks.forEach(link => {
        link.parentElement.classList.remove('active');
        if (link.getAttribute('href') === `#${current}`) {
            link.parentElement.classList.add('active');
        }
    });
}

window.addEventListener('scroll', onScroll);

onScroll();

const mobileBtn = document.getElementById('mobile-btn');
const navContent = document.getElementById('nav-content');

if (mobileBtn && navContent) {
    mobileBtn.addEventListener('click', () => {
        navContent.classList.toggle('show');
    });

    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            navContent.classList.remove('show');
        });
    });
}