// Pure calculation utilities (no DOM).

function resc_monthlyMortgagePI(loanAmount, annualRatePct, years) {
  const n = Math.max(0, Math.round((years || 0) * 12));
  const r = ((annualRatePct || 0) / 100) / 12;
  if (n === 0) return 0;
  if (r === 0) return loanAmount / n;
  const pow = Math.pow(1 + r, n);
  return loanAmount * (r * pow) / (pow - 1);
}

function resc_formatMoney(x, digits = 0) {
  const v = Number(x);
  if (!Number.isFinite(v)) return "$0";
  return v.toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: digits
  });
}

function resc_compute({
  price,
  downPaymentType, // "percent" | "dollars"
  downPaymentValue,
  annualRatePct,
  termYears,
  propertyTaxType, // "percent" | "dollars"
  propertyTaxValue,
  annualInsurance,
  hoaMonthly,
  otherDebtMonthly,
  pmiMonthly,
  housingRatio, // e.g. 0.28
  dtiRatio // e.g. 0.36
}) {
  const P = Math.max(0, Number(price) || 0);

  const dp = downPaymentType === "percent"
    ? P * ((Number(downPaymentValue) || 0) / 100)
    : (Number(downPaymentValue) || 0);

  const loan = Math.max(0, P - dp);
  const pi = resc_monthlyMortgagePI(loan, Number(annualRatePct) || 0, Number(termYears) || 0);

  const taxAnnual = propertyTaxType === "percent"
    ? P * ((Number(propertyTaxValue) || 0) / 100)
    : (Number(propertyTaxValue) || 0);

  const taxMonthly = taxAnnual / 12;
  const insMonthly = (Number(annualInsurance) || 0) / 12;
  const hoa = Number(hoaMonthly) || 0;
  const pmi = Number(pmiMonthly) || 0;
  const otherDebt = Number(otherDebtMonthly) || 0;

  const housingMonthly = pi + taxMonthly + insMonthly + hoa + pmi;

  const hRatio = Math.max(0.01, Number(housingRatio) || 0.28);
  const dRatio = Math.max(0.01, Number(dtiRatio) || 0.36);

  const reqGrossMonthlyHousing = housingMonthly / hRatio;
  const reqSalaryHousing = reqGrossMonthlyHousing * 12;

  const totalDebtMonthly = housingMonthly + otherDebt;
  const reqGrossMonthlyDTI = totalDebtMonthly / dRatio;
  const reqSalaryDTI = reqGrossMonthlyDTI * 12;

  const recommendedSalary = Math.max(reqSalaryHousing, reqSalaryDTI);

  return {
    dp,
    loan,
    pi,
    taxMonthly,
    insMonthly,
    hoaMonthly: hoa,
    pmiMonthly: pmi,
    otherDebtMonthly: otherDebt,
    housingMonthly,
    reqSalaryHousing,
    reqSalaryDTI,
    recommendedSalary
  };
}
