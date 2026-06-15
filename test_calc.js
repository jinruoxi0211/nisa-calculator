// Test script to verify calculation logic
const state = {
    initialInvestment: 0,
    tsumitateInvestment: 50000,
    growthInvestment: 50000,
    period: 10,
    portfolio: {
        sp500: { weight: 40, return: 9.0 },
        acwi: { weight: 30, return: 8.0 },
        nasdaq: { weight: 20, return: 12.0 },
        nikkei: { weight: 10, return: 5.0 },
        emerging: { weight: 0, return: 6.0 }
    }
};

const NISA_LIFETIME_LIMIT = 18000000;
const TAX_RATE = 0.20315;

function runCalculation() {
    let weightedAnnualReturn = 0;
    Object.keys(state.portfolio).forEach(key => {
        const index = state.portfolio[key];
        weightedAnnualReturn += (index.weight / 100) * (index.return / 100);
    });
    
    console.log("Weighted Annual Return:", (weightedAnnualReturn * 100).toFixed(2) + "%");
    
    const r_m = Math.pow(1 + weightedAnnualReturn, 1 / 12) - 1;
    console.log("Monthly Compounding Rate:", (r_m * 100).toFixed(4) + "%");
    
    const totalMonths = state.period * 12;
    const monthlyDeposit = state.tsumitateInvestment + state.growthInvestment;
    
    let nisaValue = state.initialInvestment;
    let nisaPrincipal = Math.min(state.initialInvestment, NISA_LIFETIME_LIMIT);
    
    let nisaTaxableValue = 0;
    let nisaTaxablePrincipal = Math.max(0, state.initialInvestment - NISA_LIFETIME_LIMIT);
    
    let taxableValue = state.initialInvestment;
    let taxablePrincipal = state.initialInvestment;
    
    for (let month = 1; month <= totalMonths; month++) {
        let nisaDeposit = 0;
        let nisaTaxableDeposit = 0;
        
        if (nisaPrincipal < NISA_LIFETIME_LIMIT) {
            nisaDeposit = Math.min(monthlyDeposit, NISA_LIFETIME_LIMIT - nisaPrincipal);
            nisaTaxableDeposit = monthlyDeposit - nisaDeposit;
            nisaPrincipal += nisaDeposit;
        } else {
            nisaDeposit = 0;
            nisaTaxableDeposit = monthlyDeposit;
        }
        
        nisaTaxablePrincipal += nisaTaxableDeposit;
        taxablePrincipal += monthlyDeposit;
        
        nisaValue = (nisaValue + nisaDeposit) * (1 + r_m);
        nisaTaxableValue = (nisaTaxableValue + nisaTaxableDeposit) * (1 + r_m);
        taxableValue = (taxableValue + monthlyDeposit) * (1 + r_m);
    }
    
    const finalNisaValue = nisaValue;
    const finalNisaTaxableValue = nisaTaxableValue;
    const finalNisaTaxableProfit = Math.max(0, finalNisaTaxableValue - nisaTaxablePrincipal);
    const finalNisaTaxableTax = finalNisaTaxableProfit * TAX_RATE;
    const netFinalNisaTaxableValue = finalNisaTaxableValue - finalNisaTaxableTax;
    
    const totalNisaCaseValue = finalNisaValue + netFinalNisaTaxableValue;
    const totalInvestedPrincipal = nisaPrincipal + nisaTaxablePrincipal;
    
    const finalTaxableValue = taxableValue;
    const finalTaxableProfit = Math.max(0, finalTaxableValue - taxablePrincipal);
    const finalTaxableTax = finalTaxableProfit * TAX_RATE;
    const netFinalTaxableValue = finalTaxableValue - finalTaxableTax;
    
    const taxSaved = Math.max(0, finalNisaValue - nisaPrincipal) * TAX_RATE;
    
    console.log("--- RESULTS ---");
    console.log("Total Principal:", totalInvestedPrincipal.toLocaleString(), "Yen");
    console.log("NISA Case Total Value:", Math.round(totalNisaCaseValue).toLocaleString(), "Yen");
    console.log("NISA Case Profit:", Math.round(totalNisaCaseValue - totalInvestedPrincipal).toLocaleString(), "Yen");
    console.log("Tax Saved:", Math.round(taxSaved).toLocaleString(), "Yen");
    console.log("Taxable Case Total Value (After Tax):", Math.round(netFinalTaxableValue).toLocaleString(), "Yen");
    console.log("Difference check (NISA - Taxable):", Math.round(totalNisaCaseValue - netFinalTaxableValue).toLocaleString(), "Yen");
}

runCalculation();
