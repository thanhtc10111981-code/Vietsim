"use client";

import React, { useState, useEffect } from "react";
import { 
  BookOpen, Terminal, Settings, Layers, 
  Database, Users, Shield, Server
} from "lucide-react";

import ManualGeneral from "./manual/ManualGeneral";
import ManualRoles from "./manual/ManualRoles";
import ManualDeployment from "./manual/ManualDeployment";
import ManualApiDocs from "./manual/ManualApiDocs";

export default function ManualView() {
  const [activeSubTab, setActiveSubTab] = useState<"general" | "roles" | "deployment" | "api-docs">("general");

  // States & handlers for protected Next.js zip download
  const [isPassModalOpen, setIsPassModalOpen] = useState(false);
  const [downloadPassword, setDownloadPassword] = useState("");
  const [downloadPassError, setDownloadPassError] = useState("");
  const [isVerifyingPass, setIsVerifyingPass] = useState(false);

  // Exporting SQL state
  const [isExportingSql, setIsExportingSql] = useState(false);
  const [exportSqlError, setExportSqlError] = useState<string | null>(null);
  const [sqlBackupText, setSqlBackupText] = useState<string | null>(null);

  // DB Connection Info state
  const [dbInfo, setDbInfo] = useState<any>({
    SQL_HOST: "127.0.0.1",
    SQL_USER: "postgres",
    SQL_DB_NAME: "postgres",
    SQL_PORT: "5432"
  });

  // Advanced configurations & API Keys states loaded from secrets_config.json
  const [secrets, setSecrets] = useState<any>({
    vietqr_enabled: true,
    vietqr_bank: "Techcombank",
    vietqr_account: "0912903903",
    vietqr_owner: "CONG TY CỔ PHẦN ĐẠI LÝ SIM VIET NAM",
    momo_enabled: true,
    momo_phone: "0988.888.888",
    momo_owner: "NGUYEN VAN ADMIN",
    vnpay_enabled: true,
    vnpay_terminal_id: "VNPAY001",
    vnpay_secret_key: "SEC_ABC123XYZ",
    api_partner_sync_stock_url: "https://api.partner.telecom/v3/stock/sync",
    api_partner_sync_stock_key: "PARTNER_STOCK_KEY_XYZ_999",
    api_partner_activation_url: "https://api.carrier-connect.net/v2/sim/kit-connect",
    api_partner_activation_key: "CARRIER_JWT_SECRET_8888",
    api_payment_webhook_momo_url: "https://kho-sim.vn/api/webhook/payments/momo",
    api_payment_webhook_vnpay_url: "https://kho-sim.vn/api/webhook/payments/vnpay",
    api_payment_webhook_vietqr_url: "https://kho-sim.vn/api/webhook/payments/vietqr",
    sync_schedule_enabled: true,
    sync_schedule_period: "daily",
    sync_schedule_hour: "02",
    sync_last_run: null,
    sync_scraper_target: "https://simthanglong.vn/sim-gia-re",
    sync_scraper_sim_count: "25",
    gemini_api_key: ""
  });

  // Load backend configs on mount
  useEffect(() => {
    fetch("/api/secrets")
      .then((res) => res.json())
      .then((data) => {
        if (data && !data.error) {
          setSecrets(data);
        }
      })
      .catch((err) => console.error("Error reading backend system secrets:", err));

    fetch("/api/admin/db-info")
      .then((res) => res.json())
      .then((data) => {
        if (data && !data.error) {
          setDbInfo(data);
        }
      })
      .catch((err) => console.error("Error fetching db config specs:", err));
  }, []);

  const handleZipDownloadInitiated = (e: React.MouseEvent) => {
    e.preventDefault();
    setDownloadPassword("");
    setDownloadPassError("");
    setIsPassModalOpen(true);
  };

  const handleVerifyPasswordAndDownload = async () => {
    if (!downloadPassword) {
      setDownloadPassError("Vui lòng nhập mật khẩu!");
      return;
    }
    setIsVerifyingPass(true);
    setDownloadPassError("");
    try {
      const response = await fetch("/api/verify-download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: downloadPassword }),
      });
      const data = await response.json();
      if (response.ok && data.success && data.token) {
        setIsPassModalOpen(false);
        const a = document.createElement("a");
        a.href = `/api/download-nextjs-zip?token=${encodeURIComponent(data.token)}`;
        a.download = "nextjs_source_code.zip";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } else {
        setDownloadPassError(data.error || "Mật khẩu không chính xác. Vui lòng kiểm tra lại!");
      }
    } catch (err) {
      setDownloadPassError("Gặp lỗi khi kết nối máy chủ để kiểm tra bảo mật.");
    } finally {
      setIsVerifyingPass(false);
    }
  };

  const handleDownloadSql = async (e: React.MouseEvent) => {
    e.preventDefault();
    setIsExportingSql(true);
    setExportSqlError(null);
    try {
      const response = await fetch("/api/admin/export-sql-backup");
      if (!response.ok) {
        throw new Error(`Server returned status: ${response.status}`);
      }
      const text = await response.text();
      setSqlBackupText(text);

      const blob = new Blob([text], { type: "application/sql" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "vietsim_backup.sql";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error("SQL download failed:", err);
      setExportSqlError("Không thể tải file tự động do chính sách bảo mật sandbox của iFrame AI Studio. Bạn hoàn toàn có thể nhấn nút xem và sao chép trực tiếp nội dung SQL bên dưới!");
    } finally {
      setIsExportingSql(false);
    }
  };



  // Helper exporter utility passed down to child components
  const triggerManualDownload = (filename: string, contentTitle: string, extraContentHtml: string) => {
    const docHtmlContent = `<!DOCTYPE html>
<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head>
  <meta charset="utf-8">
  <title>${contentTitle}</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333333; padding: 25px; }
    h1 { color: #003366; font-size: 20pt; font-weight: bold; border-bottom: 2px solid #003366; padding-bottom: 6px; margin-top: 25px; }
    h2 { color: #002244; font-size: 15pt; font-weight: bold; margin-top: 20px; border-bottom: 1px solid #dddddd; padding-bottom: 4px; }
    h3 { color: #1e3a8a; font-size: 12pt; font-weight: bold; margin-top: 15px; }
    p { margin: 8px 0; font-size: 11pt; text-align: justify; }
    ul, ol { margin: 8px 0; padding-left: 20px; }
    li { margin-bottom: 7px; font-size: 11pt; text-align: justify; }
    code { font-family: 'Courier New', monospace; background-color: #f4f4f4; padding: 2px 5px; border-radius: 3px; font-size: 10pt; color: #c7254e; }
    pre { font-family: 'Courier New', monospace; background-color: #f8f9fa; padding: 12px; border: 1px solid #e1e4e6; border-radius: 6px; overflow-x: auto; font-size: 10pt; color: #333333; display: block; margin: 10px 0; }
    .header-box { background-color: #003366; color: #ffffff; padding: 20px; border-radius: 6px; margin-bottom: 25px; }
    .header-box h1 { color: #ffffff; border: none; margin: 0; padding: 0; font-size: 24pt; }
    .role-section { background-color: #f8fafc; border-left: 4px solid #0284c7; padding: 15px; margin-bottom: 15px; border-radius: 4px; }
    .role-title { font-weight: bold; color: #0369a1; font-size: 12pt; margin-bottom: 5px; }
    table { width: 100%; border-collapse: collapse; margin-top: 15px; margin-bottom: 15px; }
    th, td { border: 1px solid #dddddd; text-align: left; padding: 8px; font-size: 10pt; }
    th { background-color: #f2f2f2; font-weight: bold; color: #003366; }
  </style>
</head>
<body>
  <div class="header-box">
    <h1>${contentTitle}</h1>
    <p style="color: #ffffff; font-size: 10pt; margin-top: 5px;">Hệ Thống Phân Phối Số Đẹp Độc Quyền Vietsim Telecom</p>
  </div>
  ${extraContentHtml}
</body>
</html>`;

    const blob = new Blob(["\ufeff" + docHtmlContent], { type: "application/msword" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden animate-fadeIn" id="manual-view-container">
      {/* Visual Header */}
      <div className="bg-[#003366] text-white p-6 sm:p-8 relative">
        <div className="absolute top-4 right-4 bg-amber-500 text-[#003366] font-bold text-[10px] sm:text-xs px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm uppercase tracking-wider">
          <Shield className="w-3.5 h-3.5" /> Quyền Quản trị Admin
        </div>
        <div className="flex items-center gap-3 mb-2">
          <BookOpen className="w-8 h-8 text-[#FFD700] shrink-0" />
          <h2 className="text-xl sm:text-2xl font-sans font-black tracking-tight flex items-center gap-2">
            HƯỚNG DẪN SỬ DỤNG <span className="text-[#FFD700]">&</span> TRIỂN KHAI HỆ THỐNG
          </h2>
        </div>
        <p className="text-blue-100/90 text-xs sm:text-sm max-w-3xl leading-relaxed">
          Tài liệu kỹ thuật nội bộ dành riêng cho Admin để hướng dẫn khách hàng, quản trị chiết khấu đại lý, cấu hình đồng bộ hoặc đóng gói dữ liệu và mã nguồn để triển khai trong trung tâm dữ liệu tư nhân (Private Datacenter) của công ty.
        </p>

        {/* Interior Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mt-6 -mb-2">
          <button
            onClick={() => setActiveSubTab("general")}
            className={`px-4 py-2 rounded-t-lg font-semibold text-xs transition-all flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === "general" 
                ? "bg-white text-[#003366] shadow-sm font-bold" 
                : "bg-[#002244]/60 text-slate-200 hover:bg-[#002244]/80"
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-amber-500" /> 1. Tổng Quan & Công Nghệ Trọng Tâm
          </button>
          <button
            onClick={() => setActiveSubTab("roles")}
            className={`px-4 py-2 rounded-t-lg font-semibold text-xs transition-all flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === "roles" 
                ? "bg-white text-[#003366] shadow-sm font-bold" 
                : "bg-[#002244]/60 text-slate-200 hover:bg-[#002244]/80"
            }`}
          >
            <Users className="w-3.5 h-3.5 text-emerald-500" /> 2. Hướng Dẫn Chi Tiết Theo Đối Tượng
          </button>
          <button
            onClick={() => setActiveSubTab("deployment")}
            className={`px-4 py-2 rounded-t-lg font-semibold text-xs transition-all flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === "deployment" 
                ? "bg-white text-[#003366] shadow-sm font-bold" 
                : "bg-[#002244]/60 text-slate-200 hover:bg-[#002244]/80"
            }`}
          >
            <Server className="w-3.5 h-3.5 text-sky-500" /> 3. Triển Khai Trong DC Công Ty
          </button>
          <button
            onClick={() => setActiveSubTab("api-docs")}
            className={`px-4 py-2 rounded-t-lg font-semibold text-xs transition-all flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === "api-docs" 
                ? "bg-white text-[#003366] shadow-sm font-bold" 
                : "bg-[#002244]/60 text-slate-200 hover:bg-[#002244]/80"
            }`}
          >
            <Terminal className="w-3.5 h-3.5 text-indigo-400" /> 4. API Tích Hợp Đối Tác
          </button>
        </div>
      </div>

      {/* Main Tab Area */}
      <div className="p-6 sm:p-8 min-h-[400px]">
        {activeSubTab === "general" && <ManualGeneral />}

        {activeSubTab === "roles" && (
          <ManualRoles triggerManualDownload={triggerManualDownload} />
        )}

        {activeSubTab === "deployment" && (
          <ManualDeployment 
            handleZipDownloadInitiated={handleZipDownloadInitiated}
            dbInfo={dbInfo}
            isExportingSql={isExportingSql}
            exportSqlError={exportSqlError}
            handleDownloadSql={handleDownloadSql}
            sqlBackupText={sqlBackupText}
            triggerManualDownload={triggerManualDownload}
          />
        )}

        {activeSubTab === "api-docs" && (
          <ManualApiDocs 
            secrets={secrets}
            triggerManualDownload={triggerManualDownload}
          />
        )}
      </div>

      {/* PASSWORD PROTECTION MODAL FOR NEXTJS ZIP DOWNLOAD */}
      {isPassModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl max-w-sm w-full overflow-hidden animate-scaleIn">
            <div className="bg-gradient-to-br from-[#003366] to-[#001f3f] text-white p-6 relative">
              <button
                onClick={() => setIsPassModalOpen(false)}
                className="absolute top-4 right-4 text-blue-200 hover:text-white transition-colors cursor-pointer text-sm font-bold bg-white/10 w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/20"
              >
                ✕
              </button>
              <div className="space-y-1">
                <span className="bg-[#FFD700] text-[#003366] font-bold text-[9px] px-2 py-0.5 rounded-full uppercase tracking-wider">Xác Thực Quản Trị</span>
                <h3 className="font-sans font-black text-base text-slate-100 flex items-center gap-2 mt-1">
                  🔑 Yêu Cầu Mật Khẩu
                </h3>
                <p className="text-xs text-blue-200">
                  Vui lòng cung cấp mật khẩu quản trị để tải xuống mã nguồn VietSim Next.js 15.
                </p>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">Mật khẩu bảo mật:</label>
                <div className="relative">
                  <input
                    type="password"
                    placeholder="Nhập mật khẩu..."
                    value={downloadPassword}
                    onChange={(e) => {
                      setDownloadPassword(e.target.value);
                      if (downloadPassError) setDownloadPassError("");
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        handleVerifyPasswordAndDownload();
                      }
                    }}
                    className="w-full pl-3 pr-10 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#003366]/20 focus:border-[#003366] font-sans text-sm text-slate-800 tracking-wider"
                    autoFocus
                  />
                  <div className="absolute inset-y-0 right-3 flex items-center">
                    <Shield className="w-5 h-5 text-slate-300" />
                  </div>
                </div>
                {downloadPassError && (
                  <p className="text-[11px] text-rose-600 font-bold bg-rose-50 p-2.5 rounded-lg border border-rose-100 animate-pulse">
                    ⚠️ {downloadPassError}
                  </p>
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsPassModalOpen(false)}
                  disabled={isVerifyingPass}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 font-bold text-xs py-3.5 rounded-xl transition-all text-center cursor-pointer"
                >
                  HỦY BỎ
                </button>
                <button
                  type="button"
                  onClick={handleVerifyPasswordAndDownload}
                  disabled={isVerifyingPass}
                  className="flex-1 bg-[#003366] hover:bg-[#002244] disabled:bg-slate-400 text-white font-extrabold text-xs py-3.5 rounded-xl transition-all text-center cursor-pointer shadow-md shadow-[#003366]/10 flex items-center justify-center gap-1.5"
                >
                  {isVerifyingPass ? (
                    <>
                      <Shield className="w-4 h-4 animate-spin" />
                      ĐANG XÁC MINH...
                    </>
                  ) : (
                    <>
                      <Server className="w-4 h-4" />
                      XÁC NHẬN
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer bar indicator */}
      <div className="bg-slate-50 px-6 py-4 border-t border-slate-100 flex flex-wrap gap-2 items-center justify-between text-slate-500 text-xs">
        <div className="flex items-center gap-1.5">
          <Shield className="w-4 h-4 text-emerald-500" />
          <span>Tài liệu nội bộ đã xác thực kỹ thuật và sẵn sàng phục vụ xuất bản.</span>
        </div>
        <span className="font-mono text-[10px]">Version: 1.2.6-stable</span>
      </div>
    </div>
  );
}
