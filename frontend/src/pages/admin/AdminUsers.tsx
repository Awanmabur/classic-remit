import { useEffect, useState } from "react";
import { api, ApiError } from "../../api/client";
import { formatDate } from "../../utils/format";
import { useToast } from "../../context/ToastContext";
import { useAuth } from "../../context/AuthContext";

interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: string;
  kycStatus: string;
  isBlocked: boolean;
  createdAt: string;
}

export function AdminUsers() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const { showToast } = useToast();
  const { user: currentUser } = useAuth();

  async function load() {
    const res = await api.get<{ users: AdminUser[] }>("/admin/users");
    setUsers(res.users);
  }

  useEffect(() => {
    load();
  }, []);

  async function toggleBlock(u: AdminUser) {
    try {
      await api.patch(`/admin/users/${u.id}/block`, { isBlocked: !u.isBlocked });
      showToast(u.isBlocked ? "User unblocked." : "User blocked.");
      load();
    } catch (e) {
      showToast(e instanceof ApiError ? e.message : "Could not update user");
    }
  }

  async function verifyKyc(u: AdminUser) {
    try {
      await api.patch(`/admin/users/${u.id}/kyc`, { kycStatus: "VERIFIED" });
      showToast("KYC marked as verified.");
      load();
    } catch (e) {
      showToast(e instanceof ApiError ? e.message : "Could not update KYC status");
    }
  }

  return (
    <div>
      <div className="app-topbar">
        <h1>Users</h1>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>KYC</th>
              <th>Status</th>
              <th>Joined</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.fullName}</td>
                <td>{u.email}</td>
                <td>
                  <span className="badge">{u.role}</span>
                </td>
                <td>
                  <span className={`badge ${u.kycStatus === "VERIFIED" ? "badge-success" : "badge-neutral"}`}>{u.kycStatus}</span>
                </td>
                <td>
                  <span className={`badge ${u.isBlocked ? "badge-danger" : "badge-success"}`}>{u.isBlocked ? "Blocked" : "Active"}</span>
                </td>
                <td>{formatDate(u.createdAt)}</td>
                <td>
                  <div className="gap-8">
                    {u.kycStatus !== "VERIFIED" && (
                      <button className="btn btn-sm btn-outline" onClick={() => verifyKyc(u)}>
                        Verify KYC
                      </button>
                    )}
                    {u.id !== currentUser?.id && (
                      <button className="btn btn-sm btn-danger" onClick={() => toggleBlock(u)}>
                        {u.isBlocked ? "Unblock" : "Block"}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={7} className="empty-state">
                  No users found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
