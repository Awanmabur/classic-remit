import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api, ApiError } from "../../api/client";
import { Transfer } from "../../types";

export function TransferCallback() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<"checking" | "error">("checking");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const orderTrackingId = params.get("OrderTrackingId") || params.get("orderTrackingId");
    const transferId = params.get("transferId");

    async function run() {
      try {
        if (orderTrackingId) {
          const res = await api.get<{ transfer: Transfer }>(
            `/payments/pesapal/callback?OrderTrackingId=${encodeURIComponent(orderTrackingId)}`,
          );
          navigate(`/app/transfer/${res.transfer.id}`, { replace: true });
          return;
        }
        if (transferId) {
          navigate(`/app/transfer/${transferId}`, { replace: true });
          return;
        }
        setStatus("error");
        setError("Missing payment reference in callback URL");
      } catch (e) {
        setStatus("error");
        setError(e instanceof ApiError ? e.message : "Could not confirm payment status");
      }
    }

    run();
  }, [params, navigate]);

  return (
    <div className="auth-wrap">
      <div className="auth-card text-center">
        {status === "checking" ? (
          <p className="muted">Confirming your payment with Pesapal...</p>
        ) : (
          <div className="form-error">{error}</div>
        )}
      </div>
    </div>
  );
}
