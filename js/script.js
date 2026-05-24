// --- INITIALIZE GLOBAL STATE OBJECT ---
window.appData = {
    transactions: [],
    categories: {
        income: ['Product sales', 'Services', 'Subscriptions', 'Investments', 'Others'],
        expense: ['Operations', 'R&D', 'Salaries', 'Marketing']
    },
    assets: { Stocks: 343000000, Cash: 50000000, USD: 26365000, Savings: 100000000, Gold: 43000000 },
    annualInterestRates: { Stocks: 0.148, Savings: 0.06, Gold: 0.08, Cash: 0.00, USD: 0.03 },
    simSettings: {
        stocks: [
            { ticker: 'VCB', rate: 0.12, price: 63500, qty: 1000, value: 63500000 },
            { ticker: 'FPT', rate: 0.18, price: 75100, qty: 1000, value: 75100000 },
            { ticker: 'MWG', rate: 0.15, price: 79400, qty: 1000, value: 79400000 },
            { ticker: 'HPG', rate: 0.14, price: 30000, qty: 2000, value: 60000000 },
            { ticker: 'VNM', rate: 0.10, price: 65000, qty: 1000, value: 65000000 }
        ],
        others: {
            USD: { price: 26365, qty: 1000 },
            Gold: { price: 4300000, qty: 10 }
        }
    }
};

// State Simulator Riêng biệt
window.simState = null; 
let currentSimAsset = 'Stocks';

// --- MAIN LIFE CYCLE RUNNER ---
document.addEventListener('DOMContentLoaded', () => {
    const today = new Date();
    const curYear = today.getFullYear();
    const curMonthStrObj = today.getMonth().toString();
    const curMonthStrFormat = String(today.getMonth() + 1).padStart(2, '0'); 
    
    // Tự động gán bộ lọc (Filter) thành Tháng và Năm hiện tại khi vừa load web
    const yrFilter = document.getElementById('overview-year');
    const moFilter = document.getElementById('overview-month');
    
    if (yrFilter) {
        // Tự động sinh Option Năm nếu năm hiện tại chưa có trong HTML
        if (!Array.from(yrFilter.options).some(opt => opt.value === curYear.toString())) {
            yrFilter.add(new Option(curYear, curYear));
        }
        yrFilter.value = curYear.toString();
    }
    if (moFilter) {
        moFilter.value = curMonthStrObj;
    }

    // Mock data rơi vào tháng hiện tại
    window.appData.transactions.push(
        { id: 1, type: 'income', name: 'Product Sales Tier 1', amount: 45000000, date: `${curYear}-${curMonthStrFormat}-15`, category: 'Product sales' },
        { id: 2, type: 'income', name: 'SaaS Subscriptions', amount: 20000000, date: `${curYear}-${curMonthStrFormat}-22`, category: 'Subscriptions' },
        { id: 3, type: 'income', name: 'Consulting Contract', amount: 7500000, date: `${curYear}-01-10`, category: 'Services' },
        { id: 4, type: 'expense', name: 'Core Server Operations', amount: 20500000, date: `${curYear}-${curMonthStrFormat}-02`, category: 'Operations' },
        { id: 5, type: 'expense', name: 'Q2 Marketing Campaign', amount: 15200000, date: `${curYear}-${curMonthStrFormat}-05`, category: 'Marketing' },
        { id: 6, type: 'expense', name: 'AI Engineering Salaries', amount: 9400000, date: `${curYear}-02-12`, category: 'Salaries' } 
    );

    initTabs();
    initOverview();
    setupKPINavigation();
    refreshTables();
    updateOverview();
});

// --- CORE NAVIGATION (TABS CHANGING) ---
function initTabs() {
    const navButtons = document.querySelectorAll('.nav-btn');
    const tabPanes = document.querySelectorAll('.tab-pane');

    navButtons.forEach(button => {
        button.addEventListener('click', () => {
            navButtons.forEach(btn => btn.classList.remove('active'));
            tabPanes.forEach(pane => pane.classList.remove('active'));

            button.classList.add('active');
            const targetId = button.getAttribute('data-target');
            document.getElementById(targetId).classList.add('active');
            
            if (targetId === 'tab-allocation') {
                renderAllocationTab();
            } else if (targetId === 'tab-simulator') {
                renderSimulatorTab();
                setupSimulatorFilters();
            }
        });
    });
}

function setupKPINavigation() {
    document.querySelectorAll('.clickable-kpi').forEach(card => {
        card.addEventListener('click', () => {
            const targetTab = card.getAttribute('data-target');
            const navBtn = document.querySelector(`.nav-btn[data-target="${targetTab}"]`);
            if (navBtn) navBtn.click();
        });
    });
}

function initOverview() {
    setupTransactionForm();
    setupSettingsForm(); 
    setupExcelUpload();
    initCharts();
    document.getElementById('overview-year')?.addEventListener('change', updateOverview);
    document.getElementById('overview-month')?.addEventListener('change', updateOverview);
}

// XỬ LÝ NHẬP FORM GIAO DỊCH THỦ CÔNG
function setupTransactionForm() {
    const typeSelect = document.getElementById('trans-type');
    const categorySelect = document.getElementById('trans-category');
    const form = document.getElementById('transaction-form');
    if(!form) return;

    const updateCategories = () => {
        const type = typeSelect.value;
        categorySelect.innerHTML = window.appData.categories[type]
            .map(cat => `<option value="${cat}">${cat}</option>`).join('');
    };
    typeSelect.addEventListener('change', updateCategories);
    updateCategories();

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const newRecord = {
            id: Date.now(),
            type: typeSelect.value,
            name: document.getElementById('trans-name').value,
            amount: parseFloat(document.getElementById('trans-amount').value),
            date: document.getElementById('trans-date').value,
            category: categorySelect.value
        };
        window.appData.transactions.push(newRecord);
        form.reset();
        updateCategories();
        
        // CẬP NHẬT: Ép hệ thống xóa cache để đồng bộ lại Tiền NCF vào Simulator Tab
        window.simState = null; 

        updateOverview();
        refreshTables();
    });
}

// XỬ LÝ NHẬP TỪ SETTINGS TAB
function setupSettingsForm() {
    const form = document.getElementById('settings-form');
    if(!form) return;

    for(let i=1; i<=5; i++) {
        const st = window.appData.simSettings.stocks[i-1];
        if(st) {
            document.getElementById(`set-stock-name-${i}`).value = st.ticker;
            document.getElementById(`set-stock-price-${i}`).value = st.price;
            document.getElementById(`set-stock-qty-${i}`).value = st.qty;
        }
    }
    
    ['Cash', 'Savings'].forEach(asset => {
        document.getElementById(`set-val-${asset.toLowerCase()}`).value = window.appData.assets[asset];
    });

    ['USD', 'Gold'].forEach(asset => {
        const lower = asset.toLowerCase();
        document.getElementById(`set-price-${lower}`).value = window.appData.simSettings.others[asset].price;
        document.getElementById(`set-qty-${lower}`).value = window.appData.simSettings.others[asset].qty;
    });

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        let totalStocks = 0;
        for (let i = 1; i <= 5; i++) {
            const name = document.getElementById(`set-stock-name-${i}`).value || `TICKER ${i}`;
            const price = parseFloat(document.getElementById(`set-stock-price-${i}`).value) || 0;
            const qty = parseFloat(document.getElementById(`set-stock-qty-${i}`).value) || 0;
            const val = price * qty;
            
            totalStocks += val;
            
            if(window.appData.simSettings.stocks[i-1]) {
                window.appData.simSettings.stocks[i-1].ticker = name;
                window.appData.simSettings.stocks[i-1].price = price;
                window.appData.simSettings.stocks[i-1].qty = qty;
                window.appData.simSettings.stocks[i-1].value = val;
            }
        }
        window.appData.assets.Stocks = totalStocks;

        ['Cash', 'Savings'].forEach(asset => {
            const val = parseFloat(document.getElementById(`set-val-${asset.toLowerCase()}`).value) || 0;
            window.appData.assets[asset] = val;
        });

        ['USD', 'Gold'].forEach(asset => {
            const lower = asset.toLowerCase();
            const price = parseFloat(document.getElementById(`set-price-${lower}`).value) || 0;
            const qty = parseFloat(document.getElementById(`set-qty-${lower}`).value) || 0;
            const totalVal = price * qty;
            
            window.appData.simSettings.others[asset] = { price, qty };
            window.appData.assets[asset] = totalVal;
        });
        
        alert("Success! Settings saved.");
        
        // CẬP NHẬT: Ép hệ thống xóa cache để đồng bộ lại số Tiền (Cash) mới set vào Simulator Tab
        window.simState = null; 

        updateOverview();
        if (document.getElementById('tab-allocation').classList.contains('active')) renderAllocationTab();
        if (document.getElementById('tab-simulator').classList.contains('active')) renderSimulatorTab();
    });
}

// XỬ LÝ NHẬP TỪ EXCEL FILE
function setupExcelUpload() {
    const uploadInput = document.getElementById('excel-upload');
    const statusText = document.getElementById('upload-status');
    if(!uploadInput) return;
    uploadInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array' });
                const worksheet = workbook.Sheets[workbook.SheetNames[0]];
                const json = XLSX.utils.sheet_to_json(worksheet, { raw: false });
                
                json.forEach(row => {
                    if(!row.Type || !row.Amount) return;
                    let cleanAmountStr = row.Amount.toString().replace(/[,.\s]/g, '');
                    window.appData.transactions.push({
                        id: Date.now() + Math.random(),
                        type: row.Type.toLowerCase().trim(),
                        name: row.Name || 'Imported Record',
                        amount: parseFloat(cleanAmountStr) || 0,
                        date: row.Date || new Date().toISOString().split('T')[0],
                        category: row.Category || 'Others'
                    });
                });
                if(statusText) {
                    statusText.innerText = `Successfully imported ${json.length} records!`;
                    statusText.style.color = "var(--kpi-green)";
                }
                uploadInput.value = '';
                
                // CẬP NHẬT: Xóa cache mô phỏng sau khi file Excel làm thay đổi NCF
                window.simState = null;

                updateOverview();
                refreshTables();
            } catch (err) {
                if(statusText) {
                    statusText.innerText = "Error parsing file format.";
                    statusText.style.color = "red";
                }
            }
        };
        reader.readAsArrayBuffer(file);
    });
}

// XỬ LÝ XÓA DỮ LIỆU
function clearAllData() {
    const isConfirmed = confirm("Are you sure you want to delete ALL data?");
    if (isConfirmed) {
        window.appData.transactions = [];
        
        // CẬP NHẬT: Xóa cache mô phỏng do NCF đã về 0
        window.simState = null; 

        updateOverview();
        refreshTables();
        if (document.getElementById('tab-allocation').classList.contains('active')) renderAllocationTab();
    }
}

// Global Variables Charts
let trendChartInstance = null;
let inflowChartInstance = null;
let outflowChartInstance = null;
let allocationCompareChartInstance = null;

function initCharts() {
    Chart.defaults.font.family = "'Inter', sans-serif";
    Chart.defaults.color = '#6B7280';

    const ctxTrend = document.getElementById('trendChart')?.getContext('2d');
    if(ctxTrend) {
        trendChartInstance = new Chart(ctxTrend, {
            type: 'line',
            data: { labels: [], datasets: [
                { label: 'Revenue (₫)', data: [], borderColor: '#4285F4', backgroundColor: 'rgba(66, 133, 244, 0.05)', tension: 0.3, fill: true, borderWidth: 2 },
                { label: 'Profit (₫)', data: [], borderColor: '#34A853', borderDash: [4, 4], tension: 0.3, fill: false, borderWidth: 2 }
            ]},
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'top', align: 'end' } }, scales: { y: { beginAtZero: true }, x: { grid: { display: false } } } }
        });
    }

    const blueMono = ['#0284c7', '#0ea5e9', '#38bdf8', '#7dd3fc', '#bae6fd'];
    const greenMono = ['#059669', '#10b981', '#34d399', '#6ee7b7', '#a7f3d0'];
    const doughnutOptions = {
        responsive: true, maintainAspectRatio: false, cutout: '70%',
        plugins: {
            legend: { position: 'bottom', labels: { boxWidth: 12 } },
            tooltip: {
                callbacks: {
                    label: function(context) {
                        let label = context.label || '';
                        let value = context.raw || 0;
                        let total = context.chart._metasets[context.datasetIndex].total;
                        let pct = total > 0 ? ((value / total) * 100).toFixed(1) + '%' : '0%';
                        return ` ${label}: ${value.toLocaleString('vi-VN')} ₫ (${pct})`;
                    }
                }
            }
        }
    };

    const ctxInflow = document.getElementById('inflowChart')?.getContext('2d');
    if(ctxInflow) inflowChartInstance = new Chart(ctxInflow, { type: 'doughnut', data: { labels: window.appData.categories.income, datasets: [{ data: [], backgroundColor: blueMono, borderWidth: 0 }] }, options: doughnutOptions });

    const ctxOutflow = document.getElementById('outflowChart')?.getContext('2d');
    if(ctxOutflow) outflowChartInstance = new Chart(ctxOutflow, { type: 'doughnut', data: { labels: window.appData.categories.expense, datasets: [{ data: [], backgroundColor: greenMono, borderWidth: 0 }] }, options: doughnutOptions });
}

function updateOverview() {
    const yearFilter = document.getElementById('overview-year')?.value || 'all';
    const monthFilter = document.getElementById('overview-month')?.value || 'all';

    const filtered = window.appData.transactions.filter(t => {
        const d = new Date(t.date);
        const yMatch = yearFilter === 'all' || d.getFullYear().toString() === yearFilter;
        const mMatch = monthFilter === 'all' || d.getMonth().toString() === monthFilter;
        return yMatch && mMatch;
    });

    const totalIn = filtered.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const totalOut = filtered.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    const netFlow = totalIn - totalOut;
    const margin = totalIn === 0 ? 0 : (netFlow / totalIn) * 100;

    const kpiIn = document.getElementById('kpi-inflow'); if(kpiIn) kpiIn.innerText = `${totalIn.toLocaleString('vi-VN')} ₫`;
    const kpiOut = document.getElementById('kpi-outflow'); if(kpiOut) kpiOut.innerText = `${totalOut.toLocaleString('vi-VN')} ₫`;
    const kpiNet = document.getElementById('kpi-net'); if(kpiNet) kpiNet.innerText = `${netFlow.toLocaleString('vi-VN')} ₫`;
    const kpiMar = document.getElementById('kpi-margin'); if(kpiMar) kpiMar.innerText = `${margin.toFixed(1)}%`;

    if (trendChartInstance) {
        if (yearFilter === 'all' && monthFilter === 'all') {
            const groupedData = {};
            filtered.forEach(t => {
                const d = new Date(t.date);
                const y = d.getFullYear();
                const q = Math.floor(d.getMonth() / 3) + 1;
                const label = `Q${q} ${y}`;
                if (!groupedData[label]) groupedData[label] = { year: y, q: q, rev: 0, prof: 0 };
                if (t.type === 'income') { groupedData[label].rev += t.amount; groupedData[label].prof += t.amount; } 
                else { groupedData[label].prof -= t.amount; }
            });
            const sortedLabels = Object.keys(groupedData).sort((a, b) => {
                if (groupedData[a].year !== groupedData[b].year) return groupedData[a].year - groupedData[b].year;
                return groupedData[a].q - groupedData[b].q;
            });
            trendChartInstance.data.labels = sortedLabels;
            trendChartInstance.data.datasets[0].data = sortedLabels.map(l => groupedData[l].rev);
            trendChartInstance.data.datasets[1].data = sortedLabels.map(l => groupedData[l].prof);
        } else if (monthFilter === 'all') {
            trendChartInstance.data.labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            const revM = new Array(12).fill(0); const profM = new Array(12).fill(0);
            filtered.forEach(t => {
                const m = new Date(t.date).getMonth();
                if (t.type === 'income') { revM[m] += t.amount; profM[m] += t.amount; }
                else { profM[m] -= t.amount; }
            });
            trendChartInstance.data.datasets[0].data = revM;
            trendChartInstance.data.datasets[1].data = profM;
        } else {
            const yearNum = yearFilter === 'all' ? new Date().getFullYear() : parseInt(yearFilter);
            const mNum = parseInt(monthFilter);
            const days = new Date(yearNum, mNum + 1, 0).getDate();
            trendChartInstance.data.labels = Array.from({length: days}, (_, i) => i + 1);
            const revD = new Array(days).fill(0); const profD = new Array(days).fill(0);
            filtered.forEach(t => {
                const dIdx = new Date(t.date).getDate() - 1;
                if(dIdx >= 0 && dIdx < days) {
                    if (t.type === 'income') { revD[dIdx] += t.amount; profD[dIdx] += t.amount; }
                    else { profD[dIdx] -= t.amount; }
                }
            });
            trendChartInstance.data.datasets[0].data = revD;
            trendChartInstance.data.datasets[1].data = profD;
        }
        trendChartInstance.update();
    }

    if (inflowChartInstance) {
        const inflowData = window.appData.categories.income.map(cat => 
            filtered.filter(t => t.type === 'income' && t.category.toLowerCase().trim() === cat.toLowerCase().trim()).reduce((sum, t) => sum + t.amount, 0)
        );
        const sumInflow = inflowData.reduce((a, b) => a + b, 0);
        inflowChartInstance.data.datasets[0].data = inflowData;
        inflowChartInstance.data.labels = window.appData.categories.income.map((cat, index) => {
            const percent = sumInflow > 0 ? ((inflowData[index] / sumInflow) * 100).toFixed(1) : 0;
            return `${cat} (${percent}%)`; 
        });
        inflowChartInstance.update();
    }

    if (outflowChartInstance) {
        const outflowData = window.appData.categories.expense.map(cat => 
            filtered.filter(t => t.type === 'expense' && t.category.toLowerCase().trim() === cat.toLowerCase().trim()).reduce((sum, t) => sum + t.amount, 0)
        );
        const sumOutflow = outflowData.reduce((a, b) => a + b, 0);
        outflowChartInstance.data.datasets[0].data = outflowData;
        outflowChartInstance.data.labels = window.appData.categories.expense.map((cat, index) => {
            const percent = sumOutflow > 0 ? ((outflowData[index] / sumOutflow) * 100).toFixed(1) : 0;
            return `${cat} (${percent}%)`;
        });
        outflowChartInstance.update();
    }
}

function groupDataByHierarchy(type) {
    const grouped = {};
    window.appData.transactions.filter(t => t.type === type).forEach(t => {
        const dateObj = new Date(t.date);
        const y = dateObj.getFullYear();
        const mKey = `${String(dateObj.getMonth() + 1).padStart(2, '0')} (${dateObj.toLocaleString('en-US', { month: 'short' })})`;
        
        if (!grouped[y]) grouped[y] = { total: 0, months: {} };
        grouped[y].total += t.amount;
        
        if (!grouped[y].months[mKey]) grouped[y].months[mKey] = { total: 0, trans: [] };
        grouped[y].months[mKey].total += t.amount;
        grouped[y].months[mKey].trans.push(t);
    });
    return grouped;
}

function renderDrillDownTable(tbodyId, type) {
    const tbody = document.getElementById(tbodyId);
    if(!tbody) return;
    const data = groupDataByHierarchy(type);
    let html = '';
    const years = Object.keys(data).sort((a,b) => b - a);

    if (years.length === 0) {
        tbody.innerHTML = `<tr><td colspan="3" class="text-center text-muted">No records found.</td></tr>`;
        return;
    }

    years.forEach(y => {
        const yId = `${type}-Y-${y}`;
        html += `<tr class="drill-row year-row" data-id="${yId}" onclick="toggleRows('${yId}')">
            <td><span class="toggle-icon">▶</span> ${y}</td><td>-</td><td class="amount-cell ${type === 'income' ? 'text-blue' : 'text-green'}">${data[y].total.toLocaleString('vi-VN')} ₫</td>
        </tr>`;

        Object.keys(data[y].months).sort((a,b) => b.localeCompare(a)).forEach(m => {
            const mId = `${type}-M-${y}-${m}`;
            html += `<tr class="drill-row month-row hidden-row parent-${yId}" data-id="${mId}" onclick="toggleRows('${mId}')">
                <td class="indent-month"><span class="toggle-icon">▶</span> ${m}</td><td>-</td><td class="amount-cell">${data[y].months[m].total.toLocaleString('vi-VN')} ₫</td>
            </tr>`;

            data[y].months[m].trans.forEach(t => {
                html += `<tr class="drill-row trans-row hidden-row parent-${mId}">
                    <td class="indent-trans">${t.date} : ${t.name}</td><td><span class="status-badge status-ok">${t.category}</span></td><td class="amount-cell">${t.amount.toLocaleString('vi-VN')} ₫</td>
                </tr>`;
            });
        });
    });
    tbody.innerHTML = html;
}

function toggleRows(parentId) {
    const row = document.querySelector(`tr[data-id="${parentId}"]`);
    if(row) row.querySelector('.toggle-icon')?.classList.toggle('expanded');

    document.querySelectorAll(`.parent-${parentId}`).forEach(child => {
        if (child.classList.contains('hidden-row')) {
            child.classList.remove('hidden-row');
        } else {
            child.classList.add('hidden-row');
            const childId = child.getAttribute('data-id');
            if(childId) {
                document.querySelectorAll(`.parent-${childId}`).forEach(gc => gc.classList.add('hidden-row'));
                child.querySelector('.toggle-icon')?.classList.remove('expanded');
            }
        }
    });
}

function refreshTables() {
    renderDrillDownTable('tbody-inflow', 'income');
    renderDrillDownTable('tbody-outflow', 'expense');
}

const targetBenchmark = { Stocks: 0.50, Cash: 0.20, Savings: 0.10, Gold: 0.10, USD: 0.10 };

function getCurrentMonthNCF() {
    const today = new Date();
    const curYear = today.getFullYear();
    const curMonth = today.getMonth(); 
    
    const cmFiltered = window.appData.transactions.filter(t => {
        const d = new Date(t.date);
        return d.getMonth() === curMonth && d.getFullYear() === curYear;
    });
    const cmIn = cmFiltered.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const cmOut = cmFiltered.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    return cmIn - cmOut;
}

function renderAllocationTab() {
    const assets = window.appData.assets;
    
    const cmNetFlow = getCurrentMonthNCF();
    const actualTotalAssets = Object.values(assets).reduce((sum, v) => sum + v, 0);
    const totalTargetPool = actualTotalAssets + cmNetFlow; 
    
    const projectedCash = (assets['Cash'] || 0) + cmNetFlow;
    const actualAssetsInclNCF = { ...assets, Cash: projectedCash };

    let actualHtml = '';
    const labels = []; const actualData = []; const targetData = [];

    Object.keys(targetBenchmark).forEach(key => {
        const actBal = actualAssetsInclNCF[key];
        const actPct = totalTargetPool === 0 ? 0 : (actBal / totalTargetPool);
        const tgtPct = targetBenchmark[key];
        
        labels.push(key);
        actualData.push((actPct * 100).toFixed(1));
        targetData.push((tgtPct * 100).toFixed(1));

        let stateClass = 'status-ok'; let stateText = 'BALANCED';
        if (actPct < tgtPct - 0.02) { stateClass = 'status-under'; stateText = 'UNDERWEIGHT'; }
        else if (actPct > tgtPct + 0.02) { stateClass = 'status-over'; stateText = 'OVERWEIGHT'; }

        actualHtml += `<tr>
            <td><strong>${key}</strong></td>
            <td class="amount-cell">${actBal.toLocaleString('vi-VN')} ₫</td>
            <td><strong>${(actPct*100).toFixed(1)}%</strong></td>
            <td class="text-muted">${(tgtPct*100).toFixed(1)}%</td>
            <td><span class="status-badge ${stateClass}">${stateText}</span></td>
        </tr>`;
    });

    const tbodyActual = document.getElementById('tbody-actual-allocation');
    if(tbodyActual) tbodyActual.innerHTML = actualHtml;

    const ctx = document.getElementById('allocationCompareChart')?.getContext('2d');
    if(ctx) {
        if(allocationCompareChartInstance) allocationCompareChartInstance.destroy();
        allocationCompareChartInstance = new Chart(ctx, {
            type: 'bar',
            data: { labels: labels, datasets: [
                { label: 'Actual (%)', data: actualData, backgroundColor: '#4285F4', borderRadius: 4 },
                { label: 'Benchmark (%)', data: targetData, backgroundColor: '#E5E7EB', borderRadius: 4 }
            ]},
            options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, max: 100 } } }
        });
    }
}

// =========================================================================
// TAB 5: FINANCIAL PROJECTION SIMULATOR (MUA THEO SỐ LƯỢNG)
// =========================================================================

function resetSimulation() {
    const assets = window.appData.assets;
    const cmNetFlow = getCurrentMonthNCF();
    
    // Đã được FIX: Khởi tạo giá trị Cash bằng giá trị Cash ở Allocation + NCF
    const initialCash = (assets['Cash'] || 0) + cmNetFlow;

    window.simState = {
        cash: initialCash,
        log: [],
        assets: {}
    };

    window.appData.simSettings.stocks.forEach((s, idx) => {
        window.simState.assets[`stock-${idx}`] = { 
            name: s.ticker, type: 'stock', base: s.value, added: 0, price: s.price, rate: s.rate 
        };
    });

    ['Savings', 'Gold', 'USD'].forEach(k => {
        let price = 1; // Savings mặc định 1 ₫ / đv
        if (k === 'USD' || k === 'Gold') price = window.appData.simSettings.others[k].price;
        window.simState.assets[k] = { 
            name: k, type: 'other', base: assets[k] || 0, added: 0, price: price, rate: window.appData.annualInterestRates[k] 
        };
    });

    renderSimulatorTabUI();
}

function renderSimulatorTab() {
    // Nếu chưa khởi tạo HOẶC bị đánh dấu là null (do nhập data mới), sẽ reset cache lại
    if (!window.simState) {
        resetSimulation();
    } else {
        renderSimulatorTabUI();
    }
}

function renderSimulatorTabUI() {
    let totalAssetsVal = window.simState.cash;
    Object.values(window.simState.assets).forEach(a => totalAssetsVal += (a.base + a.added));

    // 1. Render Cột Trái (Hiện trạng Tài Sản & Input Lãi Suất)
    let leftHtml = `<div class="sim-row" style="background:var(--bg-color); font-weight:700; padding:0.5rem; min-height: 38px;">
        <span style="width:30%">Asset</span>
        <span style="width:45%; text-align:right;">Total Value (₫)</span>
        <span style="width:25%; text-align:right;">Rate (%)</span>
    </div>`;

    Object.keys(window.simState.assets).forEach(key => {
        const a = window.simState.assets[key];
        const val = a.base + a.added;
        leftHtml += `
        <div class="sim-row" style="padding: 0.4rem 0.5rem; align-items: center;">
            <span style="width:30%; font-weight:700;">${a.name}</span>
            <span style="width:45%; text-align:right;" class="${a.added > 0 ? 'text-blue' : 'text-muted'}">${val.toLocaleString('vi-VN')}</span>
            <div style="width:25%; text-align:right;">
                <input type="number" class="sim-rate-input" data-key="${key}" value="${(a.rate * 100).toFixed(1)}" step="0.1" style="width: 70px; padding: 0.25rem;">
            </div>
        </div>`;
    });

    // Thêm dòng Cash ở Cột Trái
    leftHtml += `
        <div class="sim-row" style="padding: 0.4rem 0.5rem; align-items: center; border-top: 2px dashed var(--border-color);">
            <span style="width:30%; font-weight:700; color: var(--kpi-orange);">Cash</span>
            <span style="width:45%; text-align:right; font-weight:700; color: var(--kpi-orange);">${window.simState.cash.toLocaleString('vi-VN')}</span>
            <div style="width:25%; text-align:right;">
                 <input type="number" class="sim-rate-input-cash" value="${(window.appData.annualInterestRates['Cash'] * 100).toFixed(1)}" step="0.1" style="width: 70px; padding: 0.25rem;">
            </div>
        </div>`;
    
    document.getElementById('sim-current-list').innerHTML = leftHtml;

    // Cập nhật Nhãn số Cash khả dụng
    document.getElementById('sim-avail-cash').innerText = `${window.simState.cash.toLocaleString('vi-VN')} ₫`;

    // 2. Render Cột Phải (Hành động Mua)
    let rightHtml = `<div class="sim-row" style="background:var(--bg-color); font-weight:700; padding:0.5rem; min-height: 38px;">
        <span style="width:30%">Asset</span>
        <span style="width:30%; text-align:right;">Unit Price (₫)</span>
        <span style="width:40%; text-align:right;">Buy Qty</span>
    </div>`;

    Object.keys(window.simState.assets).forEach(key => {
        const a = window.simState.assets[key];
        rightHtml += `
        <div class="sim-row" style="padding: 0.4rem 0.5rem; align-items: center;">
            <span style="width:30%; font-weight:700; font-size: 0.9rem;">${a.name}</span>
            <span style="width:30%; text-align:right; font-size: 0.9rem; color: var(--text-muted);">${a.price.toLocaleString('vi-VN')}</span>
            <div style="width:40%; display:flex; justify-content: flex-end; gap: 0.4rem;">
                <input type="number" id="buy-qty-${key}" min="0" placeholder="Qty" style="width: 80px; padding: 0.25rem;">
                <button class="btn-primary" style="padding: 0.25rem 0.5rem; font-size: 0.8rem;" onclick="buySimAsset('${key}')">Buy</button>
            </div>
        </div>`;
    });
    document.getElementById('sim-buy-list').innerHTML = rightHtml;

    // 3. Render Bảng Lịch sử Mua (Log)
    const logTbody = document.getElementById('sim-log-tbody');
    if (window.simState.log.length === 0) {
        logTbody.innerHTML = `<tr><td colspan="4" class="text-center text-muted">No simulated purchases yet.</td></tr>`;
    } else {
        let logHtml = '';
        window.simState.log.forEach(item => {
            logHtml += `<tr>
                <td><strong>${item.name}</strong></td>
                <td>${item.price.toLocaleString('vi-VN')}</td>
                <td><strong>${item.qty.toLocaleString('vi-VN')}</strong></td>
                <td class="text-blue font-weight-bold">+${item.total.toLocaleString('vi-VN')} ₫</td>
            </tr>`;
        });
        logTbody.innerHTML = logHtml;
    }

    // Gắn sự kiện lắng nghe Input Lãi Suất (Thay đổi lập tức tính lại Summary)
    document.querySelectorAll('.sim-rate-input').forEach(input => {
        input.addEventListener('change', function() {
            const key = this.getAttribute('data-key');
            window.simState.assets[key].rate = parseFloat(this.value) / 100;
            
            const a = window.simState.assets[key];
            if (a.type === 'stock') {
                const sIdx = window.appData.simSettings.stocks.findIndex(s => s.ticker === a.name);
                if(sIdx > -1) window.appData.simSettings.stocks[sIdx].rate = a.rate;
            } else {
                window.appData.annualInterestRates[a.name] = a.rate;
            }
            runSimulation();
        });
    });

    document.querySelector('.sim-rate-input-cash').addEventListener('change', function() {
        window.appData.annualInterestRates['Cash'] = parseFloat(this.value) / 100;
        runSimulation();
    });

    runSimulation();
}

window.buySimAsset = function(key) {
    const qtyInput = document.getElementById(`buy-qty-${key}`);
    const qty = parseFloat(qtyInput.value);
    
    if (!qty || qty <= 0) return;

    const asset = window.simState.assets[key];
    const cost = asset.price * qty;

    if (cost > window.simState.cash) {
        alert(`Giao dịch thất bại! Bạn chỉ còn ${window.simState.cash.toLocaleString('vi-VN')} ₫ tiền mặt, không đủ để mua ${cost.toLocaleString('vi-VN')} ₫.`);
        return;
    }

    window.simState.cash -= cost;
    asset.added += cost;
    window.simState.log.push({ name: asset.name, price: asset.price, qty: qty, total: cost });

    renderSimulatorTabUI();
};

function runSimulation() {
    const assetType = currentSimAsset || 'Stocks'; 
    const years = 30;
    let summaryData = { p10:0, v10:0, p20:0, v20:0, p30:0, v30:0 };

    function projectAsset(principal, rate) {
        let pArr = [principal]; 
        let vArr = [principal];
        let currentV = principal;
        for (let i = 1; i <= years; i++) {
            currentV = currentV * (1 + rate);
            vArr.push(currentV);
            pArr.push(principal); 
        }
        return { p: pArr, v: vArr };
    }

    let aggP = new Array(years + 1).fill(0);
    let aggV = new Array(years + 1).fill(0);

    if (assetType === 'Stocks') {
        Object.values(window.simState.assets).filter(a => a.type === 'stock').forEach(a => {
            const res = projectAsset(a.base + a.added, a.rate);
            for(let i=0; i<=years; i++) { aggP[i] += res.p[i]; aggV[i] += res.v[i]; }
        });
    } else if (assetType === 'Total') {
        Object.values(window.simState.assets).forEach(a => {
            const res = projectAsset(a.base + a.added, a.rate);
            for(let i=0; i<=years; i++) { aggP[i] += res.p[i]; aggV[i] += res.v[i]; }
        });
        const cashRate = window.appData.annualInterestRates['Cash'];
        const resCash = projectAsset(window.simState.cash, cashRate);
        for(let i=0; i<=years; i++) { aggP[i] += resCash.p[i]; aggV[i] += resCash.v[i]; }
    } else {
        if(window.simState.assets[assetType]) {
            const a = window.simState.assets[assetType];
            const res = projectAsset(a.base + a.added, a.rate);
            for(let i=0; i<=years; i++) { aggP[i] += res.p[i]; aggV[i] += res.v[i]; }
        } else if (assetType === 'Cash') {
            const cashRate = window.appData.annualInterestRates['Cash'];
            const res = projectAsset(window.simState.cash, cashRate);
            for(let i=0; i<=years; i++) { aggP[i] += res.p[i]; aggV[i] += res.v[i]; }
        }
    }

    summaryData.p10 = aggP[10]; summaryData.v10 = aggV[10];
    summaryData.p20 = aggP[20]; summaryData.v20 = aggV[20];
    summaryData.p30 = aggP[30]; summaryData.v30 = aggV[30];

    let cardsHtml = '';
    [10, 20, 30].forEach(y => {
        const p = summaryData[`p${y}`];
        const v = summaryData[`v${y}`];
        const gain = v - p;
        const roi = p > 0 ? (gain / p) * 100 : 0;
        
        cardsHtml += `
        <div class="sim-summary-card">
            <div class="card-year">YEAR ${y}</div>
            
            <span class="data-label">CAPITAL INVESTED</span>
            <span class="data-value">${Math.round(p).toLocaleString('vi-VN')} ₫</span>
            
            <span class="data-label">PORTFOLIO VALUE</span>
            <span class="data-value">${Math.round(v).toLocaleString('vi-VN')} ₫</span>
            
            <span class="data-label">NET GAIN</span>
            <span class="data-gain">+${Math.round(gain).toLocaleString('vi-VN')} ₫</span>
            
            <div class="roi-container">
                <div class="roi-label">ROI</div>
                <div class="roi-value">${roi.toFixed(1)}%</div>
            </div>
        </div>`;
    });
    
    const summaryContainer = document.getElementById('sim-summary-container');
    if (summaryContainer) summaryContainer.innerHTML = cardsHtml;
}

function setupSimulatorFilters() {
    const filterBtns = document.querySelectorAll('#sim-btn-group .sim-filter-btn');
    filterBtns.forEach(btn => {
        btn.onclick = (e) => {
            filterBtns.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            currentSimAsset = e.target.getAttribute('data-asset');
            runSimulation(); 
        };
    });
}