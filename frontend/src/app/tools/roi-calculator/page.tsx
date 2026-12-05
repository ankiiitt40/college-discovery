'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { CURRENT_ADMISSION_CYCLE } from '@/lib/formatters';
import { 
  Calculator, 
  ArrowRight, 
  IndianRupee, 
  TrendingUp, 
  Clock, 
  PieChart, 
  Award, 
  CheckCircle2, 
  AlertCircle, 
  Building2,
  Sliders,
  DollarSign,
  ChevronRight,
  Info
} from 'lucide-react';

interface CollegePreset {
  id: string;
  name: string;
  slug: string;
  programme: string;
  tuitionFee: number; // in Lakhs
  avgPackage: number; // in Lakhs
  highestPackage: number;
  hostelCostPerYear: number;
  livingExpensesPerYear: number;
}

const TOP_COLLEGES: CollegePreset[] = [
  {
    id: 'jbims',
    name: 'Jamnalal Bajaj Institute of Management Studies (JBIMS)',
    slug: 'jbims-mumbai',
    programme: 'MMS (DTE CAP)',
    tuitionFee: 6.10, // ~6.10 Lakhs total
    avgPackage: 28.02,
    highestPackage: 35.75,
    hostelCostPerYear: 0.15,
    livingExpensesPerYear: 1.5,
  },
  {
    id: 'simsree',
    name: 'Sydenham Institute of Management (SIMSREE)',
    slug: 'simsree-mumbai',
    programme: 'MMS (DTE CAP)',
    tuitionFee: 2.72, // ~2.72 Lakhs total
    avgPackage: 15.19,
    highestPackage: 21.53,
    hostelCostPerYear: 0.20,
    livingExpensesPerYear: 1.2,
  },
  {
    id: 'welingkar',
    name: 'Prin. L. N. Welingkar Institute (WeSchool)',
    slug: 'welingkar-mumbai',
    programme: 'PGDM / MMS',
    tuitionFee: 14.50,
    avgPackage: 12.56,
    highestPackage: 25.40,
    hostelCostPerYear: 1.80,
    livingExpensesPerYear: 1.8,
  },
  {
    id: 'pumba',
    name: 'Department of Management Sciences, Pune (PUMBA)',
    slug: 'pumba-pune',
    programme: 'MBA (DTE CAP)',
    tuitionFee: 2.45,
    avgPackage: 8.85,
    highestPackage: 18.00,
    hostelCostPerYear: 0.25,
    livingExpensesPerYear: 1.0,
  },
  {
    id: 'nldalmia',
    name: 'N. L. Dalmia Institute of Management Studies',
    slug: 'nldalmia-mumbai',
    programme: 'PGDM',
    tuitionFee: 16.20,
    avgPackage: 10.20,
    highestPackage: 25.50,
    hostelCostPerYear: 1.60,
    livingExpensesPerYear: 1.5,
  },
  {
    id: 'sies',
    name: 'SIES College of Management Studies (SIESCOMS)',
    slug: 'sies-navi-mumbai',
    programme: 'MMS / PGDM',
    tuitionFee: 9.80,
    avgPackage: 9.11,
    highestPackage: 23.00,
    hostelCostPerYear: 1.20,
    livingExpensesPerYear: 1.4,
  },
  {
    id: 'met',
    name: 'MET Institute of Management',
    slug: 'met-mumbai',
    programme: 'MMS',
    tuitionFee: 4.50,
    avgPackage: 7.80,
    highestPackage: 15.50,
    hostelCostPerYear: 1.50,
    livingExpensesPerYear: 1.5,
  },
];

export default function ROICalculatorPage() {
  const [selectedCollegeId, setSelectedCollegeId] = useState<string>('jbims');
  
  // Custom sliders / inputs
  const [tuitionFeeLakhs, setTuitionFeeLakhs] = useState<number>(6.10);
  const [livingCostYearlyLakhs, setLivingCostYearlyLakhs] = useState<number>(1.5);
  const [otherExpensesLakhs, setOtherExpensesLakhs] = useState<number>(0.8);
  const [loanPercentage, setLoanPercentage] = useState<number>(70); // % of total funded by loan
  const [loanInterestRate, setLoanInterestRate] = useState<number>(9.5); // % p.a.
  const [loanTenureYears, setLoanTenureYears] = useState<number>(7); // 7 years payback
  const [expectedPackageLakhs, setExpectedPackageLakhs] = useState<number>(28.02);
  const [monthlyPersonalExpenses, setMonthlyPersonalExpenses] = useState<number>(35000);

  // When college selection changes, auto-populate defaults
  const handleSelectCollege = (collegeId: string) => {
    setSelectedCollegeId(collegeId);
    if (collegeId === 'custom') return;
    const col = TOP_COLLEGES.find((c) => c.id === collegeId);
    if (col) {
      setTuitionFeeLakhs(col.tuitionFee);
      setLivingCostYearlyLakhs(col.livingExpensesPerYear + col.hostelCostPerYear);
      setExpectedPackageLakhs(col.avgPackage);
    }
  };

  // Calculations
  const totalLivingExpenses = livingCostYearlyLakhs * 2; // 2 year programme
  const totalEducationCost = tuitionFeeLakhs + totalLivingExpenses + otherExpensesLakhs;
  
  const loanPrincipal = (totalEducationCost * loanPercentage) / 100; // in Lakhs
  const selfFunded = totalEducationCost - loanPrincipal;

  // Monthly Loan EMI calculation
  // EMI = [P x R x (1+R)^N]/[(1+R)^N-1]
  const emiCalculation = useMemo(() => {
    if (loanPrincipal <= 0) return { emiMonthly: 0, totalInterest: 0, totalRepayment: 0 };
    const p = loanPrincipal * 100000; // convert to Rupees
    const r = loanInterestRate / 12 / 100; // monthly rate
    const n = loanTenureYears * 12; // total months
    
    const emi = (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const totalPayment = emi * n;
    const totalInterest = totalPayment - p;

    return {
      emiMonthly: Math.round(emi),
      totalInterest: Math.round(totalInterest / 100000 * 100) / 100,
      totalRepayment: Math.round(totalPayment / 100000 * 100) / 100,
    };
  }, [loanPrincipal, loanInterestRate, loanTenureYears]);

  // Net in-hand monthly salary estimation from CTC (approx ~78% of CTC in India after PF & taxes)
  const monthlyTakeHomeSalary = useMemo(() => {
    const annualInHand = (expectedPackageLakhs * 100000) * 0.76;
    return Math.round(annualInHand / 12);
  }, [expectedPackageLakhs]);

  // Monthly disposable savings after EMI & living
  const netMonthlySavings = useMemo(() => {
    return monthlyTakeHomeSalary - emiCalculation.emiMonthly - monthlyPersonalExpenses;
  }, [monthlyTakeHomeSalary, emiCalculation.emiMonthly, monthlyPersonalExpenses]);

  // Payback period (in months) to recover total initial investment
  const paybackMonths = useMemo(() => {
    const totalInvestmentRupees = totalEducationCost * 100000;
    const monthlyNetContribution = monthlyTakeHomeSalary - monthlyPersonalExpenses;
    if (monthlyNetContribution <= 0) return 999;
    return Math.max(1, Math.round(totalInvestmentRupees / monthlyNetContribution));
  }, [totalEducationCost, monthlyTakeHomeSalary, monthlyPersonalExpenses]);

  const paybackYears = (paybackMonths / 12).toFixed(1);

  // ROI Ratio (Annual Average Package / Total Programme Cost)
  const roiMultiplier = (expectedPackageLakhs / (totalEducationCost || 1)).toFixed(2);

  return (
    <div className="min-h-screen bg-[#F7F5EF] pt-32 pb-24 text-[#172126]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        
        {/* Header */}
        <div className="max-w-3xl mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E4EDE6] border border-[#123C35]/15 text-[#123C35] text-xs font-bold uppercase tracking-wider mb-3">
            <Calculator className="w-3.5 h-3.5" />
            <span>Real Financial Planning</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#123C35]">
            Fees & ROI Calculator
          </h1>
          <p className="mt-3 text-base sm:text-lg text-[#556960] font-normal leading-relaxed">
            Calculate your true 2-year cost of attendance, loan EMIs, in-hand monthly cash flow, and exact payback period across Maharashtra's premier business schools.
          </p>
        </div>

        {/* Preset Selector */}
        <div className="bg-white border border-[#E2DDD2] rounded-3xl p-6 shadow-xs mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#123C35]">Select Target Business School</h2>
              <p className="text-xs text-[#556960]">Choose a college to auto-populate official DTE tuition fees and recent placement figures.</p>
            </div>
            <span className="text-xs font-semibold px-3 py-1 bg-[#F7F5EF] text-[#556960] rounded-full border border-[#E2DDD2] self-start sm:self-auto">
              Updated for {CURRENT_ADMISSION_CYCLE} Batches
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {TOP_COLLEGES.map((col) => {
              const isSelected = selectedCollegeId === col.id;
              return (
                <button
                  key={col.id}
                  onClick={() => handleSelectCollege(col.id)}
                  className={`p-3 rounded-2xl text-left border transition-all ${
                    isSelected
                      ? 'bg-[#123C35] text-white border-[#123C35] shadow-md scale-[1.02]'
                      : 'bg-[#FAF8F5] text-[#172126] border-[#E2DDD2] hover:bg-white hover:border-[#123C35]/30'
                  }`}
                >
                  <p className="text-xs font-black truncate">{col.name.split('(')[0]}</p>
                  <p className={`text-[10px] font-semibold mt-0.5 truncate ${isSelected ? 'text-[#D9F36D]' : 'text-[#556960]'}`}>
                    ₹{col.tuitionFee}L Fees
                  </p>
                </button>
              );
            })}
            <button
              onClick={() => handleSelectCollege('custom')}
              className={`p-3 rounded-2xl text-left border transition-all ${
                selectedCollegeId === 'custom'
                  ? 'bg-[#123C35] text-white border-[#123C35] shadow-md scale-[1.02]'
                  : 'bg-[#FAF8F5] text-[#172126] border-[#E2DDD2] hover:bg-white'
              }`}
            >
              <p className="text-xs font-black">Custom College</p>
              <p className={`text-[10px] font-semibold mt-0.5 ${selectedCollegeId === 'custom' ? 'text-[#D9F36D]' : 'text-[#556960]'}`}>
                Set Custom Values
              </p>
            </button>
          </div>
        </div>

        {/* Main Grid: Inputs vs Results */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Interactive Inputs */}
          <div className="lg:col-span-6 space-y-6">
            
            {/* Cost & Investment Box */}
            <div className="bg-white border border-[#E2DDD2] rounded-3xl p-6 sm:p-7 shadow-xs">
              <div className="flex items-center gap-2 mb-5">
                <IndianRupee className="w-5 h-5 text-[#123C35]" />
                <h3 className="text-base font-extrabold text-[#123C35]">1. Total 2-Year Investment</h3>
              </div>

              <div className="space-y-5">
                {/* Tuition Fee */}
                <div>
                  <div className="flex justify-between text-xs font-bold mb-1.5">
                    <span className="text-[#556960]">Total 2-Year Tuition Fees</span>
                    <span className="text-[#123C35]">₹{tuitionFeeLakhs.toFixed(2)} Lakhs</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={30}
                    step={0.1}
                    value={tuitionFeeLakhs}
                    onChange={(e) => setTuitionFeeLakhs(parseFloat(e.target.value))}
                    className="w-full accent-[#123C35] cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-[#556960] mt-1">
                    <span>₹1.0L (Govt / University)</span>
                    <span>₹30.0L (Private Autonomous)</span>
                  </div>
                </div>

                {/* Living & Hostel */}
                <div>
                  <div className="flex justify-between text-xs font-bold mb-1.5">
                    <span className="text-[#556960]">Yearly Living & Hostel Cost</span>
                    <span className="text-[#123C35]">₹{livingCostYearlyLakhs.toFixed(2)} Lakhs/yr</span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={4}
                    step={0.1}
                    value={livingCostYearlyLakhs}
                    onChange={(e) => setLivingCostYearlyLakhs(parseFloat(e.target.value))}
                    className="w-full accent-[#123C35] cursor-pointer"
                  />
                  <p className="text-[10px] text-[#556960] mt-1">
                    2-year total living expenses: ₹{(livingCostYearlyLakhs * 2).toFixed(2)} Lakhs
                  </p>
                </div>

                {/* Other Expenses */}
                <div>
                  <div className="flex justify-between text-xs font-bold mb-1.5">
                    <span className="text-[#556960]">Books, Laptop, Exam Fees & Misc</span>
                    <span className="text-[#123C35]">₹{otherExpensesLakhs.toFixed(2)} Lakhs</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={2.5}
                    step={0.1}
                    value={otherExpensesLakhs}
                    onChange={(e) => setOtherExpensesLakhs(parseFloat(e.target.value))}
                    className="w-full accent-[#123C35] cursor-pointer"
                  />
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-[#EFECE4] flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#556960]">Total Capital Outlay</span>
                <span className="text-xl font-black text-[#123C35]">₹{totalEducationCost.toFixed(2)} Lakhs</span>
              </div>
            </div>

            {/* Loan Structure Box */}
            <div className="bg-white border border-[#E2DDD2] rounded-3xl p-6 sm:p-7 shadow-xs">
              <div className="flex items-center gap-2 mb-5">
                <Sliders className="w-5 h-5 text-[#123C35]" />
                <h3 className="text-base font-extrabold text-[#123C35]">2. Education Loan & Financing</h3>
              </div>

              <div className="space-y-5">
                {/* Loan % */}
                <div>
                  <div className="flex justify-between text-xs font-bold mb-1.5">
                    <span className="text-[#556960]">Funded via Education Loan</span>
                    <span className="text-[#123C35]">{loanPercentage}% (₹{loanPrincipal.toFixed(2)}L)</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={loanPercentage}
                    onChange={(e) => setLoanPercentage(parseInt(e.target.value))}
                    className="w-full accent-[#123C35] cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-[#556960] mt-1">
                    <span>Self-funded: ₹{selfFunded.toFixed(2)}L</span>
                    <span>Loan: ₹{loanPrincipal.toFixed(2)}L</span>
                  </div>
                </div>

                {/* Interest Rate */}
                <div>
                  <div className="flex justify-between text-xs font-bold mb-1.5">
                    <span className="text-[#556960]">Bank Loan Interest Rate</span>
                    <span className="text-[#123C35]">{loanInterestRate}% p.a.</span>
                  </div>
                  <input
                    type="range"
                    min={7.5}
                    max={14}
                    step={0.25}
                    value={loanInterestRate}
                    onChange={(e) => setLoanInterestRate(parseFloat(e.target.value))}
                    className="w-full accent-[#123C35] cursor-pointer"
                  />
                  <p className="text-[10px] text-[#556960] mt-1">SBI Scholar Loan & BoB Baroda Scholar: typically 8.15%–9.5%</p>
                </div>

                {/* Repayment Tenure */}
                <div>
                  <div className="flex justify-between text-xs font-bold mb-1.5">
                    <span className="text-[#556960]">Repayment Tenure</span>
                    <span className="text-[#123C35]">{loanTenureYears} Years ({loanTenureYears * 12} EMIs)</span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={15}
                    step={1}
                    value={loanTenureYears}
                    onChange={(e) => setLoanTenureYears(parseInt(e.target.value))}
                    className="w-full accent-[#123C35] cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Placement & Salary Box */}
            <div className="bg-white border border-[#E2DDD2] rounded-3xl p-6 sm:p-7 shadow-xs">
              <div className="flex items-center gap-2 mb-5">
                <TrendingUp className="w-5 h-5 text-[#123C35]" />
                <h3 className="text-base font-extrabold text-[#123C35]">3. Placement & Post-MBA Lifestyle</h3>
              </div>

              <div className="space-y-5">
                <div>
                  <div className="flex justify-between text-xs font-bold mb-1.5">
                    <span className="text-[#556960]">Expected Annual CTC</span>
                    <span className="text-[#123C35]">₹{expectedPackageLakhs.toFixed(2)} LPA</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={40}
                    step={0.5}
                    value={expectedPackageLakhs}
                    onChange={(e) => setExpectedPackageLakhs(parseFloat(e.target.value))}
                    className="w-full accent-[#123C35] cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold mb-1.5">
                    <span className="text-[#556960]">Monthly Post-MBA Living Expenses (Rent, Food, etc.)</span>
                    <span className="text-[#123C35]">₹{monthlyPersonalExpenses.toLocaleString('en-IN')}/mo</span>
                  </div>
                  <input
                    type="range"
                    min={15000}
                    max={80000}
                    step={2500}
                    value={monthlyPersonalExpenses}
                    onChange={(e) => setMonthlyPersonalExpenses(parseInt(e.target.value))}
                    className="w-full accent-[#123C35] cursor-pointer"
                  />
                  <p className="text-[10px] text-[#556960] mt-1">Average tier-1 city accommodation & personal maintenance</p>
                </div>
              </div>
            </div>

          </div>

          {/* Right Column: Dynamic Financial Breakdown & Payback Card */}
          <div className="lg:col-span-6 space-y-6 lg:sticky lg:top-28">
            
            {/* Top Stat Banner */}
            <div className="bg-[#123C35] text-white rounded-3xl p-7 shadow-xl border border-white/10 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-[#D9F36D]/10 rounded-full blur-3xl pointer-events-none" />

              <div className="flex items-center justify-between mb-6">
                <span className="text-xs font-bold uppercase tracking-wider text-[#D9F36D] flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  <span>ROI Summary Rating</span>
                </span>
                <span className="px-3 py-1 rounded-full bg-white/10 text-white text-xs font-bold">
                  {parseFloat(roiMultiplier) >= 2.5 ? '🚀 Stellar ROI' : parseFloat(roiMultiplier) >= 1.0 ? '✅ Positive ROI' : '⚠️ Long Payback'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-6 pb-6 border-b border-white/10">
                <div>
                  <p className="text-xs text-white/70">Estimated Payback Period</p>
                  <p className="text-3xl sm:text-4xl font-black text-white mt-1">
                    {paybackYears} <span className="text-lg font-semibold text-[#D9F36D]">Years</span>
                  </p>
                  <p className="text-[11px] text-white/60 mt-1">~{paybackMonths} months to recover cost</p>
                </div>
                <div>
                  <p className="text-xs text-white/70">CTC to Investment Ratio</p>
                  <p className="text-3xl sm:text-4xl font-black text-[#D9F36D] mt-1">
                    {roiMultiplier}x
                  </p>
                  <p className="text-[11px] text-white/60 mt-1">₹{expectedPackageLakhs}L CTC on ₹{totalEducationCost.toFixed(1)}L cost</p>
                </div>
              </div>

              {/* Monthly Cash Flow Reality */}
              <div className="pt-6 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-white/80">Monthly Post-Graduation Cashflow</h4>

                <div className="flex justify-between items-center text-xs">
                  <span className="text-white/80">Net Monthly In-Hand Salary (Post-tax approx.)</span>
                  <span className="font-extrabold text-[#D9F36D]">₹{monthlyTakeHomeSalary.toLocaleString('en-IN')}</span>
                </div>

                <div className="flex justify-between items-center text-xs">
                  <span className="text-white/80">Monthly Loan EMI ({loanTenureYears} yrs)</span>
                  <span className="font-extrabold text-red-300">- ₹{emiCalculation.emiMonthly.toLocaleString('en-IN')}</span>
                </div>

                <div className="flex justify-between items-center text-xs">
                  <span className="text-white/80">Personal Living Expenses</span>
                  <span className="font-extrabold text-orange-200">- ₹{monthlyPersonalExpenses.toLocaleString('en-IN')}</span>
                </div>

                <div className="pt-3 border-t border-white/10 flex justify-between items-center">
                  <span className="text-sm font-bold text-white">Net Monthly Savings / Surplus</span>
                  <span className={`text-base font-black ${netMonthlySavings >= 0 ? 'text-[#D9F36D]' : 'text-red-400'}`}>
                    ₹{netMonthlySavings.toLocaleString('en-IN')} / mo
                  </span>
                </div>
              </div>
            </div>

            {/* Detailed Financial Breakdown Card */}
            <div className="bg-white border border-[#E2DDD2] rounded-3xl p-6 sm:p-7 shadow-xs">
              <h4 className="text-sm font-extrabold text-[#123C35] mb-4 flex items-center gap-2">
                <PieChart className="w-4 h-4 text-[#123C35]" />
                <span>Investment & Loan Lifetime Totals</span>
              </h4>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between py-2 border-b border-[#EFECE4]">
                  <span className="text-[#556960]">Tuition & College Fees</span>
                  <span className="font-bold text-[#172126]">₹{tuitionFeeLakhs.toFixed(2)} Lakhs</span>
                </div>

                <div className="flex justify-between py-2 border-b border-[#EFECE4]">
                  <span className="text-[#556960]">Total 2-Year Living & Hostel</span>
                  <span className="font-bold text-[#172126]">₹{totalLivingExpenses.toFixed(2)} Lakhs</span>
                </div>

                <div className="flex justify-between py-2 border-b border-[#EFECE4]">
                  <span className="text-[#556960]">Books, Hardware & Academic Misc</span>
                  <span className="font-bold text-[#172126]">₹{otherExpensesLakhs.toFixed(2)} Lakhs</span>
                </div>

                <div className="flex justify-between py-2 border-b border-[#EFECE4]">
                  <span className="text-[#556960]">Total Loan Interest Paid (Lifetime)</span>
                  <span className="font-bold text-amber-700">₹{emiCalculation.totalInterest.toFixed(2)} Lakhs</span>
                </div>

                <div className="flex justify-between py-2.5 bg-[#FAF8F5] px-3 rounded-xl border border-[#E2DDD2]">
                  <span className="font-bold text-[#123C35]">Total Outflow (Capital + Interest)</span>
                  <span className="font-black text-[#123C35]">
                    ₹{(totalEducationCost + emiCalculation.totalInterest).toFixed(2)} Lakhs
                  </span>
                </div>
              </div>

              {/* TTP Advisory Note */}
              <div className="mt-6 p-4 rounded-2xl bg-[#E4EDE6]/60 border border-[#123C35]/10 flex items-start gap-3">
                <Info className="w-4 h-4 text-[#123C35] shrink-0 mt-0.5" />
                <div className="text-[11px] text-[#123C35] leading-relaxed">
                  <span className="font-bold">TTP Insider Tip:</span> DTE CAP colleges like JBIMS, SIMSREE and PUMBA charge government-regulated fees under ₹6.5 Lakhs, resulting in exceptional payback under 12–18 months. Autonomous colleges require higher capital, where loan tax deductions (Section 80E) help offset interest costs.
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <Link
                  href="/tools/cap-option-form"
                  className="flex-1 py-3 px-4 rounded-full bg-[#123C35] text-white text-xs font-bold text-center hover:bg-[#0c2924] transition-colors flex items-center justify-center gap-1.5"
                >
                  <span>Build CAP Preference List</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/mentorship"
                  className="py-3 px-4 rounded-full bg-[#F7F5EF] border border-[#E2DDD2] text-[#123C35] text-xs font-bold text-center hover:bg-[#EFECE4] transition-colors"
                >
                  Discuss with Mentor
                </Link>
              </div>

            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
