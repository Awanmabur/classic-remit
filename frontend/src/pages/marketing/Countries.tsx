import { useEffect, useState } from "react";
import { api } from "../../api/client";

const COUNTRY_FLAGS: Record<string, string> = {
  UGX: "🇺🇬",
  KES: "🇰🇪",
  TZS: "🇹🇿",
  RWF: "🇷🇼",
  BIF: "🇧🇮",
  SSP: "🇸🇸",
};
const COUNTRY_NAMES: Record<string, string> = {
  UGX: "Uganda",
  KES: "Kenya",
  TZS: "Tanzania",
  RWF: "Rwanda",
  BIF: "Burundi",
  SSP: "South Sudan",
};
const CURRENCY_TO_COUNTRY_CODE: Record<string, string> = {
  UGX: "UG",
  KES: "KE",
  TZS: "TZ",
  RWF: "RW",
  BIF: "BI",
  SSP: "SS",
};

interface RatesBoard {
  rates: { toCurrency: string; rate: number }[];
  fees: { receiveCountry: string; fixedFee: number; percentFee: number }[];
}

export function Countries() {
  const [board, setBoard] = useState<RatesBoard | null>(null);

  useEffect(() => {
    api.get<RatesBoard>("/transfers/rates-board").then(setBoard).catch(() => setBoard(null));
  }, []);

  return (
    <div className="container">
      <div className="page-hero">
        <div className="eyebrow">
          <span className="eyebrow-dot" /> East Africa coverage
        </div>
        <h1>Send to the countries your customers care about.</h1>
        <p>Cash pickup through approved agents today; mobile money and bank deposit are on the phase 2 roadmap.</p>
      </div>

      <section className="section">
        <div className="section-head">
          <div>
            <h2>Receiving countries</h2>
            <p>Live from the admin-managed rate and fee configuration.</p>
          </div>
        </div>
        <div className="country-grid">
          {Object.entries(COUNTRY_NAMES).map(([currency, name]) => (
            <div className="country-card" key={currency}>
              <div className="flag">{COUNTRY_FLAGS[currency]}</div>
              <strong>{name}</strong>
              <span>{currency}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="section-head">
          <div>
            <h2>Live rate board</h2>
            <p>Sample USD rates and fees, pulled directly from the backend.</p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Country</th>
                <th>Currency</th>
                <th>1 USD =</th>
                <th>Fixed fee</th>
                <th>Service fee</th>
                <th>Payout method</th>
              </tr>
            </thead>
            <tbody>
              {board?.rates.map((r) => {
                const fee = board.fees.find(
                  (f) => f.receiveCountry === CURRENCY_TO_COUNTRY_CODE[r.toCurrency],
                );
                return (
                  <tr key={r.toCurrency}>
                    <td>{COUNTRY_NAMES[r.toCurrency] || r.toCurrency}</td>
                    <td>{r.toCurrency}</td>
                    <td>{r.rate.toLocaleString()}</td>
                    <td>${fee?.fixedFee?.toFixed(2) ?? "3.50"}</td>
                    <td>{fee?.percentFee ?? 1.5}%</td>
                    <td>Agent cash pickup</td>
                  </tr>
                );
              }) || (
                <tr>
                  <td colSpan={6} className="empty-state">
                    Loading rates...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
