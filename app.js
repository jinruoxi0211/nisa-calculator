// NISA Portfolio Simulator Application

// 1. App State
const state = {
    // Investment inputs
    initialInvestment: 0,
    tsumitateInvestment: 50000,
    growthInvestment: 50000,
    period: 10,
    disableNisaLimit: false,
    
    // Portfolio configuration
    portfolio: {
        sp500: { weight: 40, locked: false, color: '#38bdf8', name: 'S&P 500', return: 9.0 },
        acwi: { weight: 30, locked: false, color: '#34d399', name: 'オール・カントリー', return: 8.0 },
        nasdaq: { weight: 20, locked: false, color: '#fbbf24', name: 'NASDAQ 100', return: 12.0 },
        nikkei: { weight: 10, locked: false, color: '#f87171', name: '日経平均株価', return: 5.0 },
        emerging: { weight: 0, locked: false, color: '#c084fc', name: '新興国株式', return: 6.0 }
    },
    
    // Chart instances
    charts: {
        growth: null,
        allocation: null,
        comparison: null
    }
};

// NISA Constants
const NISA_LIFETIME_LIMIT = 18000000; // 18 million yen
const TAX_RATE = 0.20315; // 20.315% capital gains tax in Japan

// 2. Initialization
document.addEventListener('DOMContentLoaded', () => {
    initDOMValues();
    setupEventListeners();
    initCharts();
    calculateAndRender();
});

// Sync DOM controls with initial state
function initDOMValues() {
    // Set inputs
    document.getElementById('initial-investment').value = state.initialInvestment;
    document.getElementById('initial-investment-num').value = state.initialInvestment;
    document.getElementById('tsumitate-investment').value = state.tsumitateInvestment;
    document.getElementById('tsumitate-investment-num').value = state.tsumitateInvestment;
    document.getElementById('growth-investment').value = state.growthInvestment;
    document.getElementById('growth-investment-num').value = state.growthInvestment;
    document.getElementById('investment-period').value = state.period;
    document.getElementById('investment-period-num').value = state.period;
    document.getElementById('disable-nisa-limit').checked = state.disableNisaLimit;

    // Set index returns & sliders
    Object.keys(state.portfolio).forEach(key => {
        const index = state.portfolio[key];
        document.getElementById(`slider-${key}`).value = index.weight;
        document.getElementById(`display-${key}`).textContent = `${index.weight}%`;
        document.getElementById(`return-${key}`).value = index.return;
        
        // Lock button initial state
        const lockBtn = document.getElementById(`lock-${key}`);
        if (index.locked) {
            lockBtn.classList.add('locked');
            lockBtn.innerHTML = '<i class="fa-solid fa-lock"></i>';
        } else {
            lockBtn.classList.remove('locked');
            lockBtn.innerHTML = '<i class="fa-solid fa-unlock"></i>';
        }
    });

    updateLabelDisplays();
}

// Update text displays above sliders
function updateLabelDisplays() {
    document.getElementById('initial-val-display').textContent = formatYen(state.initialInvestment);
    document.getElementById('tsumitate-val-display').textContent = formatYen(state.tsumitateInvestment);
    document.getElementById('growth-val-display').textContent = formatYen(state.growthInvestment);
    document.getElementById('period-val-display').textContent = `${state.period} 年`;
    
    const totalAlloc = calculateTotalAllocation();
    const totalAllocEl = document.getElementById('total-allocation');
    totalAllocEl.textContent = `${totalAlloc}%`;
    if (totalAlloc !== 100) {
        totalAllocEl.style.color = 'var(--color-red)';
    } else {
        totalAllocEl.style.color = 'var(--color-blue)';
    }
}

// Utility: format numbers to Yen string
function formatYen(amount) {
    return amount.toLocaleString('ja-JP') + ' 円';
}

function calculateTotalAllocation() {
    return Object.values(state.portfolio).reduce((sum, item) => sum + item.weight, 0);
}

// 3. Event Listeners Setup
function setupEventListeners() {
    // Inputs: Initial Investment
    setupSyncedInputs('initial-investment', 'initial-investment-num', (val) => {
        state.initialInvestment = val;
        calculateAndRender();
    });

    // Inputs: Tsumitate
    setupSyncedInputs('tsumitate-investment', 'tsumitate-investment-num', (val) => {
        // Enforce upper limit warning or clamp if needed (UI range handles max 100k)
        state.tsumitateInvestment = val;
        calculateAndRender();
    });

    // Inputs: Growth
    setupSyncedInputs('growth-investment', 'growth-investment-num', (val) => {
        state.growthInvestment = val;
        calculateAndRender();
    });

    // Inputs: Period
    setupSyncedInputs('investment-period', 'investment-period-num', (val) => {
        state.period = val;
        calculateAndRender();
    });

    // Disable NISA Limit Toggle
    document.getElementById('disable-nisa-limit').addEventListener('change', (e) => {
        state.disableNisaLimit = e.target.checked;
        calculateAndRender();
    });

    // Index Sliders & Locks & Return inputs
    Object.keys(state.portfolio).forEach(key => {
        const slider = document.getElementById(`slider-${key}`);
        const lockBtn = document.getElementById(`lock-${key}`);
        const returnInput = document.getElementById(`return-${key}`);

        // Slider change
        slider.addEventListener('input', (e) => {
            const newVal = parseInt(e.target.value) || 0;
            adjustPortfolioWeights(key, newVal);
            updateSliderDOMs();
            calculateAndRender();
        });

        // Lock button toggle
        lockBtn.addEventListener('click', () => {
            state.portfolio[key].locked = !state.portfolio[key].locked;
            if (state.portfolio[key].locked) {
                lockBtn.classList.add('locked');
                lockBtn.innerHTML = '<i class="fa-solid fa-lock"></i>';
                lockBtn.setAttribute('title', 'この比率の固定を解除する');
            } else {
                lockBtn.classList.remove('locked');
                lockBtn.innerHTML = '<i class="fa-solid fa-unlock"></i>';
                lockBtn.setAttribute('title', 'この比率を固定する');
            }
        });

        // Return input change
        returnInput.addEventListener('change', (e) => {
            let val = parseFloat(e.target.value);
            if (isNaN(val)) val = 0;
            state.portfolio[key].return = val;
            calculateAndRender();
        });
    });

    // Reset button
    document.getElementById('reset-portfolio-btn').addEventListener('click', () => {
        resetPortfolioEqually();
        updateSliderDOMs();
        calculateAndRender();
    });
}

// Sync range and number inputs
function setupSyncedInputs(rangeId, numId, callback) {
    const rangeEl = document.getElementById(rangeId);
    const numEl = document.getElementById(numId);

    rangeEl.addEventListener('input', (e) => {
        const val = parseInt(e.target.value) || 0;
        numEl.value = val;
        callback(val);
        updateLabelDisplays();
    });

    numEl.addEventListener('change', (e) => {
        let val = parseInt(e.target.value) || 0;
        const max = parseInt(numEl.getAttribute('max'));
        const min = parseInt(numEl.getAttribute('min'));
        
        if (val > max) val = max;
        if (val < min) val = min;
        
        numEl.value = val;
        rangeEl.value = val;
        callback(val);
        updateLabelDisplays();
    });
}

// Update all portfolio sliders and labels in the DOM
function updateSliderDOMs() {
    Object.keys(state.portfolio).forEach(key => {
        const index = state.portfolio[key];
        document.getElementById(`slider-${key}`).value = index.weight;
        document.getElementById(`display-${key}`).textContent = `${index.weight}%`;
    });
    updateLabelDisplays();
}

// 4. Portfolio Allocation Algorithm
// Distributes the weight adjustments proportionally to unlocked sliders
function adjustPortfolioWeights(changedKey, newVal) {
    const keys = Object.keys(state.portfolio);
    
    // 1. Calculate sum of locked sliders (excluding the currently active one if it was locked)
    const activeLockState = state.portfolio[changedKey].locked;
    // Temporarily treat the active slider as unlocked for calculation
    state.portfolio[changedKey].locked = false;
    
    const lockedKeys = keys.filter(k => state.portfolio[k].locked);
    const unlockedKeys = keys.filter(k => !state.portfolio[k].locked && k !== changedKey);
    
    const lockedSum = lockedKeys.reduce((sum, k) => sum + state.portfolio[k].weight, 0);
    
    // 2. Clamp newVal to maximum possible range based on locked sum
    const maxVal = 100 - lockedSum;
    newVal = Math.max(0, Math.min(newVal, maxVal));
    
    // Revert lock state back
    state.portfolio[changedKey].locked = activeLockState;
    
    // If no other sliders can be changed
    if (unlockedKeys.length === 0) {
        state.portfolio[changedKey].weight = maxVal;
        return;
    }
    
    const oldVal = state.portfolio[changedKey].weight;
    state.portfolio[changedKey].weight = newVal;
    const diff = newVal - oldVal;
    
    // 3. Proportional distribution of difference
    const sumUnlocked = unlockedKeys.reduce((sum, k) => sum + state.portfolio[k].weight, 0);
    
    if (sumUnlocked > 0) {
        let distributed = 0;
        unlockedKeys.forEach(k => {
            const proportion = state.portfolio[k].weight / sumUnlocked;
            const change = proportion * diff;
            let currentNew = Math.round(state.portfolio[k].weight - change);
            currentNew = Math.max(0, Math.min(100, currentNew));
            state.portfolio[k].weight = currentNew;
            distributed += currentNew;
        });
    } else {
        // If all other unlocked are 0, distribute diff equally
        const change = diff / unlockedKeys.length;
        unlockedKeys.forEach(k => {
            state.portfolio[k].weight = Math.max(0, Math.min(100, Math.round(state.portfolio[k].weight - change)));
        });
    }
    
    // 4. Force exact 100% total due to rounding issues
    let currentTotal = calculateTotalAllocation();
    if (currentTotal !== 100) {
        const adjustDiff = 100 - currentTotal;
        // Find the first unlocked slider that isn't the changed one, or the largest one
        const targetKey = unlockedKeys.find(k => (state.portfolio[k].weight + adjustDiff) >= 0) || unlockedKeys[0];
        if (targetKey) {
            state.portfolio[targetKey].weight += adjustDiff;
        }
    }
}

// Reset all sliders to equal values (unlocked ones only, or all)
function resetPortfolioEqually() {
    const keys = Object.keys(state.portfolio);
    const unlockedKeys = keys.filter(k => !state.portfolio[k].locked);
    
    if (unlockedKeys.length === 0) return; // All locked, nothing to do
    
    const lockedKeys = keys.filter(k => state.portfolio[k].locked);
    const lockedSum = lockedKeys.reduce((sum, k) => sum + state.portfolio[k].weight, 0);
    
    const remainingWeight = 100 - lockedSum;
    const baseShare = Math.floor(remainingWeight / unlockedKeys.length);
    let distributed = 0;
    
    unlockedKeys.forEach((k, idx) => {
        if (idx === unlockedKeys.length - 1) {
            // Last one takes the remainder
            state.portfolio[k].weight = remainingWeight - distributed;
        } else {
            state.portfolio[k].weight = baseShare;
            distributed += baseShare;
        }
    });
}

// 5. Calculation Engine
function runCalculation() {
    // 5.1 Calculate Weighted Annual Return
    let weightedAnnualReturn = 0;
    Object.keys(state.portfolio).forEach(key => {
        const index = state.portfolio[key];
        weightedAnnualReturn += (index.weight / 100) * (index.return / 100);
    });
    
    // Monthly compound interest rate
    // r_m = (1 + R)^(1/12) - 1
    const r_m = Math.pow(1 + weightedAnnualReturn, 1 / 12) - 1;
    
    // 5.2 Simulation parameters
    const totalMonths = state.period * 12;
    const monthlyDeposit = state.tsumitateInvestment + state.growthInvestment;
    
    const effectiveLimit = state.disableNisaLimit ? Infinity : NISA_LIFETIME_LIMIT;
    
    // Account states
    // NISA Case: NISA account (capped at effectiveLimit) + NISA Taxable account (for excess deposits)
    let nisaValue = state.initialInvestment;
    let nisaPrincipal = Math.min(state.initialInvestment, effectiveLimit);
    
    let nisaTaxableValue = 0;
    let nisaTaxablePrincipal = Math.max(0, state.initialInvestment - effectiveLimit);
    
    // Pure Taxable Case: Taxable account from start (no limits)
    let taxableValue = state.initialInvestment;
    let taxablePrincipal = state.initialInvestment;
    
    // Yearly tracking for charts
    const years = [0];
    const nisaPrincipalHistory = [nisaPrincipal];
    const nisaProfitHistory = [0]; // NISA tax free profit
    const taxableValueHistory = [taxableValue];
    
    let limitWarningVisible = false;
    
    // 5.3 Month-by-month simulation
    for (let month = 1; month <= totalMonths; month++) {
        // Calculate deposits
        let nisaDeposit = 0;
        let nisaTaxableDeposit = 0;
        
        if (nisaPrincipal < effectiveLimit) {
            nisaDeposit = Math.min(monthlyDeposit, effectiveLimit - nisaPrincipal);
            nisaTaxableDeposit = monthlyDeposit - nisaDeposit;
            
            nisaPrincipal += nisaDeposit;
        } else {
            // Already hit the 18M NISA limit
            nisaDeposit = 0;
            nisaTaxableDeposit = monthlyDeposit;
            limitWarningVisible = true;
        }
        
        nisaTaxablePrincipal += nisaTaxableDeposit;
        taxablePrincipal += monthlyDeposit;
        
        // Compound growth
        nisaValue = (nisaValue + nisaDeposit) * (1 + r_m);
        nisaTaxableValue = (nisaTaxableValue + nisaTaxableDeposit) * (1 + r_m);
        taxableValue = (taxableValue + monthlyDeposit) * (1 + r_m);
        
        // Track at the end of each year
        if (month % 12 === 0) {
            const year = month / 12;
            years.push(year);
            nisaPrincipalHistory.push(nisaPrincipal);
            
            // Profit in NISA is the tax-free part + the taxed part (after tax)
            const nisaTaxableProfit = Math.max(0, nisaTaxableValue - nisaTaxablePrincipal);
            const nisaTaxableTax = nisaTaxableProfit * TAX_RATE;
            const netNisaTaxableValue = nisaTaxableValue - nisaTaxableTax;
            
            const totalNisaCaseValue = nisaValue + netNisaTaxableValue;
            const totalNisaCasePrincipal = nisaPrincipal + nisaTaxablePrincipal;
            
            nisaProfitHistory.push(Math.max(0, totalNisaCaseValue - totalNisaCasePrincipal));
            
            // Taxable account after tax
            const taxableProfit = Math.max(0, taxableValue - taxablePrincipal);
            const taxableTax = taxableProfit * TAX_RATE;
            taxableValueHistory.push(taxableValue - taxableTax);
        }
    }
    
    // Final values
    const finalNisaPrincipal = nisaPrincipal;
    const finalNisaTaxablePrincipal = nisaTaxablePrincipal;
    const totalInvestedPrincipal = finalNisaPrincipal + finalNisaTaxablePrincipal;
    
    // Calculate final net worths
    const finalNisaValue = nisaValue;
    const finalNisaTaxableValue = nisaTaxableValue;
    const finalNisaTaxableProfit = Math.max(0, finalNisaTaxableValue - finalNisaTaxablePrincipal);
    const finalNisaTaxableTax = finalNisaTaxableProfit * TAX_RATE;
    const netFinalNisaTaxableValue = finalNisaTaxableValue - finalNisaTaxableTax;
    
    const totalNisaCaseValue = finalNisaValue + netFinalNisaTaxableValue;
    
    // Pure Taxable final
    const finalTaxableValue = taxableValue;
    const finalTaxableProfit = Math.max(0, finalTaxableValue - taxablePrincipal);
    const finalTaxableTax = finalTaxableProfit * TAX_RATE;
    const netFinalTaxableValue = finalTaxableValue - finalTaxableTax;
    
    // Tax Saved is the tax on the NISA part that was exempted
    const taxSaved = Math.max(0, finalNisaValue - finalNisaPrincipal) * TAX_RATE;
    
    return {
        years,
        nisaPrincipalHistory,
        nisaProfitHistory,
        taxableValueHistory,
        totalNisaCaseValue,
        totalInvestedPrincipal,
        nisaProfit: Math.max(0, totalNisaCaseValue - totalInvestedPrincipal),
        taxSaved,
        netFinalTaxableValue,
        limitWarningVisible,
        currentNisaPrincipal: finalNisaPrincipal,
        weightedAnnualReturn: weightedAnnualReturn * 100
    };
}

// 6. Update UI and Charts
function calculateAndRender() {
    const results = runCalculation();
    
    // Update KPI UI
    updateKPI('kpi-total-val', results.totalNisaCaseValue);
    updateKPI('kpi-profit', results.nisaProfit);
    updateKPI('kpi-tax-save', results.taxSaved);
    updateKPI('kpi-principal', results.totalInvestedPrincipal);
    
    // Update Annual Return displays
    const returnPercentStr = results.weightedAnnualReturn.toFixed(2) + '%';
    document.querySelector('#kpi-annual-return .kpi-value').textContent = returnPercentStr;
    document.getElementById('portfolio-expected-return').textContent = returnPercentStr;
    
    // NISA limits progress bar
    const limitBox = document.getElementById('limit-warning-box');
    if (state.disableNisaLimit) {
        limitBox.style.display = 'none';
    } else {
        limitBox.style.display = 'block';
        const progressPercent = (results.currentNisaPrincipal / NISA_LIFETIME_LIMIT) * 100;
        const progressBar = document.getElementById('nisa-progress');
        progressBar.style.width = `${Math.min(100, progressPercent)}%`;
        document.getElementById('nisa-used-text').textContent = `使用額: ${formatYen(results.currentNisaPrincipal)}`;
        
        // Color code progress bar
        if (progressPercent >= 100) {
            progressBar.style.background = 'linear-gradient(90deg, var(--color-purple), var(--color-red))';
        } else {
            progressBar.style.background = 'linear-gradient(90deg, var(--color-blue), var(--color-purple))';
        }
        
        // Show limit warning
        const warningBox = document.getElementById('nisa-limit-warning');
        if (results.limitWarningVisible || results.currentNisaPrincipal >= NISA_LIFETIME_LIMIT) {
            warningBox.style.display = 'block';
        } else {
            warningBox.style.display = 'none';
        }
    }
    
    // Update Comparison detail text
    document.getElementById('tax-nisa-total').textContent = formatYen(Math.round(results.totalNisaCaseValue));
    document.getElementById('tax-taxable-total').textContent = formatYen(Math.round(results.netFinalTaxableValue));
    document.getElementById('tax-diff-total').textContent = formatYen(Math.round(results.taxSaved));
    
    // Update charts
    updateCharts(results);
}

function updateKPI(id, val) {
    const formatted = '¥' + Math.round(val).toLocaleString('ja-JP');
    document.querySelector(`#${id} .kpi-value`).textContent = formatted;
}

// 7. ChartJS Setup & Rendering
function initCharts() {
    // Chart defaults configuration for dark mode
    Chart.defaults.color = '#9ca3af';
    Chart.defaults.font.family = "'Noto Sans JP', 'Outfit', sans-serif";
    Chart.defaults.plugins.tooltip.backgroundColor = 'rgba(17, 24, 39, 0.95)';
    Chart.defaults.plugins.tooltip.borderColor = 'rgba(255, 255, 255, 0.1)';
    Chart.defaults.plugins.tooltip.borderWidth = 1;
    Chart.defaults.plugins.tooltip.titleFont = { size: 13, weight: 'bold' };
    Chart.defaults.plugins.tooltip.bodyFont = { size: 12 };
    
    // 7.1 Growth Area Chart
    const ctxGrowth = document.getElementById('growthChart').getContext('2d');
    state.charts.growth = new Chart(ctxGrowth, {
        type: 'line',
        data: {
            labels: [],
            datasets: [
                {
                    label: '運用益',
                    data: [],
                    borderColor: '#c084fc',
                    backgroundColor: 'rgba(192, 132, 252, 0.2)',
                    fill: true,
                    tension: 0.3,
                    order: 1
                },
                {
                    label: '元本合計',
                    data: [],
                    borderColor: '#fbbf24',
                    backgroundColor: 'rgba(251, 191, 36, 0.25)',
                    fill: true,
                    tension: 0.1,
                    order: 2
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            scales: {
                x: {
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    }
                },
                y: {
                    stacked: true,
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    },
                    ticks: {
                        callback: function(value) {
                            return (value / 10000).toLocaleString('ja-JP') + '万円';
                        }
                    }
                }
            },
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { boxWidth: 12, padding: 15 }
                }
            }
        }
    });

    // 7.2 Allocation Doughnut Chart
    const ctxAlloc = document.getElementById('allocationChart').getContext('2d');
    state.charts.allocation = new Chart(ctxAlloc, {
        type: 'doughnut',
        data: {
            labels: [],
            datasets: [{
                data: [],
                backgroundColor: [],
                borderColor: 'rgba(17, 24, 39, 0.8)',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        boxWidth: 10,
                        padding: 10,
                        font: { size: 11 }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return ` ${context.label}: ${context.raw}%`;
                        }
                    }
                }
            },
            cutout: '70%'
        }
    });

    // 7.3 Comparison Bar Chart
    const ctxComp = document.getElementById('comparisonChart').getContext('2d');
    state.charts.comparison = new Chart(ctxComp, {
        type: 'bar',
        data: {
            labels: ['NISA口座', '特定口座(課税)'],
            datasets: [
                {
                    label: '元本',
                    data: [],
                    backgroundColor: '#fbbf24',
                    stack: 'Stack 0',
                    barThickness: 35
                },
                {
                    label: '手取り利益',
                    data: [],
                    backgroundColor: '#34d399',
                    stack: 'Stack 0',
                    barThickness: 35
                },
                {
                    label: '税金 (20.315%)',
                    data: [],
                    backgroundColor: '#f87171',
                    stack: 'Stack 0',
                    barThickness: 35
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    grid: { display: false }
                },
                y: {
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    },
                    ticks: {
                        callback: function(value) {
                            return (value / 10000).toLocaleString('ja-JP') + '万円';
                        }
                    }
                }
            },
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { boxWidth: 12, padding: 15 }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return ` ${context.dataset.label}: ¥${Math.round(context.raw).toLocaleString('ja-JP')}`;
                        }
                    }
                }
            }
        }
    });
}

function updateCharts(results) {
    if (!state.charts.growth || !state.charts.allocation || !state.charts.comparison) return;

    // 1. Update Growth Chart
    state.charts.growth.data.labels = results.years.map(y => `${y}年`);
    state.charts.growth.data.datasets[0].data = results.nisaProfitHistory;
    state.charts.growth.data.datasets[1].data = results.nisaPrincipalHistory;
    state.charts.growth.update();

    // 2. Update Allocation Chart
    const activeIndices = Object.keys(state.portfolio).filter(key => state.portfolio[key].weight > 0);
    state.charts.allocation.data.labels = activeIndices.map(key => state.portfolio[key].name);
    state.charts.allocation.data.datasets[0].data = activeIndices.map(key => state.portfolio[key].weight);
    state.charts.allocation.data.datasets[0].backgroundColor = activeIndices.map(key => state.portfolio[key].color);
    state.charts.allocation.update();

    // 3. Update Comparison Chart
    const principal = results.totalInvestedPrincipal;
    const nisaProfit = results.nisaProfit;
    const taxableProfit = results.netFinalTaxableValue - principal; // after tax profit
    const taxPaid = (results.totalNisaCaseValue - results.taxSaved) < principal ? 0 : results.taxSaved; // tax that would be paid in taxable

    // For NISA: Principal + NISA Profit (Tax is 0)
    // For Taxable: Principal + Taxable Profit (after tax) + Tax Paid
    state.charts.comparison.data.datasets[0].data = [principal, principal];
    state.charts.comparison.data.datasets[1].data = [nisaProfit, taxableProfit >= 0 ? taxableProfit : 0];
    state.charts.comparison.data.datasets[2].data = [0, taxPaid];
    state.charts.comparison.update();
}
