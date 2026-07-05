import { prisma } from "../../config/prisma";
import { env } from "../../config/env";
import { AppError } from "../../utils/errors";

export interface QuoteResult {
  sendAmount: number;
  sendCurrency: string;
  receiveCurrency: string;
  fixedFee: number;
  percentFee: number;
  totalFee: number;
  totalToPay: number;
  baseRate: number;
  appliedRate: number;
  receiveAmount: number;
}

export async function buildQuote(params: {
  sendAmount: number;
  sendCurrency: string;
  receiveCurrency: string;
  receiveCountryCode: string;
}): Promise<QuoteResult> {
  const { sendAmount, sendCurrency, receiveCurrency, receiveCountryCode } = params;

  if (!Number.isFinite(sendAmount) || sendAmount <= 0) {
    throw new AppError("sendAmount must be a positive number");
  }
  if (sendAmount < env.minTransferAmount || sendAmount > env.maxTransferAmount) {
    throw new AppError(
      `sendAmount must be between ${env.minTransferAmount} and ${env.maxTransferAmount}`,
    );
  }

  const rateRow = await prisma.exchangeRate.findUnique({
    where: { fromCurrency_toCurrency: { fromCurrency: sendCurrency, toCurrency: receiveCurrency } },
  });
  if (!rateRow) {
    throw new AppError(`No exchange rate configured for ${sendCurrency} -> ${receiveCurrency}`);
  }

  const feeRow = await prisma.feeConfig.findUnique({ where: { receiveCountry: receiveCountryCode } });
  const fixedFee = feeRow?.fixedFee ?? env.platformFeeFixed;
  const percentFeeRate = feeRow?.percentFee ?? env.platformFeePercent;

  const percentFee = round2((sendAmount * percentFeeRate) / 100);
  const totalFee = round2(fixedFee + percentFee);
  const totalToPay = round2(sendAmount + totalFee);

  const margin = rateRow.marginPercent ?? env.fxMarginPercent;
  const appliedRate = rateRow.rate * (1 - margin / 100);
  const receiveAmount = round2(sendAmount * appliedRate);

  return {
    sendAmount,
    sendCurrency,
    receiveCurrency,
    fixedFee,
    percentFee,
    totalFee,
    totalToPay,
    baseRate: rateRow.rate,
    appliedRate,
    receiveAmount,
  };
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
