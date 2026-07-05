import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api, ApiError } from "../../api/client";
import { Transfer } from "../../types";
import { formatMoney } from "../../utils/format";

export function MockCheckout() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const transferId = params.get("transferId") || "";
  const [transfer, setTransfer] = useState<Transfer | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!transferId) return;
    api.get<{ transfer: Transfer }>(`/transfers/${transferId}`).then((res) => setTransfer(res.transfer));
  }, [transferId]);

  async function confirm(outcome: "success" | "failure") {
    setProcessing(true);
    setError(null);
    try {
      await api.post(`/payments/mock/${transferId}/confirm`, { outcome });
      navigate(`/app/transfer/${transferId}`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not update payment status");
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card" style={{ width: "min(480px, 100%)" }}>
        <div className="badge badge-warning mt-8">Mock checkout</div>
        <h3 className="mt-16">Simulated Pesapal payment</h3>
        <p className="muted mt-8">
          No Pesapal sandbox credentials are configured on this server, so checkout is simulated here. Configure
          PESAPAL_CONSUMER_KEY / PESAPAL_CONSUMER_SECRET in the backend .env to use the real Pesapal checkout.
        </p>

        {transfer && (
          <div className="summary-box mt-16">
            <div className="summary-line">
              <span>Reference</span>
              <strong>{transfer.reference}</strong>
            </div>
            <div className="summary-line summary-total">
              <span>Amount to pay</span>
              <strong>{formatMoney(transfer.totalToPay, transfer.sendCurrency)}</strong>
            </div>
          </div>
        )}

        {error && <div className="form-error mt-16">{error}</div>}

        <div className="form-grid mt-16">
          <button className="btn btn-primary btn-block" disabled={processing} onClick={() => confirm("success")}>
            {processing ? "Processing..." : "Simulate successful payment"}
          </button>
          <button className="btn btn-outline btn-block" disabled={processing} onClick={() => confirm("failure")}>
            Simulate failed payment
          </button>
        </div>
      </div>
    </div>
  );
}
