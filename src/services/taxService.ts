import type {
  TaxRate,
  TaxCalculationInput,
  TaxCalculationResult,
} from '@/types';

const BASIC_DEDUCTION_PER_MONTH = 5000;

export function getTaxRateTable(): TaxRate[] {
  return [
    {
      level: 1,
      lowerBound: 0,
      upperBound: 36000,
      rate: 0.03,
      quickDeduction: 0,
    },
    {
      level: 2,
      lowerBound: 36000,
      upperBound: 144000,
      rate: 0.1,
      quickDeduction: 2520,
    },
    {
      level: 3,
      lowerBound: 144000,
      upperBound: 300000,
      rate: 0.2,
      quickDeduction: 16920,
    },
    {
      level: 4,
      lowerBound: 300000,
      upperBound: 420000,
      rate: 0.25,
      quickDeduction: 31920,
    },
    {
      level: 5,
      lowerBound: 420000,
      upperBound: 660000,
      rate: 0.3,
      quickDeduction: 52920,
    },
    {
      level: 6,
      lowerBound: 660000,
      upperBound: 960000,
      rate: 0.35,
      quickDeduction: 85920,
    },
    {
      level: 7,
      lowerBound: 960000,
      upperBound: null,
      rate: 0.45,
      quickDeduction: 181920,
    },
  ];
}

export function calculateCumulativeTax(
  input: TaxCalculationInput
): TaxCalculationResult {
  const {
    cumulativeIncome,
    cumulativeSocialInsurance,
    cumulativeHousingFund,
    cumulativeSpecialDeduction,
    cumulativePaidTax,
    monthCount,
  } = input;

  const basicDeduction = BASIC_DEDUCTION_PER_MONTH * monthCount;

  const taxableIncome = Math.max(
    0,
    cumulativeIncome -
      cumulativeSocialInsurance -
      cumulativeHousingFund -
      cumulativeSpecialDeduction -
      basicDeduction
  );

  const taxRateTable = getTaxRateTable();
  let appliedRate = 0;
  let quickDeduction = 0;

  for (const bracket of taxRateTable) {
    if (
      taxableIncome >= bracket.lowerBound &&
      (bracket.upperBound === null || taxableIncome < bracket.upperBound)
    ) {
      appliedRate = bracket.rate;
      quickDeduction = bracket.quickDeduction;
      break;
    }
  }

  const cumulativeTax = Math.max(
    0,
    roundToTwo(taxableIncome * appliedRate - quickDeduction)
  );

  const monthlyTax = Math.max(0, roundToTwo(cumulativeTax - cumulativePaidTax));

  return {
    taxableIncome: roundToTwo(taxableIncome),
    cumulativeTax,
    monthlyTax,
    appliedRate,
    quickDeduction,
  };
}

function roundToTwo(value: number): number {
  return Math.round(value * 100) / 100;
}
