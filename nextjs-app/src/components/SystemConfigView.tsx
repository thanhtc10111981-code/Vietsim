"use client";

import React, { useState, useEffect } from "react";
import { 
  Database, RefreshCw, Send, Trash2, Plus, Sliders, CheckCircle, 
  Clock, FileText, ChevronRight, UserCheck, Truck, ShieldAlert,
  HelpCircle, Settings, Mail, Smartphone, Key, Cpu, Layers, Lock, 
  Unlock, Wifi, Check, AlertCircle, ToggleLeft, ToggleRight, Sparkles
} from "lucide-react";

interface CarrierSim {
  id: string;
  number: string;
  carrier: string;
  price: number;
  status: string;
  assigned_package_id: string | null;
  subscriber_name: string | null;
  subscriber_phone: string | null;
  subscriber_id_card: string | null;
  subscriber_address: string | null;
  updated_at: string | null;
}

interface CarrierPackage {
  id: string;
  name: string;
  monthly_fee: number;
  carrier: string;
  details: string;
}

interface CarrierLog {
  id: string;
  order_id: string | null;
  sim_number: string | null;
  action: string;
  status: string;
  details: string;
  created_at: string;
}

interface Order {
  id: string;
  simNumber: string;
  carrier: string;
  price: number;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  status: string;
  paymentStatus: string;
  createdAt: string;
  carrierStatus: string;
  carrierLogs: string | null;
  carrierSubscriberInfo: string | null;
}

export default function SystemConfigView() {
  const [activeTab, setActiveTab] = useState<"apis" | "payments" | "scraper" | "scheduler" | "sandbox">("apis");

  // === SECRETS & KEYS STATE ===
  const [secrets, setSecrets] = useState<any>({
    vietqr_enabled: true,
    vietqr_bank: "MB BANK",
    vietqr_account: "1903.8888.8888",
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
    gemini_api_key: "",
    enable_auto_activation: true,
    sandbox_simulate_activation_failure: false
  });

  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState("");
  const [saveError, setSaveError] = useState("");

  // === GEMINI API TEST STATE ===
  const [isTestingGemini, setIsTestingGemini] = useState(false);
  const [geminiTestResult, setGeminiTestResult] = useState<{ success: boolean; message: string } | null>(null);

  // === CARRIER INTEGRATIONS STATE ===
  const [integrations, setIntegrations] = useState<any[]>([]);
  const [selectedIntegration, setSelectedIntegration] = useState<any | null>(null);
  
  // Integration editing state
  const [editId, setEditId] = useState("");
  const [editName, setEditName] = useState("");
  const [editMode, setEditMode] = useState("simulated");
  const [editSyncUrl, setEditSyncUrl] = useState("");
  const [editSyncMethod, setEditSyncMethod] = useState("GET");
  const [editSyncHeaders, setEditSyncHeaders] = useState("{}");
  const [editSyncMapping, setEditSyncMapping] = useState("{}");
  const [editActivateUrl, setEditActivateUrl] = useState("");
  const [editActivateMethod, setEditActivateMethod] = useState("POST");
  const [editActivateHeaders, setEditActivateHeaders] = useState("{}");
  const [editWebhookSecret, setEditWebhookSecret] = useState("");
  const [editStatus, setEditStatus] = useState("active");

  // === SANDBOX STATE ===
  const [carrierSims, setCarrierSims] = useState<CarrierSim[]>([]);
  const [packages, setPackages] = useState<CarrierPackage[]>([]);
  const [logs, setLogs] = useState<CarrierLog[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  
  const [newSimNumber, setNewSimNumber] = useState("");
  const [newSimCarrier, setNewSimCarrier] = useState("Viettel");
  const [newSimPrice, setNewSimPrice] = useState("150000");
  const [newSimPackage, setNewSimPackage] = useState("");
  
  const [loadingSandbox, setLoadingSandbox] = useState(false);
  const [sandboxMessage, setSandboxMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // Load configuration on mount
  useEffect(() => {
    loadSecrets();
    loadIntegrations();
    loadSandboxData();
  }, []);

  const loadSecrets = async () => {
    try {
      const res = await fetch("/api/secrets").then(r => r.json());
      if (res && !res.error) {
        setSecrets(res);
      }
    } catch (err) {
      console.error("Lỗi đọc cấu hình bảo mật:", err);
    }
  };

  const loadIntegrations = async () => {
    try {
      const res = await fetch("/api/carrier/integrations").then(r => r.json());
      if (res && res.integrations) {
        setIntegrations(res.integrations);
        if (res.integrations.length > 0 && !selectedIntegration) {
          selectIntegrationData(res.integrations[0]);
        }
      }
    } catch (err) {
      console.error("Lỗi đọc tích hợp nhà mạng:", err);
    }
  };

  const selectIntegrationData = (integ: any) => {
    setSelectedIntegration(integ);
    setEditId(integ.id);
    setEditName(integ.name);
    setEditMode(integ.mode || "simulated");
    setEditSyncUrl(integ.sync_url || "");
    setEditSyncMethod(integ.sync_method || "GET");
    setEditSyncHeaders(integ.sync_headers || "{}");
    setEditSyncMapping(integ.sync_mapping || "{}");
    setEditActivateUrl(integ.activate_url || "");
    setEditActivateMethod(integ.activate_method || "POST");
    setEditActivateHeaders(integ.activate_headers || "{}");
    setEditWebhookSecret(integ.webhook_secret || "");
    setEditStatus(integ.status || "active");
  };

  const loadSandboxData = async () => {
    setLoadingSandbox(true);
    try {
      const [simsRes, pkgsRes, logsRes, ordersRes] = await Promise.all([
        fetch("/api/carrier/sims").then(r => r.json()),
        fetch("/api/carrier/packages").then(r => r.json()),
        fetch("/api/carrier/logs").then(r => r.json()),
        fetch("/api/orders").then(r => r.json())
      ]);

      if (simsRes.success) setCarrierSims(simsRes.sims);
      if (pkgsRes.success) setPackages(pkgsRes.packages);
      if (logsRes.success) setLogs(logsRes.logs);
      if (Array.isArray(ordersRes)) {
        setOrders(ordersRes.filter((o: any) => o.status === "Đang xử lý" || o.carrierStatus === "pending_activation"));
      }
    } catch (err) {
      console.error("Lỗi tải dữ liệu sandbox:", err);
    } finally {
      setLoadingSandbox(false);
    }
  };

  // Save configurations
  const handleSaveSecrets = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSaving(true);
    setSaveSuccess("");
    setSaveError("");
    try {
      const res = await fetch("/api/secrets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(secrets)
      });
      if (res.ok) {
        const data = await res.json();
        setSecrets(data.secrets);
        setSaveSuccess("Đã cập nhật cấu hình hệ thống thành công!");
        setTimeout(() => setSaveSuccess(""), 4000);
      } else {
        const data = await res.json();
        setSaveError(data.error || "Gặp lỗi khi lưu cấu hình.");
      }
    } catch (err: any) {
      setSaveError("Lỗi kết nối: " + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestGemini = async () => {
    if (!secrets.gemini_api_key) {
      setGeminiTestResult({ success: false, message: "Vui lòng nhập API Key trước khi kiểm tra!" });
      return;
    }
    setIsTestingGemini(true);
    setGeminiTestResult(null);
    try {
      const response = await fetch("/api/secrets/test-gemini", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gemini_api_key: secrets.gemini_api_key }),
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setGeminiTestResult({ success: true, message: data.message });
      } else {
        setGeminiTestResult({ success: false, message: data.error || "Kiểm tra thất bại. Vui lòng kiểm tra lại API Key." });
      }
    } catch (err: any) {
      setGeminiTestResult({ success: false, message: "Lỗi kết nối: " + err.message });
    } finally {
      setIsTestingGemini(false);
    }
  };

  // Save integration config
  const handleSaveIntegration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editId || !editName) {
      setSaveError("Vui lòng nhập đầy đủ Mã và Tên nhà mạng.");
      return;
    }
    setIsSaving(true);
    setSaveSuccess("");
    setSaveError("");
    try {
      const payload = {
        id: editId,
        name: editName,
        mode: editMode,
        syncUrl: editSyncUrl,
        syncMethod: editSyncMethod,
        syncHeaders: editSyncHeaders,
        syncMapping: editSyncMapping,
        activateUrl: editActivateUrl,
        activateMethod: editActivateMethod,
        activateHeaders: editActivateHeaders,
        webhookSecret: editWebhookSecret,
        status: editStatus
      };

      const res = await fetch("/api/carrier/integrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSaveSuccess("Đã lưu cấu hình tích hợp nhà mạng thành công!");
        loadIntegrations();
        setTimeout(() => setSaveSuccess(""), 4000);
      } else {
        setSaveError(data.error || "Gặp lỗi khi lưu tích hợp.");
      }
    } catch (err: any) {
      setSaveError("Lỗi kết nối: " + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  // Add simulated SIM
  const handleAddSimToCarrier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSimNumber || !newSimPrice) {
      setSandboxMessage({ text: "Vui lòng nhập đầy đủ Số SIM và Giá", type: "error" });
      return;
    }
    try {
      const res = await fetch("/api/carrier/sims/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          number: newSimNumber,
          carrier: newSimCarrier,
          price: parseFloat(newSimPrice),
          assignedPackageId: newSimPackage || null
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSandboxMessage({ text: `Đã thêm thành công số ${newSimNumber} vào kho nhà mạng!`, type: "success" });
        setNewSimNumber("");
        loadSandboxData();
      } else {
        setSandboxMessage({ text: data.error || "Không thể thêm số SIM.", type: "error" });
      }
    } catch (err: any) {
      setSandboxMessage({ text: err.message, type: "error" });
    }
  };

  // Delete simulated SIM
  const handleDeleteCarrierSim = async (number: string) => {
    if (!window.confirm(`Xoá số SIM ${number} khỏi kho nhà mạng giả lập?`)) return;
    try {
      const res = await fetch("/api/carrier/sims/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ number })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSandboxMessage({ text: `Đã xoá SIM ${number} khỏi kho nhà mạng.`, type: "success" });
        loadSandboxData();
      } else {
        setSandboxMessage({ text: data.error || "Lỗi xoá SIM.", type: "error" });
      }
    } catch (err: any) {
      setSandboxMessage({ text: err.message, type: "error" });
    }
  };

  // Manual activate order step
  const handleManualActivateStep = async (orderId: string, nextStep: string, status: "SUCCESS" | "FAILED", details: string) => {
    try {
      const res = await fetch("/api/carrier/orders/manual-step", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, step: nextStep, status, details })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSandboxMessage({ text: `Cập nhật bước ${nextStep} thành công!`, type: "success" });
        loadSandboxData();
      } else {
        setSandboxMessage({ text: data.error || "Không thể cập nhật.", type: "error" });
      }
    } catch (err: any) {
      setSandboxMessage({ text: err.message, type: "error" });
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn" id="system-config-root">
      
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-100 pb-5">
        <div>
          <span className="text-[#003366] font-mono text-[10px] uppercase font-bold tracking-widest block mb-1">
            HỆ THỐNG QUẢN TRỊ TRUNG ƯƠNG
          </span>
          <h2 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight font-sans flex items-center gap-2">
            <Settings className="w-6 h-6 text-[#003366]" /> Cấu hình &amp; Bảo trì Hệ thống
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl leading-relaxed mt-1">
            Quy hoạch toàn bộ tham số kỹ thuật, cấu hình API nhà mạng kết nối trực tiếp, cổng thanh toán trung gian, bộ lập lịch đồng bộ tự động và Sandbox mô phỏng nhà mạng.
          </p>
        </div>

        <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 flex items-center gap-2.5 font-mono text-xs text-slate-650">
          <Database className="w-5 h-5 text-[#003366]" />
          <div className="leading-tight">
            <span className="text-[9px] text-slate-400 block uppercase">Cấu hình bảo mật:</span>
            <strong className="text-slate-700 font-bold block text-xs">secrets_config.json Active</strong>
          </div>
        </div>
      </div>

      {/* Tabs Menu */}
      <div className="flex border-b border-slate-200 gap-1 overflow-x-auto pb-1" id="config-tabs">
        <button
          onClick={() => setActiveTab("apis")}
          className={`px-4 py-3 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === "apis" 
              ? "bg-[#003366] text-white shadow font-bold" 
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          <Cpu className="w-4 h-4 text-emerald-400" /> Tích hợp API Nhà mạng
        </button>

        <button
          onClick={() => setActiveTab("payments")}
          className={`px-4 py-3 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === "payments" 
              ? "bg-[#003366] text-white shadow font-bold" 
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          <Key className="w-4 h-4 text-[#FFD700]" /> Cổng Thanh toán &amp; AI
        </button>

        <button
          onClick={() => setActiveTab("scraper")}
          className={`px-4 py-3 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === "scraper" 
              ? "bg-[#003366] text-white shadow font-bold" 
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          <Sliders className="w-4 h-4 text-sky-400" /> Cấu hình Scraper
        </button>

        <button
          onClick={() => setActiveTab("scheduler")}
          className={`px-4 py-3 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === "scheduler" 
              ? "bg-[#003366] text-white shadow font-bold" 
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          <Clock className="w-4 h-4 text-pink-500" /> Lập lịch Tự động
        </button>

        <button
          onClick={() => setActiveTab("sandbox")}
          className={`px-4 py-3 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === "sandbox" 
              ? "bg-[#003366] text-white shadow font-bold" 
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          <Layers className="w-4 h-4 text-indigo-400" /> Giả lập Nhà mạng Sandbox
        </button>
      </div>

      {/* Messages */}
      {saveSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center gap-2 animate-fadeIn">
          <CheckCircle className="w-4.5 h-4.5 text-emerald-500 shrink-0" />
          {saveSuccess}
        </div>
      )}

      {saveError && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs font-bold flex items-center gap-2 animate-fadeIn">
          <ShieldAlert className="w-4.5 h-4.5 text-rose-500 shrink-0" />
          {saveError}
        </div>
      )}

      {/* Tabs Panels */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6" id="config-panels">
        
        {/* ==================== TAB 1: INTEGRATION APIs ==================== */}
        {activeTab === "apis" && (
          <div className="space-y-6">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-extrabold text-slate-800 text-sm font-sans">
                  Quản lý Tích hợp API và Tham số Đấu nối
                </h3>
                <p className="text-[11px] text-slate-500">
                  Cấu hình kết nối trực tiếp với cổng API đấu nối SIM và đồng bộ danh mục của từng nhà mạng viễn thông.
                </p>
              </div>
            </div>

            {/* Global parameters for buying activation */}
            <div className="bg-slate-50/70 border border-slate-150 rounded-2xl p-5 space-y-4">
              <h4 className="font-bold text-xs text-slate-700 uppercase tracking-wide flex items-center gap-2">
                <Settings className="w-4 h-4 text-[#003366]" /> Tham số Mua hàng &amp; Đấu nối SIM
              </h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="bg-white p-4 border border-slate-200 rounded-xl flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="enable_auto_activation"
                    checked={secrets.enable_auto_activation !== false}
                    onChange={(e) => {
                      setSecrets({ ...secrets, enable_auto_activation: e.target.checked });
                    }}
                    className="w-4 h-4 mt-1 accent-[#003366] cursor-pointer"
                  />
                  <div className="space-y-1">
                    <label htmlFor="enable_auto_activation" className="block text-xs font-bold text-slate-700 cursor-pointer">
                      Tự động gọi API đấu nối &amp; Đăng ký thông tin chính chủ
                    </label>
                    <span className="block text-[10px] text-slate-400 leading-normal">
                      Khi khách hàng thanh toán thành công, hệ thống sẽ gọi ngay lập tức API đấu nối thuê bao sang nhà mạng tương ứng (mô phỏng hoặc thực tế). Nếu tắt, đơn hàng sẽ chờ duyệt thủ công.
                    </span>
                  </div>
                </div>

                <div className="bg-white p-4 border border-slate-200 rounded-xl flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="sandbox_simulate_activation_failure"
                    checked={secrets.sandbox_simulate_activation_failure === true}
                    onChange={(e) => {
                      setSecrets({ ...secrets, sandbox_simulate_activation_failure: e.target.checked });
                    }}
                    className="w-4 h-4 mt-1 accent-rose-600 cursor-pointer"
                  />
                  <div className="space-y-1">
                    <label htmlFor="sandbox_simulate_activation_failure" className="block text-xs font-bold text-rose-700 cursor-pointer">
                      Giả lập kết nối API lỗi / Không kết nối được nhà mạng
                    </label>
                    <span className="block text-[10px] text-slate-400 leading-normal">
                      Sử dụng cho kiểm thử. Khi bật, việc gọi API đấu nối sẽ bị gián đoạn và thông báo lỗi: "Hiện không kết nối được tới nhà mạng để đấu nối sim, quý khách vui lòng thử lại sau."
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={handleSaveSecrets}
                  disabled={isSaving}
                  className="bg-[#003366] hover:bg-[#002244] disabled:opacity-50 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all cursor-pointer shadow-sm flex items-center gap-1.5"
                >
                  {isSaving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  Lưu tham số đấu nối
                </button>
              </div>
            </div>

            {/* Carrier Configurations Editor list */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Left Column: Carriers Integrations List */}
              <div className="space-y-3">
                <span className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">Danh sách nhà mạng</span>
                <div className="space-y-2 max-h-[450px] overflow-y-auto pr-1">
                  {integrations.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => selectIntegrationData(item)}
                      className={`w-full text-left p-4 rounded-xl border transition-all flex items-center justify-between cursor-pointer ${
                        selectedIntegration?.id === item.id 
                          ? "bg-[#003366]/5 border-[#003366] shadow-sm" 
                          : "bg-white border-slate-200 hover:border-slate-350"
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <strong className="text-slate-800 text-xs font-bold">{item.name}</strong>
                          <span className="text-[9px] font-mono text-slate-400">({item.id})</span>
                        </div>
                        <span className="block text-[10px] text-slate-400">Chế độ: <strong className="text-slate-600 font-mono">{item.mode}</strong></span>
                      </div>
                      <ChevronRight className={`w-4 h-4 text-slate-400 transition-transform ${selectedIntegration?.id === item.id ? "translate-x-1 text-[#003366]" : ""}`} />
                    </button>
                  ))}
                </div>
              </div>

              {/* Right Column: Editing Form */}
              <div className="lg:col-span-2 bg-slate-50/50 border border-slate-200 rounded-2xl p-5">
                <form onSubmit={handleSaveIntegration} className="space-y-4">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-2 mb-2">
                    <span className="text-xs font-bold text-slate-700 uppercase font-sans flex items-center gap-1.5">
                      <Sliders className="w-4 h-4 text-[#003366]" /> Chi tiết Cấu hình API: {editName || "Chưa chọn"}
                    </span>
                    <span className={`px-2 py-0.5 text-[9px] font-bold rounded-full uppercase ${editStatus === "active" ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-800"}`}>
                      {editStatus === "active" ? "Kích hoạt" : "Bảo trì"}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Mã nhà mạng (ID):</label>
                      <input
                        type="text"
                        value={editId}
                        onChange={(e) => setEditId(e.target.value.toLowerCase())}
                        disabled={selectedIntegration !== null}
                        className="w-full bg-slate-100 border border-slate-250 text-slate-500 rounded-xl px-3 py-2 text-xs font-mono outline-none cursor-not-allowed"
                        placeholder="viettel, vinaphone..."
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Tên hiển thị:</label>
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#003366]"
                        placeholder="Ví dụ: Viettel Telecom"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Chế độ vận hành (Mode):</label>
                      <select
                        value={editMode}
                        onChange={(e) => setEditMode(e.target.value)}
                        className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#003366]"
                      >
                        <option value="simulated">Mô phỏng Sandbox</option>
                        <option value="partner">API Đối tác Thực tế</option>
                      </select>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-3 space-y-3">
                    <span className="block text-[10px] font-bold text-[#003366] uppercase tracking-wider">API Lấy kho số (Inbound Sync)</span>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Địa chỉ API đồng bộ:</label>
                        <input
                          type="text"
                          value={editSyncUrl}
                          onChange={(e) => setEditSyncUrl(e.target.value)}
                          className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs font-mono outline-none focus:border-[#003366]"
                          placeholder="https://api.nhamang.com/sims"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Method:</label>
                        <select
                          value={editSyncMethod}
                          onChange={(e) => setEditSyncMethod(e.target.value)}
                          className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#003366]"
                        >
                          <option value="GET">GET</option>
                          <option value="POST">POST</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-3 space-y-3">
                    <span className="block text-[10px] font-bold text-[#003366] uppercase tracking-wider">API Kích hoạt đấu nối SIM (Outbound activation)</span>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Địa chỉ API kích hoạt:</label>
                        <input
                          type="text"
                          value={editActivateUrl}
                          onChange={(e) => setEditActivateUrl(e.target.value)}
                          className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs font-mono outline-none focus:border-[#003366]"
                          placeholder="https://api.nhamang.com/activate"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Method:</label>
                        <select
                          value={editActivateMethod}
                          onChange={(e) => setEditActivateMethod(e.target.value)}
                          className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#003366]"
                        >
                          <option value="POST">POST</option>
                          <option value="PUT">PUT</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-100 pt-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">API Headers (JSON):</label>
                      <textarea
                        value={editSyncHeaders}
                        onChange={(e) => setEditSyncHeaders(e.target.value)}
                        className="w-full bg-white border border-slate-250 rounded-xl p-3 text-xs font-mono outline-none focus:border-[#003366]"
                        rows={3}
                        placeholder='{ "Authorization": "Bearer TOKEN" }'
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Webhook Secret / API Token:</label>
                      <input
                        type="text"
                        value={editWebhookSecret}
                        onChange={(e) => setEditWebhookSecret(e.target.value)}
                        className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs font-mono outline-none focus:border-[#003366]"
                        placeholder="Bảo mật Token webhook callback"
                      />
                      <label className="block text-[11px] font-bold text-slate-600 mt-2 mb-1">Trạng thái cấu hình:</label>
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value)}
                        className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#003366]"
                      >
                        <option value="active">Active (Sẵn sàng đồng bộ)</option>
                        <option value="inactive">Bảo trì (Tạm khoá)</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="bg-[#003366] hover:bg-[#002244] disabled:opacity-50 text-white text-xs font-bold px-5 py-3 rounded-xl transition-all cursor-pointer shadow-sm flex items-center gap-1.5"
                    >
                      {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                      Lưu cấu hình nhà mạng
                    </button>
                  </div>
                </form>
              </div>

            </div>

          </div>
        )}

        {/* ==================== TAB 2: PAYMENTS & AI SECRETS ==================== */}
        {activeTab === "payments" && (
          <form onSubmit={handleSaveSecrets} className="space-y-6">
            <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
              <div>
                <h3 className="font-extrabold text-slate-800 text-sm font-sans">
                  Cấu hình Cổng Thanh toán &amp; AI Engine
                </h3>
                <p className="text-[11px] text-slate-500">
                  Tập trung toàn bộ token, khóa mật vụ, thông tin thụ hưởng thanh toán MoMo, VNPay, VietQR và Gemini API.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Box 1: VietQR & Transfer */}
              <div className="bg-slate-50/40 border border-slate-200 rounded-2xl p-5 space-y-4">
                <span className="block text-[11px] font-extrabold text-[#003366] uppercase tracking-wider">Cơ chế Chuyển khoản VietQR</span>
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Ngân hàng thụ hưởng:</label>
                    <input
                      type="text"
                      value={secrets.vietqr_bank}
                      onChange={(e) => setSecrets({ ...secrets, vietqr_bank: e.target.value })}
                      className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#003366]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Số tài khoản:</label>
                    <input
                      type="text"
                      value={secrets.vietqr_account}
                      onChange={(e) => setSecrets({ ...secrets, vietqr_account: e.target.value })}
                      className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#003366]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Tên chủ tài khoản:</label>
                    <input
                      type="text"
                      value={secrets.vietqr_owner}
                      onChange={(e) => setSecrets({ ...secrets, vietqr_owner: e.target.value })}
                      className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#003366]"
                    />
                  </div>
                </div>
              </div>

              {/* Box 2: MoMo & VNPay gateways */}
              <div className="bg-slate-50/40 border border-slate-200 rounded-2xl p-5 space-y-4">
                <span className="block text-[11px] font-extrabold text-[#003366] uppercase tracking-wider">Ví Điện Tử MoMo &amp; VNPay</span>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Số điện thoại MoMo:</label>
                    <input
                      type="text"
                      value={secrets.momo_phone}
                      onChange={(e) => setSecrets({ ...secrets, momo_phone: e.target.value })}
                      className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#003366]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Chủ tài khoản MoMo:</label>
                    <input
                      type="text"
                      value={secrets.momo_owner}
                      onChange={(e) => setSecrets({ ...secrets, momo_owner: e.target.value })}
                      className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#003366]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">VNPay Terminal ID:</label>
                    <input
                      type="text"
                      value={secrets.vnpay_terminal_id}
                      onChange={(e) => setSecrets({ ...secrets, vnpay_terminal_id: e.target.value })}
                      className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#003366]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">VNPay Secret Secure Key:</label>
                    <input
                      type="password"
                      value={secrets.vnpay_secret_key}
                      onChange={(e) => setSecrets({ ...secrets, vnpay_secret_key: e.target.value })}
                      className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs font-mono outline-none focus:border-[#003366]"
                    />
                  </div>
                </div>
              </div>

            </div>

            {/* AI config row */}
            <div className="bg-slate-50/50 border border-slate-200 rounded-2xl p-5 space-y-4">
              <span className="block text-[11px] font-extrabold text-[#003366] uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="w-4 h-4 text-[#003366]" /> Trợ lý ảo tư vấn SIM (Google Gemini AI Engine)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">GEMINI_API_KEY:</label>
                  <input
                    type="password"
                    value={secrets.gemini_api_key || ""}
                    onChange={(e) => setSecrets({ ...secrets, gemini_api_key: e.target.value })}
                    className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2.5 text-xs font-mono outline-none focus:border-[#003366]"
                    placeholder="Nhập Google AI Studio Gemini API Key của bạn"
                  />
                </div>
                <div className="bg-white p-3 border border-slate-250 rounded-xl flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="has_gemini"
                    checked={!!secrets.gemini_api_key}
                    disabled
                    className="w-4 h-4 accent-emerald-500"
                  />
                  <span className="text-[11px] font-bold text-slate-600">
                    {secrets.gemini_api_key ? "Đã liên kết" : "Chưa cấu hình"}
                  </span>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={handleTestGemini}
                    disabled={isTestingGemini}
                    className="w-full bg-[#002244]/10 hover:bg-[#002244]/20 border border-[#002244]/20 text-[#003366] font-bold text-xs px-4 py-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    {isTestingGemini ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#003366]" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-[#003366]" />
                    )}
                    Kiểm tra kết nối
                  </button>
                </div>
              </div>

              {geminiTestResult && (
                <div className={`p-3.5 rounded-xl border text-xs flex items-start gap-2 ${
                  geminiTestResult.success 
                    ? "bg-emerald-50/85 border-emerald-200 text-emerald-800" 
                    : "bg-rose-50/85 border-rose-200 text-rose-800"
                }`}>
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block mb-0.5">
                      {geminiTestResult.success ? "Kết nối thành công!" : "Lỗi kết nối Gemini API:"}
                    </span>
                    <span>{geminiTestResult.message}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="submit"
                disabled={isSaving}
                className="bg-[#003366] hover:bg-[#002244] disabled:opacity-50 text-white text-xs font-bold px-5 py-3 rounded-xl transition-all cursor-pointer shadow-sm flex items-center gap-1.5"
              >
                {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                Lưu toàn bộ mã khóa bảo mật
              </button>
            </div>
          </form>
        )}

        {/* ==================== TAB 3: SCRAPER CONFIG ==================== */}
        {activeTab === "scraper" && (
          <form onSubmit={handleSaveSecrets} className="space-y-6">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-slate-800 text-sm font-sans">
                Cấu hình Scraper &amp; Crawler Thu Thập Số
              </h3>
              <p className="text-[11px] text-slate-500">
                Điều chỉnh tham số mục tiêu quét dữ liệu từ SimThangLong tự động khi nạp kho số.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Mục tiêu quét (Target Url):</label>
                  <input
                    type="text"
                    value={secrets.sync_scraper_target}
                    onChange={(e) => setSecrets({ ...secrets, sync_scraper_target: e.target.value })}
                    className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs font-mono outline-none focus:border-[#003366]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Số lượng SIM quét tối đa một chu kỳ:</label>
                  <select
                    value={secrets.sync_scraper_sim_count || "25"}
                    onChange={(e) => setSecrets({ ...secrets, sync_scraper_sim_count: e.target.value })}
                    className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#003366] cursor-pointer font-bold text-slate-700"
                  >
                    <option value="10">10 số (Quét siêu nhanh)</option>
                    <option value="25">25 số (Mặc định)</option>
                    <option value="50">50 số (Khuyến nghị)</option>
                    <option value="100">100 số (Tải trọng cao)</option>
                    <option value="200">200 số (Tải cực đại)</option>
                  </select>
                </div>
              </div>

              <div className="bg-amber-50/50 border border-amber-200/50 rounded-2xl p-5 space-y-2 text-xs text-amber-900 leading-relaxed">
                <span className="font-bold flex items-center gap-1.5 uppercase text-[10px] text-amber-850 tracking-wider">
                  ⚠️ Lưu ý thu thập tự động:
                </span>
                <p>
                  Bộ cào dữ liệu được định cấu hình giả lập các biểu mẫu dữ liệu có cấu trúc từ trang mục tiêu. Việc tăng số lượng quét đồng thời trong một chu kỳ có thể kích hoạt chặn IP (WAF/Cloudflare) của nguồn cung cấp. Hãy giữ mức dưới 50 số/chu kỳ để đảm bảo ổn định.
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="submit"
                disabled={isSaving}
                className="bg-[#003366] hover:bg-[#002244] disabled:opacity-50 text-white text-xs font-bold px-5 py-3 rounded-xl transition-all cursor-pointer shadow-sm flex items-center gap-1.5"
              >
                {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                Lưu cấu hình quét số
              </button>
            </div>
          </form>
        )}

        {/* ==================== TAB 4: SCHEDULER ==================== */}
        {activeTab === "scheduler" && (
          <form onSubmit={handleSaveSecrets} className="space-y-6">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-slate-800 text-sm font-sans">
                Bộ Lập Lịch Cron Đồng bộ Tự động (Sync Scheduler)
              </h3>
              <p className="text-[11px] text-slate-500">
                Lập lịch định kỳ tự động kéo dữ liệu từ các API nhà mạng hoặc chạy scraper để đồng bộ kho số.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Scraper Scheduler */}
              <div className="bg-slate-50/40 border border-slate-200 rounded-2xl p-5 space-y-4">
                <span className="block text-[11px] font-extrabold text-[#003366] uppercase tracking-wider flex items-center gap-1.5">
                  <Sliders className="w-4.5 h-4.5 text-emerald-500" /> Đồng bộ qua Bộ cào (Scraper Sync Scheduler)
                </span>
                
                <div className="flex items-center gap-2 pb-1 border-b border-slate-200/50">
                  <input
                    type="checkbox"
                    id="sync_schedule_enabled"
                    checked={secrets.sync_schedule_enabled !== false}
                    onChange={(e) => setSecrets({ ...secrets, sync_schedule_enabled: e.target.checked })}
                    className="w-4 h-4 accent-[#003366]"
                  />
                  <label htmlFor="sync_schedule_enabled" className="text-xs font-bold text-slate-700 cursor-pointer">
                    Kích hoạt lịch quét cào tự động
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Tần suất quét:</label>
                    <select
                      value={secrets.sync_schedule_period || "daily"}
                      onChange={(e) => setSecrets({ ...secrets, sync_schedule_period: e.target.value })}
                      className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs"
                    >
                      <option value="hourly">Mỗi tiếng một lần</option>
                      <option value="daily">Hàng ngày</option>
                      <option value="weekly">Hàng tuần</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Giờ bắt đầu quét (00-23):</label>
                    <input
                      type="text"
                      value={secrets.sync_schedule_hour || "02"}
                      onChange={(e) => setSecrets({ ...secrets, sync_schedule_hour: e.target.value })}
                      className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs font-mono"
                      placeholder="02"
                    />
                  </div>
                </div>
              </div>

              {/* API Integration Scheduler */}
              <div className="bg-slate-50/40 border border-slate-200 rounded-2xl p-5 space-y-4">
                <span className="block text-[11px] font-extrabold text-[#003366] uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="w-4.5 h-4.5 text-sky-500" /> Đồng bộ qua API Nhà mạng (API Sync Scheduler)
                </span>

                <div className="flex items-center gap-2 pb-1 border-b border-slate-200/50">
                  <input
                    type="checkbox"
                    id="api_sync_schedule_enabled"
                    checked={secrets.api_sync_schedule_enabled !== false}
                    onChange={(e) => setSecrets({ ...secrets, api_sync_schedule_enabled: e.target.checked })}
                    className="w-4 h-4 accent-[#003366]"
                  />
                  <label htmlFor="api_sync_schedule_enabled" className="text-xs font-bold text-slate-700 cursor-pointer">
                    Kích hoạt tự động kéo API nhà mạng
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Tần suất đồng bộ:</label>
                    <select
                      value={secrets.api_sync_schedule_period || "daily"}
                      onChange={(e) => setSecrets({ ...secrets, api_sync_schedule_period: e.target.value })}
                      className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs"
                    >
                      <option value="hourly">Mỗi tiếng một lần</option>
                      <option value="daily">Hàng ngày</option>
                      <option value="weekly">Hàng tuần</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Giờ đồng bộ (00-23):</label>
                    <input
                      type="text"
                      value={secrets.api_sync_schedule_hour || "02"}
                      onChange={(e) => setSecrets({ ...secrets, api_sync_schedule_hour: e.target.value })}
                      className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs font-mono"
                      placeholder="02"
                    />
                  </div>
                </div>
              </div>

            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="submit"
                disabled={isSaving}
                className="bg-[#003366] hover:bg-[#002244] disabled:opacity-50 text-white text-xs font-bold px-5 py-3 rounded-xl transition-all cursor-pointer shadow-sm flex items-center gap-1.5"
              >
                {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                Lưu cấu hình lập lịch
              </button>
            </div>
          </form>
        )}

        {/* ==================== TAB 5: CARRIER SANDBOX ==================== */}
        {activeTab === "sandbox" && (
          <div className="space-y-6">
            
            <div className="border-b border-slate-100 pb-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h3 className="font-extrabold text-slate-800 text-sm font-sans flex items-center gap-1.5">
                  <Database className="w-5 h-5 text-indigo-500 animate-pulse" /> Trung tâm Mô phỏng Sandbox Nhà mạng
                </h3>
                <p className="text-[11px] text-slate-500">
                  Kho số biệt lập, gói cước, và hàng đợi đơn hàng thuộc quản lý trực tiếp phía máy chủ nhà mạng (Viettel, Mobi, Vina).
                </p>
              </div>
              <button
                onClick={loadSandboxData}
                disabled={loadingSandbox}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-3 py-2 rounded-xl border border-slate-200 flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingSandbox ? "animate-spin" : ""}`} /> Tải lại dữ liệu sandbox
              </button>
            </div>

            {/* Sandbox messages */}
            {sandboxMessage && (
              <div className={`p-4 rounded-xl text-xs font-bold flex items-center gap-2 animate-fadeIn ${sandboxMessage.type === "success" ? "bg-emerald-50 border border-emerald-200 text-emerald-800" : "bg-rose-50 border border-rose-200 text-rose-800"}`}>
                {sandboxMessage.type === "success" ? <CheckCircle className="w-4 h-4 text-emerald-500" /> : <ShieldAlert className="w-4 h-4 text-rose-500" />}
                {sandboxMessage.text}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Box 1: Simulated Inventory list */}
              <div className="bg-slate-50/35 border border-slate-200 rounded-2xl p-5 space-y-4">
                <span className="block text-[11px] font-extrabold text-[#003366] uppercase tracking-wider flex items-center gap-1">
                  <Smartphone className="w-4 h-4 text-indigo-500" /> Thêm số SIM giả lập mới
                </span>

                <form onSubmit={handleAddSimToCarrier} className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Số thuê bao:</label>
                    <input
                      type="text"
                      value={newSimNumber}
                      onChange={(e) => setNewSimNumber(e.target.value)}
                      className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs font-mono"
                      placeholder="Ví dụ: 091.299.3999"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Nhà mạng:</label>
                      <select
                        value={newSimCarrier}
                        onChange={(e) => setNewSimCarrier(e.target.value)}
                        className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs"
                      >
                        <option value="Viettel">Viettel</option>
                        <option value="VinaPhone">VinaPhone</option>
                        <option value="MobiFone">MobiFone</option>
                        <option value="Wintel">Wintel</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Giá bán giả lập:</label>
                      <input
                        type="number"
                        value={newSimPrice}
                        onChange={(e) => setNewSimPrice(e.target.value)}
                        className="w-full bg-white border border-[#cbd5e1] rounded-xl px-3 py-2 text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Gán gói cước mặc định:</label>
                    <select
                      value={newSimPackage}
                      onChange={(e) => setNewSimPackage(e.target.value)}
                      className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs"
                    >
                      <option value="">Không gán gói cước</option>
                      {packages.map(p => (
                        <option key={p.id} value={p.id}>{p.name} ({p.carrier}) - {p.monthly_fee.toLocaleString()}đ</option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-[#003366] hover:bg-[#002244] text-white font-extrabold text-xs py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Plus className="w-4 h-4" /> Thêm SIM vào Kho Nhà mạng
                  </button>
                </form>

                <div className="border-t border-slate-200/60 pt-4">
                  <span className="block text-[11px] font-bold text-slate-600 mb-2 uppercase tracking-wide">Danh sách số trong kho giả lập ({carrierSims.length})</span>
                  <div className="space-y-1.5 max-h-[180px] overflow-y-auto pr-1">
                    {carrierSims.slice(0, 30).map(s => (
                      <div key={s.id} className="bg-white px-3 py-2 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                        <div className="font-mono">
                          <strong className="text-slate-800 font-extrabold">{s.number}</strong>
                          <span className="text-[10px] text-slate-400 block">{s.carrier} • {s.price.toLocaleString()}đ</span>
                        </div>
                        <button
                          onClick={() => handleDeleteCarrierSim(s.number)}
                          className="text-slate-400 hover:text-rose-600 transition-colors p-1 rounded-lg"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    {carrierSims.length === 0 && (
                      <span className="text-[10px] text-slate-400 block text-center py-4">Kho nhà mạng rỗng.</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Box 2: Simulated Active orders queue */}
              <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <span className="block text-[11px] font-extrabold text-[#003366] uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="w-4.5 h-4.5 text-amber-500" /> Hàng đợi đơn hàng Chờ Đấu Nối / Chờ duyệt tay ({orders.length})
                </span>

                <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
                  {orders.map(o => {
                    const logsArr = o.carrierLogs ? JSON.parse(o.carrierLogs) : [];
                    const lastLog = logsArr[logsArr.length - 1];

                    return (
                      <div key={o.id} className="bg-slate-50/50 border border-slate-150 p-4 rounded-xl space-y-3 text-xs">
                        <div className="flex justify-between items-center border-b border-slate-200/55 pb-2">
                          <div>
                            <span className="font-mono font-black text-[#003366]">{o.id}</span>
                            <span className="text-slate-400 font-mono text-[10px] block mt-0.5">Thời gian: {new Date(o.createdAt).toLocaleString("vi-VN")}</span>
                          </div>
                          <div className="text-right">
                            <span className="font-mono font-bold text-slate-800">{o.simNumber}</span>
                            <span className="text-[10px] text-slate-400 block font-bold">{o.carrier}</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] text-slate-600">
                          <div>
                            <strong>👤 Khách hàng:</strong> {o.customerName} ({o.customerPhone})
                          </div>
                          <div>
                            <strong>📍 Trạng thái API:</strong> <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 font-bold rounded uppercase text-[9px]">{o.carrierStatus || "Idle"}</span>
                          </div>
                        </div>

                        {lastLog && (
                          <div className="bg-white p-2 rounded-lg border border-slate-200 text-[10px] text-slate-500 font-mono leading-relaxed">
                            ⏱️ <strong>Hoạt động cuối:</strong> {lastLog.details}
                          </div>
                        )}

                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            onClick={() => handleManualActivateStep(o.id, "connected_sim", "SUCCESS", `[Duyệt thủ công] Đã hoàn thành đấu nối SIM ${o.simNumber}.`)}
                            className="bg-sky-600 hover:bg-sky-700 text-white font-bold text-[10px] px-2.5 py-1.5 rounded-lg transition-all"
                          >
                            Bước 1: Đấu nối SIM ✔
                          </button>
                          <button
                            onClick={() => handleManualActivateStep(o.id, "registered_subscriber", "SUCCESS", `[Duyệt thủ công] Đã phê duyệt hồ sơ chính chủ cho SIM ${o.simNumber}.`)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] px-2.5 py-1.5 rounded-lg transition-all"
                          >
                            Bước 2: Đăng ký chính chủ ✔
                          </button>
                          <button
                            onClick={() => handleManualActivateStep(o.id, "failed_activation", "FAILED", `[Từ chối] Yêu cầu kích hoạt SIM ${o.simNumber} thất bại do hồ sơ không hợp lệ.`)}
                            className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-[10px] px-2.5 py-1.5 rounded-lg transition-all"
                          >
                            Báo lỗi kích hoạt ✘
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {orders.length === 0 && (
                    <div className="text-center py-8 text-slate-400">
                      Không có đơn hàng nào chờ kích hoạt đấu nối ở phía nhà mạng.
                    </div>
                  )}
                </div>
              </div>

            </div>

            {/* Simulated Server Communicating Logs */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-3 font-mono text-xs">
              <span className="block text-[11px] font-extrabold text-[#FFD700] uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-[#FFD700]" /> Nhật ký kết nối API Sandbox &amp; Callbacks Webhook
              </span>

              <div className="bg-black/55 rounded-xl p-4 max-h-[220px] overflow-y-auto space-y-1.5 pr-1 text-emerald-400">
                {logs.map((l) => (
                  <div key={l.id} className="text-[10px] leading-relaxed border-b border-slate-800/40 pb-1.5">
                    <span className="text-slate-500">[{new Date(l.created_at).toLocaleTimeString()}]</span>{" "}
                    <span className="text-indigo-400 font-bold">[{l.action}]</span>{" "}
                    <span className={l.status === "SUCCESS" ? "text-emerald-400" : "text-rose-400"}>[{l.status}]</span>{" "}
                    <span className="text-slate-300">{l.details}</span>
                    {l.sim_number && (
                      <span className="text-slate-500 block text-[9px] mt-0.5">* Số: {l.sim_number} • Đơn: {l.order_id}</span>
                    )}
                  </div>
                ))}
                {logs.length === 0 && (
                  <div className="text-slate-500 text-center py-4">Chưa có nhật ký ghi nhận cuộc gọi API nào.</div>
                )}
              </div>
            </div>

          </div>
        )}

      </div>

    </div>
  );
}
