import { FormEvent, useEffect, useState } from "react";
import { api, ApiError } from "../../api/client";
import { useToast } from "../../context/ToastContext";

interface Rate {
  id: string;
  fromCurrency: string;
  toCurrency: string;
  rate: number;
  marginPercent: number;
}

interface Fee {
  id: string;
  receiveCountry: string;
  fixedFee: number;
  percentFee: number;
  minAmount: number;
  maxAmount: number;
  active: boolean;
}

const RECEIVE_COUNTRIES = ["UG", "KE", "TZ", "RW", "BI", "SS"];
const SEND_CURRENCIES = ["USD", "GBP", "EUR", "CAD", "AED"];
const RECEIVE_CURRENCIES = ["UGX", "KES", "TZS", "RWF", "BIF", "SSP"];

export function AdminPricing() {
  const [rates, setRates] = useState<Rate[]>([]);
  const [fees, setFees] = useState<Fee[]>([]);
  const { showToast } = useToast();

  const [rateForm, setRateForm] = useState({ fromCurrency: "USD", toCurrency: "UGX", rate: 3850, marginPercent: 1.5 });
  const [feeForm, setFeeForm] = useState({ receiveCountry: "UG", fixedFee: 3.5, percentFee: 1.5, minAmount: 10, maxAmount: 5000 });
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const [ratesRes, feesRes] = await Promise.all([
      api.get<{ rates: Rate[] }>("/admin/rates"),
      api.get<{ fees: Fee[] }>("/admin/fees"),
    ]);
    setRates(ratesRes.rates);
    setFees(feesRes.fees);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleRateSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api.put("/admin/rates", rateForm);
      showToast("Exchange rate updated.");
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update rate");
    }
  }

  async function handleFeeSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api.put("/admin/fees", feeForm);
      showToast("Fee configuration updated.");
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update fee");
    }
  }

  return (
    <div>
      <div className="app-topbar">
        <h1>Rates & fees</h1>
      </div>

      {error && <div className="form-error mt-16">{error}</div>}

      <div className="grid-2 mt-16">
        <div className="card">
          <h3>Exchange rates</h3>
          <div className="table-wrap mt-16">
            <table className="data-table">
              <thead>
                <tr>
                  <th>From</th>
                  <th>To</th>
                  <th>Rate</th>
                  <th>Margin</th>
                </tr>
              </thead>
              <tbody>
                {rates.map((r) => (
                  <tr key={r.id}>
                    <td>{r.fromCurrency}</td>
                    <td>{r.toCurrency}</td>
                    <td>{r.rate.toLocaleString()}</td>
                    <td>{r.marginPercent}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <form className="form-grid mt-16" onSubmit={handleRateSubmit}>
            <h3 style={{ fontSize: 16 }}>Update / add rate</h3>
            <div className="grid-2">
              <div className="field">
                <label>From currency</label>
                <select className="select" value={rateForm.fromCurrency} onChange={(e) => setRateForm({ ...rateForm, fromCurrency: e.target.value })}>
                  {SEND_CURRENCIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>To currency</label>
                <select className="select" value={rateForm.toCurrency} onChange={(e) => setRateForm({ ...rateForm, toCurrency: e.target.value })}>
                  {RECEIVE_CURRENCIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid-2">
              <div className="field">
                <label>Rate</label>
                <input className="input" type="number" step="0.01" value={rateForm.rate} onChange={(e) => setRateForm({ ...rateForm, rate: Number(e.target.value) })} />
              </div>
              <div className="field">
                <label>Margin %</label>
                <input className="input" type="number" step="0.1" value={rateForm.marginPercent} onChange={(e) => setRateForm({ ...rateForm, marginPercent: Number(e.target.value) })} />
              </div>
            </div>
            <button className="btn btn-primary" type="submit">
              Save rate
            </button>
          </form>
        </div>

        <div className="card">
          <h3>Fee configuration</h3>
          <div className="table-wrap mt-16">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Country</th>
                  <th>Fixed</th>
                  <th>Percent</th>
                  <th>Min / Max</th>
                </tr>
              </thead>
              <tbody>
                {fees.map((f) => (
                  <tr key={f.id}>
                    <td>{f.receiveCountry}</td>
                    <td>${f.fixedFee.toFixed(2)}</td>
                    <td>{f.percentFee}%</td>
                    <td>
                      {f.minAmount} - {f.maxAmount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <form className="form-grid mt-16" onSubmit={handleFeeSubmit}>
            <h3 style={{ fontSize: 16 }}>Update / add fee</h3>
            <div className="field">
              <label>Receiving country</label>
              <select className="select" value={feeForm.receiveCountry} onChange={(e) => setFeeForm({ ...feeForm, receiveCountry: e.target.value })}>
                {RECEIVE_COUNTRIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="grid-2">
              <div className="field">
                <label>Fixed fee</label>
                <input className="input" type="number" step="0.01" value={feeForm.fixedFee} onChange={(e) => setFeeForm({ ...feeForm, fixedFee: Number(e.target.value) })} />
              </div>
              <div className="field">
                <label>Percent fee</label>
                <input className="input" type="number" step="0.01" value={feeForm.percentFee} onChange={(e) => setFeeForm({ ...feeForm, percentFee: Number(e.target.value) })} />
              </div>
            </div>
            <div className="grid-2">
              <div className="field">
                <label>Min amount</label>
                <input className="input" type="number" value={feeForm.minAmount} onChange={(e) => setFeeForm({ ...feeForm, minAmount: Number(e.target.value) })} />
              </div>
              <div className="field">
                <label>Max amount</label>
                <input className="input" type="number" value={feeForm.maxAmount} onChange={(e) => setFeeForm({ ...feeForm, maxAmount: Number(e.target.value) })} />
              </div>
            </div>
            <button className="btn btn-primary" type="submit">
              Save fee
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
