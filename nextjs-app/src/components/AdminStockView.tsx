"use client";

import React, { useState, useEffect } from "react";
import { 
  Database, RefreshCw, Send, Trash2, Plus, Sliders, CheckCircle, 
  Clock, FileText, ChevronRight, UserCheck, ShieldAlert,
  HelpCircle, Settings, Mail, Smartphone, Key, Cpu, Layers, Lock, 
  Unlock, Wifi, Check, AlertCircle, Sparkles, UploadCloud, Users, TrendingUp
} from "lucide-react";
import { AgentProfile, AgentRole } from "@/types";
import AgentProfileView from "@/components/AgentProfileView";
import ReportsView from "@/components/ReportsView";

interface AdminStockViewProps {
  activeRole: AgentRole;
  onChangeRole: (role: AgentRole) => void;
  agents: AgentProfile[];
  onUpdateAgent: (agent: AgentProfile) => Promise<void>;
  onRefreshStock: () => Promise<void>;
}

export default function AdminStockView({
  activeRole,
  onChangeRole,
  agents,
  onUpdateAgent,
  onRefreshStock
}: AdminStockViewProps) {
  const [activeTab, setActiveTab] = useState<"sync" | "agents" | "reports" | "maintenance" | "logs" | "deleted">("sync");

  // === SYNC STATE ===
  const [selectedCarrier, setSelectedCarrier] = useState("Viettel");
  const [isPullSyncing, setIsPullSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);
  
  // === SCRAPER STATE ===
  const [isScraping, setIsScraping] = useState(false);
  const [scraperLogs, setScraperLogs] = useState<string[]>([]);
  const [scraperMessage, setScraperMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // === MANUAL IMPORT STATE ===
  const [rawTextData, setRawTextData] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<any | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  // === DATABASE MAINTENANCE STATE ===
  const [dbPassword, setDbPassword] = useState("");
  const [generateCount, setGenerateCount] = useState("1000");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [maintenanceStatus, setMaintenanceStatus] = useState<string | null>(null);
  const [maintenanceError, setMaintenanceError] = useState<string | null>(null);
  const [generationProgress, setGenerationProgress] = useState<any>(null);

  // === SYNC AUDIT LOGS STATE ===
  const [carrierLogs, setCarrierLogs] = useState<any[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);

  // === DELETED SIMS STATE ===
  const [deletedSimsList, setDeletedSimsList] = useState<any[]>([]);
  const [deletedTotalCount, setDeletedTotalCount] = useState(0);
  const [deletedPage, setDeletedPage] = useState(1);
  const [deletedTotalPages, setDeletedTotalPages] = useState(1);
  const [deletedSearch, setDeletedSearch] = useState("");
  const [deletedCarrier, setDeletedCarrier] = useState("All");
  const [isFetchingDeleted, setIsFetchingDeleted] = useState(false);

  const fetchDeletedSims = async (pageToFetch = deletedPage, searchToFetch = deletedSearch, carrierToFetch = deletedCarrier) => {
    setIsFetchingDeleted(true);
    try {
      const url = `/api/deleted-sims?page=${pageToFetch}&limit=15&search=${encodeURIComponent(searchToFetch)}&carrier=${carrierToFetch === "All" ? "" : carrierToFetch}`;
      const response = await fetch(url);
      const data = await response.json();
      if (response.ok && data.success) {
        setDeletedSimsList(data.data || []);
        setDeletedTotalCount(data.pagination?.total || 0);
        setDeletedTotalPages(data.pagination?.totalPages || 1);
        setDeletedPage(data.pagination?.page || 1);
      }
    } catch (err) {
      console.error("Lỗi khi tải danh sách SIM đã bị xóa:", err);
    } finally {
      setIsFetchingDeleted(false);
    }
  };

  useEffect(() => {
    if (activeTab === "deleted") {
      fetchDeletedSims(1, deletedSearch, deletedCarrier);
    }
  }, [activeTab, deletedCarrier]);

  // === DYNAMIC CARRIERS STATE ===
  const [integrations, setIntegrations] = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/carrier/integrations")
      .then(r => r.json())
      .then(data => {
        if (data && data.success && Array.isArray(data.integrations)) {
          setIntegrations(data.integrations);
          const activeInteg = data.integrations.find((i: any) => i.status === "active");
          if (activeInteg) {
            setSelectedCarrier(activeInteg.name);
          } else if (data.integrations.length > 0) {
            setSelectedCarrier(data.integrations[0].name);
          }
        }
      })
      .catch(err => console.error("Lỗi lấy danh sách nhà mạng cấu hình:", err));
  }, []);

  // Load audit logs on mount/logs tab change
  useEffect(() => {
    if (activeTab === "logs") {
      fetchCarrierLogs();
    }
  }, [activeTab]);

  const fetchCarrierLogs = async () => {
    setIsLoadingLogs(true);
    try {
      const res = await fetch("/api/carrier/logs").then(r => r.json());
      if (res && res.success && Array.isArray(res.logs)) {
        setCarrierLogs(res.logs);
      } else if (res && Array.isArray(res)) {
        setCarrierLogs(res);
      } else if (res && !res.error) {
        setCarrierLogs(res.logs || []);
      }
    } catch (err) {
      console.error("Lỗi khi tải nhật ký đồng bộ:", err);
    } finally {
      setIsLoadingLogs(false);
    }
  };

  // 1. Trực tiếp đồng bộ qua API Nhà mạng
  const handleCarrierPullSync = async () => {
    setIsPullSyncing(true);
    setSyncMessage(null);
    try {
      const response = await fetch("/api/partner/sims/pull-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ carrier: selectedCarrier })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setSyncMessage({
          text: `Đồng bộ Delta Sweep nhà mạng ${selectedCarrier} thành công! Thêm mới/cập nhật ${data.details?.importedFromPartner || 0} số, xóa bỏ ${data.details?.deletedDeltaFromPartner || 0} số.`,
          type: "success"
        });
        await onRefreshStock();
      } else {
        setSyncMessage({
          text: data.error || "Không thể đồng bộ qua API Nhà mạng. Vui lòng kiểm tra cấu hình Endpoint tại Trụ cột 2.",
          type: "error"
        });
      }
    } catch (err: any) {
      setSyncMessage({
        text: `Lỗi kết nối máy chủ: ${err.message}`,
        type: "error"
      });
    } finally {
      setIsPullSyncing(false);
    }
  };

  // 2. Kích hoạt Thu thập tự động Scraper
  const handleTriggerScraper = async () => {
    setIsScraping(true);
    setScraperMessage(null);
    setScraperLogs(["[Hệ Thống] Đang kết nối tới máy chủ thu thập..."]);
    try {
      const response = await fetch("/api/secrets/scrape-simthanglong", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ limitSims: 30 })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setScraperLogs(data.logs || []);
        setScraperMessage({
          text: `Thu thập tự động hoàn tất! Nhập mới thành công ${data.details?.importedCount || 0} số điện thoại từ SimThangLong.`,
          type: "success"
        });
        await onRefreshStock();
      } else {
        setScraperMessage({
          text: data.error || "Thu thập dữ liệu thất bại.",
          type: "error"
        });
      }
    } catch (err: any) {
      setScraperMessage({
        text: `Lỗi kết nối scraper: ${err.message}`,
        type: "error"
      });
    } finally {
      setIsScraping(false);
    }
  };

  // 3. Nhập kho thủ công (CSV/Text Import)
  const handleManualImport = async () => {
    if (!rawTextData.trim()) {
      setImportError("Vui lòng dán danh sách số điện thoại cần nhập.");
      return;
    }
    setIsImporting(true);
    setImportError(null);
    setImportResult(null);
    try {
      const response = await fetch("/api/sims/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ textData: rawTextData })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setImportResult(data);
        setRawTextData("");
        await onRefreshStock();
      } else {
        setImportError(data.error || "Gặp lỗi trong quá trình phân tích và nhập kho số.");
      }
    } catch (err: any) {
      setImportError(`Không thể kết nối máy chủ: ${err.message}`);
    } finally {
      setIsImporting(false);
    }
  };

  // 4. Seeding data
  const handleGenerateSims = async () => {
    if (!dbPassword) {
      setMaintenanceError("Vui lòng nhập mật khẩu Admin để xác nhận!");
      return;
    }
    setIsGenerating(true);
    setMaintenanceStatus("Đang khởi động tác vụ khởi tạo ngầm...");
    setMaintenanceError(null);
    setGenerationProgress(null);
    try {
      const res = await fetch("/api/admin/generate-sims", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ count: parseInt(generateCount, 10), password: dbPassword })
      });
      const data = await res.json();
      if (res.ok) {
        setMaintenanceStatus("Yêu cầu đã được tiếp nhận! Đang tiến hành tạo SIM ngầm...");
        const taskId = data.taskId;
        if (taskId) {
          const timer = setInterval(async () => {
            try {
              const statusRes = await fetch("/api/admin/generate-sims/status");
              if (statusRes.ok) {
                const task = await statusRes.json();
                if (task && task.id === taskId) {
                  setGenerationProgress(task);
                  if (task.status === "completed") {
                    setMaintenanceStatus(`Thành công! Đã sinh ${task.inserted.toLocaleString("vi-VN")} SIM mẫu thành công!`);
                    setIsGenerating(false);
                    setGenerationProgress(null);
                    await onRefreshStock();
                    clearInterval(timer);
                  } else if (task.status === "failed") {
                    setMaintenanceError(`Tác vụ sinh SIM thất bại: ${task.error}`);
                    setIsGenerating(false);
                    setGenerationProgress(null);
                    clearInterval(timer);
                  }
                } else {
                  clearInterval(timer);
                }
              } else {
                clearInterval(timer);
              }
            } catch (err: any) {
              console.error("Lỗi khi kiểm tra tiến trình:", err);
            }
          }, 1000);
        } else {
          setMaintenanceStatus("Đã bắt đầu sinh SIM và hoàn thành tác vụ.");
          setIsGenerating(false);
          await onRefreshStock();
        }
      } else {
        setMaintenanceError(data.error || "Gặp lỗi khi tạo sim ngẫu nhiên.");
        setIsGenerating(false);
      }
    } catch (err: any) {
      setMaintenanceError(err.message || "Lỗi kết nối máy chủ.");
      setIsGenerating(false);
    }
  };

  // 5. Reset DB
  const handleResetDb = async () => {
    if (!dbPassword) {
      setMaintenanceError("Vui lòng nhập mật khẩu Admin để xác nhận!");
      return;
    }
    const confirm1 = window.confirm("CẢNH BÁO CỰC KỲ QUAN TRỌNG:\n\nHành động này tự động xóa TOÀN BỘ dữ liệu sim số và đơn hàng trong database.\nBạn có thực sự chắc chắn muốn xoá vĩnh viễn không?");
    if (!confirm1) return;

    const confirm2 = window.confirm("XÁC NHẬN LẦN HAI:\n\nToàn bộ dữ liệu sim số và đơn hàng không thể khôi phục lại sau khi xóa.\nBạn vẫn đồng ý?");
    if (!confirm2) return;

    setIsResetting(true);
    setMaintenanceStatus("Đang thực hiện reset toàn bộ cơ sở dữ liệu...");
    setMaintenanceError(null);
    try {
      const res = await fetch("/api/admin/reset-db", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: dbPassword })
      });
      const data = await res.json();
      if (res.ok) {
        setMaintenanceStatus(`Thành công! Toàn bộ cơ sở dữ liệu đã được làm sạch hoàn toàn.`);
        setDbPassword("");
        await onRefreshStock();
      } else {
        setMaintenanceError(data.error || "Gặp lỗi khi reset cơ sở dữ liệu.");
      }
    } catch (err: any) {
      setMaintenanceError(err.message || "Lỗi kết nối máy chủ.");
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden animate-fadeIn" id="admin-stock-view">
      {/* Visual Header */}
      <div className="bg-[#002244] text-white p-6 sm:p-8 relative">
        <div className="absolute top-4 right-4 bg-amber-500 text-[#003366] font-bold text-[10px] sm:text-xs px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm uppercase tracking-wider">
          <ShieldAlert className="w-3.5 h-3.5" /> Pillar 1: Hành động thực thi
        </div>
        <div className="flex items-center gap-3 mb-2">
          <Database className="w-8 h-8 text-[#FFD700] shrink-0" />
          <h2 className="text-xl sm:text-2xl font-sans font-black tracking-tight">
            QUẢN LÝ KHO SỐ, ĐỒNG BỘ <span className="text-[#FFD700]">&</span> BẢO TRÌ
          </h2>
        </div>
        <p className="text-blue-100/90 text-xs sm:text-sm max-w-3xl leading-relaxed">
          Tập trung toàn bộ các tác vụ thực thi trực tiếp lên cơ sở dữ liệu và kho số. Chọn tab bên dưới để điều khiển hành động nhập kho, đồng bộ hoặc dọn dẹp cơ sở dữ liệu.
        </p>

        {/* Pillar 1 Sub Navigation */}
        <div className="flex flex-wrap gap-2 mt-6 -mb-2">
          <button
            onClick={() => setActiveTab("sync")}
            className={`px-4 py-2 rounded-t-lg font-semibold text-xs transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === "sync" 
                ? "bg-white text-[#003366] shadow-sm font-bold" 
                : "bg-[#00152b]/60 text-slate-200 hover:bg-[#00152b]"
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" /> 🔄 Đồng bộ Kho số
          </button>
          <button
            onClick={() => setActiveTab("agents")}
            className={`px-4 py-2 rounded-t-lg font-semibold text-xs transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === "agents" 
                ? "bg-white text-[#003366] shadow-sm font-bold" 
                : "bg-[#00152b]/60 text-slate-200 hover:bg-[#00152b]"
            }`}
          >
            <Users className="w-3.5 h-3.5" /> 👥 Quản lý Đại lý
          </button>
          <button
            onClick={() => setActiveTab("reports")}
            className={`px-4 py-2 rounded-t-lg font-semibold text-xs transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === "reports" 
                ? "bg-white text-[#003366] shadow-sm font-bold" 
                : "bg-[#00152b]/60 text-slate-200 hover:bg-[#00152b]"
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" /> 📈 Báo cáo Doanh thu
          </button>
          <button
            onClick={() => setActiveTab("maintenance")}
            className={`px-4 py-2 rounded-t-lg font-semibold text-xs transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === "maintenance" 
                ? "bg-white text-[#003366] shadow-sm font-bold" 
                : "bg-[#00152b]/60 text-slate-200 hover:bg-[#00152b]"
            }`}
          >
            <Settings className="w-3.5 h-3.5" /> 🛠️ Bảo trì & Seeding
          </button>
          <button
            onClick={() => setActiveTab("logs")}
            className={`px-4 py-2 rounded-t-lg font-semibold text-xs transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === "logs" 
                ? "bg-white text-[#003366] shadow-sm font-bold" 
                : "bg-[#00152b]/60 text-slate-200 hover:bg-[#00152b]"
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> 📝 Nhật ký Đồng bộ
          </button>
          <button
            onClick={() => setActiveTab("deleted")}
            className={`px-4 py-2 rounded-t-lg font-semibold text-xs transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === "deleted" 
                ? "bg-white text-[#003366] shadow-sm font-bold" 
                : "bg-[#00152b]/60 text-slate-200 hover:bg-[#00152b]"
            }`}
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-400" /> 🗑️ SIM Đã Xóa
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="p-6 sm:p-8 bg-slate-50 min-h-[400px]">
        {/* TAB 1: ĐỒNG BỘ KHO SỐ */}
        {activeTab === "sync" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* API Pull Sync Card */}
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <Wifi className="w-5 h-5 text-blue-600" />
                    <h3 className="font-sans font-bold text-slate-800 text-sm">
                      Đồng bộ sỉ qua API Nhà mạng (Delta Sweep)
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                    Hệ thống sẽ gọi trực tiếp đến API phân phối của nhà mạng đã chọn, thực hiện tải nhanh danh sách sỉ và chạy chế độ Delta Sweep (Lọc sạch các số ngưng bán, cập nhật giá sỉ sòng phẳng).
                  </p>
                  
                  <div className="space-y-3 mb-6">
                    <label className="text-[10px] font-bold text-slate-500 uppercase font-mono">Chọn đối tác nhà mạng:</label>
                    <select
                      value={selectedCarrier}
                      onChange={(e) => setSelectedCarrier(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-[#003366]"
                    >
                      {integrations.length > 0 ? (
                        integrations.map((integration: any) => (
                          <option key={integration.id} value={integration.name}>
                            {integration.name} ({integration.mode === "api" ? "Cổng API Thật" : "Mô phỏng"})
                          </option>
                        ))
                      ) : (
                        <>
                          <option value="Viettel">Viettel Telecom sỉ</option>
                          <option value="Vinaphone">Vinaphone G-Portal</option>
                          <option value="Mobifone">Mobifone Partner API</option>
                          <option value="Vietnamobile">Vietnamobile Wholesale</option>
                          <option value="Itelecom">Itelecom Virtual Hub</option>
                          <option value="Wintel">Wintel M2M Agent</option>
                        </>
                      )}
                    </select>
                  </div>
                </div>

                <div className="space-y-4">
                  {syncMessage && (
                    <div className={`p-3.5 rounded-xl text-xs flex gap-2 ${syncMessage.type === "success" ? "bg-emerald-50 text-emerald-800 border border-emerald-100" : "bg-red-50 text-red-800 border border-red-100"}`}>
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{syncMessage.text}</span>
                    </div>
                  )}

                  <button
                    onClick={handleCarrierPullSync}
                    disabled={isPullSyncing}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isPullSyncing ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        Đang đồng bộ Delta Sweep sỉ...
                      </>
                    ) : (
                      <>
                        <RefreshCw className="w-4 h-4" />
                        Kích hoạt đồng bộ {selectedCarrier} ngay
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Scraper Card */}
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <Cpu className="w-5 h-5 text-amber-500" />
                    <h3 className="font-sans font-bold text-slate-800 text-sm">
                      Kích hoạt Thu thập tự động (Scraper Trigger)
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                    Trình cào bóc tách HTML tự động kết nối nguồn sỉ SimThangLong để quét số điện thoại thực tế ngoài thị trường. Cấu hình selectors nằm tại Trụ cột 2.
                  </p>

                  {scraperLogs.length > 0 && (
                    <div className="bg-slate-900 text-slate-300 font-mono text-[10px] p-3 rounded-xl max-h-[140px] overflow-y-auto space-y-1 mb-4 leading-relaxed">
                      {scraperLogs.map((log, i) => (
                        <div key={i}>{log}</div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  {scraperMessage && (
                    <div className={`p-3.5 rounded-xl text-xs flex gap-2 ${scraperMessage.type === "success" ? "bg-emerald-50 text-emerald-800 border border-emerald-100" : "bg-red-50 text-red-800 border border-red-100"}`}>
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{scraperMessage.text}</span>
                    </div>
                  )}

                  <button
                    onClick={handleTriggerScraper}
                    disabled={isScraping}
                    className="w-full bg-slate-800 hover:bg-slate-950 text-white font-bold py-3 rounded-xl text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isScraping ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        Đang thực thi Crawling ngầm...
                      </>
                    ) : (
                      <>
                        <PlayIcon className="w-4 h-4" />
                        Kích hoạt quét SimThangLong ngay
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Manual Import Box */}
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs">
              <div className="flex items-center gap-2 mb-3">
                <UploadCloud className="w-5 h-5 text-emerald-600" />
                <h3 className="font-sans font-bold text-slate-800 text-sm">
                  Nhập kho thủ công (CSV / Text Manual Import)
                </h3>
              </div>
              <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                Hệ thống hỗ trợ phân tích định dạng dán tự do (Smart Text Parser) tối đa 5 trường. Bạn có thể dán định dạng danh sách số điện thoại, giá tiền, mạng sòng phẳng, loại, trạng thái. Ví dụ: <code className="bg-slate-100 px-1 py-0.5 font-mono text-[11px] rounded text-red-600">0988888888, 1500000, Viettel, Tứ Quý, Đã bán</code> hoặc Excel paste.
              </p>

              {/* Template guide */}
              <div className="mb-5 bg-slate-50 border border-slate-200/50 rounded-xl p-4.5">
                <span className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-emerald-600" /> Cấu trúc các trường dữ liệu cần nhập (Cách nhau bởi dấu phẩy, chấm phẩy hoặc tab)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs">
                  <div className="p-3 bg-white border border-slate-200/60 rounded-xl shadow-2xs">
                    <div className="font-bold text-slate-800 flex items-center gap-1">
                      <span className="w-4 h-4 bg-emerald-100 text-emerald-800 rounded-full flex items-center justify-center text-[10px] font-mono">1</span>
                      Số thuê bao
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-normal">Bắt buộc. Chứa 9-11 chữ số.</p>
                    <div className="font-mono text-[10px] text-rose-600 mt-2 bg-rose-50/50 px-1.5 py-0.5 rounded-md inline-block border border-rose-100/50">0912123456</div>
                  </div>
                  
                  <div className="p-3 bg-white border border-slate-200/60 rounded-xl shadow-2xs">
                    <div className="font-bold text-slate-800 flex items-center gap-1">
                      <span className="w-4 h-4 bg-emerald-100 text-emerald-800 rounded-full flex items-center justify-center text-[10px] font-mono">2</span>
                      Giá bán (VNĐ)
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-normal">Bắt buộc. Tự động lược bỏ chữ.</p>
                    <div className="font-mono text-[10px] text-emerald-600 mt-2 bg-emerald-50/50 px-1.5 py-0.5 rounded-md inline-block border border-emerald-100/50">450,000</div>
                  </div>

                  <div className="p-3 bg-white border border-slate-200/60 rounded-xl shadow-2xs">
                    <div className="font-bold text-slate-800 flex items-center gap-1">
                      <span className="w-4 h-4 bg-blue-100 text-blue-800 rounded-full flex items-center justify-center text-[10px] font-mono">3</span>
                      Nhà mạng
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-normal">Tùy chọn. Tự nhận dạng nếu trống.</p>
                    <div className="font-mono text-[10px] text-blue-600 mt-2 bg-blue-50/50 px-1.5 py-0.5 rounded-md inline-block border border-blue-100/50">Vinaphone</div>
                  </div>

                  <div className="p-3 bg-white border border-slate-200/60 rounded-xl shadow-2xs">
                    <div className="font-bold text-slate-800 flex items-center gap-1">
                      <span className="w-4 h-4 bg-indigo-100 text-indigo-800 rounded-full flex items-center justify-center text-[10px] font-mono">4</span>
                      Thể loại SIM
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-normal">Tùy chọn. Tự phân loại nếu trống.</p>
                    <div className="font-mono text-[10px] text-indigo-600 mt-2 bg-indigo-50/50 px-1.5 py-0.5 rounded-md inline-block border border-indigo-100/50">Tam Hoa</div>
                  </div>

                  <div className="p-3 bg-white border border-slate-200/60 rounded-xl shadow-2xs">
                    <div className="font-bold text-slate-800 flex items-center gap-1">
                      <span className="w-4 h-4 bg-amber-100 text-amber-800 rounded-full flex items-center justify-center text-[10px] font-mono">5</span>
                      Trạng thái
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-normal">Tùy chọn. Nhập "Đã bán/Đã xóa/Inactive" để hủy kho.</p>
                    <div className="font-mono text-[10px] text-amber-600 mt-2 bg-amber-50/50 px-1.5 py-0.5 rounded-md inline-block border border-amber-100/50">Đã bán</div>
                  </div>
                </div>

                <div className="mt-3.5 pt-3.5 border-t border-slate-200/60 flex flex-wrap gap-x-4 gap-y-2 items-center text-[11px] text-slate-500">
                  <span>
                    <strong>Kí tự phân tách được hỗ trợ:</strong> Dấu phẩy (<code className="font-mono font-bold bg-slate-200/60 px-1 py-0.5 rounded">,</code>), Chấm phẩy (<code className="font-mono font-bold bg-slate-200/60 px-1 py-0.5 rounded">;</code>), Khớp gạch dọc (<code className="font-mono font-bold bg-slate-200/60 px-1 py-0.5 rounded">|</code>) hoặc phím <code className="font-mono font-bold bg-slate-200/60 px-1 py-0.5 rounded">Tab</code>.
                  </span>
                  <button 
                    type="button"
                    onClick={() => setRawTextData("0912123456, 450000, Vinaphone, Tam Hoa, Còn hàng\n0988888888, 15000000, Viettel, Tứ Quý, Đã bán\n0909998888, 5000000, Mobifone, Lộc Phát, Inactive")}
                    className="ml-auto text-emerald-600 hover:text-emerald-700 font-bold flex items-center gap-1 transition-colors cursor-pointer text-xs bg-emerald-50 hover:bg-emerald-100/80 px-2.5 py-1 rounded-lg border border-emerald-200/50"
                  >
                    <CheckCircle className="w-3.5 h-3.5" /> Dán dữ liệu mẫu nhanh
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                <textarea
                  value={rawTextData}
                  onChange={(e) => setRawTextData(e.target.value)}
                  placeholder="Dán dữ liệu dòng sòng phẳng tại đây...&#10;0912123456, 450000, Vinaphone, Tam Hoa, Còn hàng&#10;0909998888, 5000000, Mobifone, Tứ Quý, Đã bán"
                  className="w-full h-32 bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-mono focus:outline-none focus:border-[#003366] leading-relaxed"
                />

                {importError && (
                  <div className="p-3 bg-red-50 text-red-800 text-xs rounded-xl border border-red-100">
                    {importError}
                  </div>
                )}

                {importResult && (
                  <div className="p-3 bg-emerald-50 text-emerald-800 text-xs rounded-xl border border-emerald-100 space-y-1">
                    <div className="font-bold">Đã hoàn thành nhập kho sòng phẳng:</div>
                    <div>• Đã thêm mới: <span className="font-bold">{importResult.added}</span> SIM</div>
                    <div>• Đã bán / Đã xóa / Inactive (Chuyển lưu trữ): <span className="font-bold text-rose-600">{importResult.deleted || 0}</span> SIM</div>
                    <div>• Dòng bị bỏ qua do lỗi: <span className="font-bold">{importResult.skipped}</span> dòng</div>
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    onClick={handleManualImport}
                    disabled={isImporting || !rawTextData.trim()}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-2.5 rounded-xl text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isImporting ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        Đang phân tích & lưu DB...
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        Đẩy danh sách vào kho số sòng phẳng
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: QUẢN LÝ ĐẠI LÝ */}
        {activeTab === "agents" && (
          <div className="animate-fadeIn">
            <AgentProfileView
              activeRole={activeRole}
              onChangeRole={onChangeRole}
              agents={agents}
              onUpdateAgent={onUpdateAgent}
            />
          </div>
        )}

        {/* TAB 3: BÁO CÁO DOANH THU */}
        {activeTab === "reports" && (
          <div className="animate-fadeIn">
            <ReportsView />
          </div>
        )}

        {/* TAB 4: BẢO TRÌ & SEEDING */}
        {activeTab === "maintenance" && (
          <div className="space-y-6 max-w-4xl">
            <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-4 text-xs text-yellow-800 flex gap-2.5">
              <ShieldAlert className="w-5 h-5 text-yellow-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold mb-1">CẢNH BÁO BẢO TRÌ CƠ SỞ DỮ LIỆU</p>
                <p className="leading-relaxed">
                  Khu vực này can thiệp và ghi đè trực tiếp lên cơ sở dữ liệu PostgreSQL / Cloud SQL thực tế. Tất cả thao tác yêu cầu nhập đúng mật khẩu xác thực của quản trị viên (Admin Password).
                </p>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-600">MẬT KHẨU XÁC THỰC ADMIN:</label>
                <input
                  type="password"
                  value={dbPassword}
                  onChange={(e) => setDbPassword(e.target.value)}
                  placeholder="Nhập mật khẩu xác thực quản trị (ví dụ: admin123)"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-[#003366]"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                {/* Seed Box */}
                <div className="border border-slate-100 p-4 rounded-xl space-y-4">
                  <div className="flex items-center gap-1.5 text-[#003366] font-bold text-xs">
                    <Sparkles className="w-4 h-4 text-amber-500" /> BƠM SIM MẪU (DATABASE SEEDING)
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Khởi tạo ngẫu nhiên từ 500 đến 10,000 SIM với đầy đủ các mạng (Viettel, Vina, Mobi...) và các dạng số phong thủy tài lộc để kiểm thử thuật toán và bộ lọc.
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={generateCount}
                      onChange={(e) => setGenerateCount(e.target.value)}
                      placeholder="Số lượng SIM muốn tạo"
                      className="w-1/2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:outline-none"
                    />
                    <button
                      onClick={handleGenerateSims}
                      disabled={isGenerating}
                      className="w-1/2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-1.5 rounded-xl text-[11px] cursor-pointer disabled:opacity-50"
                    >
                      {isGenerating ? "Đang sinh SIM ngầm..." : "Bơm SIM Ngay"}
                    </button>
                  </div>
                </div>

                {/* Reset Box */}
                <div className="border border-red-100 p-4 rounded-xl bg-red-50/20 space-y-4">
                  <div className="flex items-center gap-1.5 text-red-600 font-bold text-xs">
                    <Trash2 className="w-4 h-4" /> RESET KHO SỐ VÀ ĐƠN HÀNG
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Xóa sạch toàn bộ SIM số hiện tại và lịch sử đặt hàng, đồng thời tái lập cấu hình mặc định ban đầu của VietSim sòng phẳng.
                  </p>
                  <button
                    onClick={handleResetDb}
                    disabled={isResetting}
                    className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2 rounded-xl text-[11px] cursor-pointer disabled:opacity-50"
                  >
                    {isResetting ? "Đang làm sạch..." : "Làm sạch & Tái lập ngay"}
                  </button>
                </div>
              </div>

              {maintenanceStatus && (
                <div className="p-3 bg-blue-50 text-blue-800 text-xs rounded-xl border border-blue-100 font-semibold leading-relaxed">
                  {maintenanceStatus}
                </div>
              )}

              {maintenanceError && (
                <div className="p-3 bg-red-50 text-red-800 text-xs rounded-xl border border-red-100 font-semibold leading-relaxed">
                  {maintenanceError}
                </div>
              )}

              {generationProgress && (
                <div className="bg-slate-900 text-slate-200 p-4 rounded-xl font-mono text-[10px] space-y-1.5 shadow-md">
                  <div className="flex justify-between border-b border-slate-800 pb-1.5 mb-1.5 font-bold">
                    <span>TIẾN TRÌNH GENERATION</span>
                    <span className="text-amber-400">Task: {generationProgress.id}</span>
                  </div>
                  <div>Trạng thái: <span className={generationProgress.status === "completed" ? "text-emerald-400" : "text-amber-400 animate-pulse"}>{generationProgress.status.toUpperCase()}</span></div>
                  <div>Đã nạp thành công: <span className="text-blue-400">{generationProgress.inserted.toLocaleString()} / {generationProgress.target.toLocaleString()} SIM</span></div>
                  <div>Thời gian: {generationProgress.durationMs}ms</div>
                  <div className="w-full bg-slate-800 rounded-full h-1.5 mt-2 overflow-hidden">
                    <div 
                      className="bg-blue-500 h-1.5 transition-all duration-300" 
                      style={{ width: `${Math.min(100, (generationProgress.inserted / generationProgress.target) * 100)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: NHẬT KÝ ĐỒNG BỘ */}
        {activeTab === "logs" && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-sans font-bold text-slate-800 text-sm">
                Nhật ký Đồng bộ & Tích hợp Đối tác (Carrier Activation Audit Trail)
              </h3>
              <button
                onClick={fetchCarrierLogs}
                disabled={isLoadingLogs}
                className="text-slate-500 hover:text-slate-800 p-1.5 bg-white border border-slate-200 rounded-lg flex items-center gap-1 text-[11px] cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3 h-3 ${isLoadingLogs ? 'animate-spin' : ''}`} /> Làm mới
              </button>
            </div>

            {isLoadingLogs ? (
              <div className="flex flex-col items-center justify-center p-12 text-slate-400 space-y-2">
                <RefreshCw className="w-6 h-6 animate-spin text-slate-300" />
                <span className="text-xs">Đang tải lịch sử từ Database...</span>
              </div>
            ) : carrierLogs.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center text-slate-400 text-xs">
                Chưa phát sinh nhật ký đồng bộ hoặc kích hoạt sim số nào trong CSDL.
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 border-b border-slate-100 font-bold">
                        <th className="p-3">Thời gian</th>
                        <th className="p-3">Số SIM</th>
                        <th className="p-3">Hành động</th>
                        <th className="p-3">Trạng thái</th>
                        <th className="p-3">Chi tiết nghiệp vụ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {carrierLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-slate-50/60 font-medium">
                          <td className="p-3 text-[10px] font-mono text-slate-500">
                            {log.created_at ? new Date(log.created_at).toLocaleString("vi-VN") : "Hệ thống"}
                          </td>
                          <td className="p-3 font-mono font-bold text-slate-700">
                            {log.sim_number || "—"}
                          </td>
                          <td className="p-3">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 uppercase">
                              {log.action}
                            </span>
                          </td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              log.status === "success" || log.status === "activated" || log.status === "completed"
                                ? "bg-emerald-50 text-emerald-700" 
                                : log.status === "failed" || log.status === "error"
                                  ? "bg-red-50 text-red-700"
                                  : "bg-amber-50 text-amber-700"
                            }`}>
                              {log.status}
                            </span>
                          </td>
                          <td className="p-3 text-slate-600 text-[11px] leading-relaxed max-w-sm truncate" title={log.details}>
                            {log.details}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 6: SIM ĐÃ XÓA (THÙNG RÁC) */}
        {activeTab === "deleted" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  <Trash2 className="w-4 h-4 text-rose-500" /> Bảng Lưu trữ SIM Đã bán / Đã xóa
                </h3>
                <p className="text-[11px] text-slate-500 mt-1">
                  Toàn bộ SIM bị xóa do đồng bộ Delta hoặc đánh dấu trạng thái Đã bán/Đã xóa/Inactive từ nhập kho thủ công được di dời sòng phẳng tại đây để đối soát và tránh mất dấu dữ liệu.
                </p>
              </div>
              <button
                onClick={() => fetchDeletedSims(1)}
                disabled={isFetchingDeleted}
                className="text-slate-500 hover:text-slate-800 p-1.5 bg-white border border-slate-200 rounded-lg flex items-center gap-1 text-[11px] cursor-pointer disabled:opacity-50 font-bold shrink-0"
              >
                <RefreshCw className={`w-3 h-3 ${isFetchingDeleted ? 'animate-spin' : ''}`} /> Tải lại danh sách
              </button>
            </div>

            {/* Filter controls */}
            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-3xs flex flex-col sm:flex-row gap-3 items-center justify-between">
              <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                <input
                  type="text"
                  value={deletedSearch}
                  onChange={(e) => {
                    setDeletedSearch(e.target.value);
                    fetchDeletedSims(1, e.target.value, deletedCarrier);
                  }}
                  placeholder="Tìm số SIM đã xóa..."
                  className="bg-slate-50 border border-slate-200 text-xs px-3.5 py-1.5 rounded-xl font-mono focus:outline-none focus:border-blue-500 w-full sm:w-48"
                />

                <select
                  value={deletedCarrier}
                  onChange={(e) => {
                    setDeletedCarrier(e.target.value);
                  }}
                  className="bg-slate-50 border border-slate-200 text-xs px-3.5 py-1.5 rounded-xl focus:outline-none focus:border-blue-500"
                >
                  <option value="All">Tất cả Nhà mạng</option>
                  <option value="Viettel">Viettel</option>
                  <option value="Vinaphone">Vinaphone</option>
                  <option value="Mobifone">Mobifone</option>
                  <option value="Vietnamobile">Vietnamobile</option>
                  <option value="Itelecom">Itelecom</option>
                  <option value="Wintel">Wintel</option>
                </select>
              </div>

              <div className="text-[11px] text-slate-500">
                Tổng số SIM đã xóa: <span className="font-bold text-rose-600">{deletedTotalCount}</span> số
              </div>
            </div>

            {isFetchingDeleted ? (
              <div className="flex flex-col items-center justify-center p-12 text-slate-400 space-y-2">
                <RefreshCw className="w-6 h-6 animate-spin text-slate-300" />
                <span className="text-xs">Đang tải lịch sử từ Database...</span>
              </div>
            ) : deletedSimsList.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center text-slate-400 text-xs">
                Chưa có SIM nào bị xóa/bán trong kho lưu trữ đối soát hoặc không tìm thấy dữ liệu khớp.
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-xs space-y-4 p-1">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 border-b border-slate-100 font-bold">
                        <th className="p-3">Thời gian xóa</th>
                        <th className="p-3">Số SIM</th>
                        <th className="p-3">Nhà mạng</th>
                        <th className="p-3 text-right">Giá gốc (VNĐ)</th>
                        <th className="p-3">Thể loại</th>
                        <th className="p-3">Lý do xóa / Thu hồi</th>
                        <th className="p-3">Nguồn / Admin</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {deletedSimsList.map((sim) => (
                        <tr key={sim.id} className="hover:bg-slate-50/60 font-medium">
                          <td className="p-3 text-[10px] font-mono text-slate-500">
                            {sim.deletedAt ? new Date(sim.deletedAt).toLocaleString("vi-VN") : "Hệ thống"}
                          </td>
                          <td className="p-3 font-mono font-bold text-slate-800 text-sm">
                            {sim.number}
                          </td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              sim.carrier === "Viettel" 
                                ? "bg-red-50 text-red-600 border border-red-100" 
                                : sim.carrier === "Vinaphone"
                                  ? "bg-blue-50 text-blue-600 border border-blue-100"
                                  : sim.carrier === "Mobifone"
                                    ? "bg-amber-50 text-amber-600 border border-amber-100"
                                    : "bg-slate-50 text-slate-600 border border-slate-100"
                            }`}>
                              {sim.carrier}
                            </span>
                          </td>
                          <td className="p-3 text-right font-mono text-slate-700 font-bold">
                            {sim.price?.toLocaleString("vi-VN")}đ
                          </td>
                          <td className="p-3 text-slate-600">
                            {sim.category || "Thường"}
                          </td>
                          <td className="p-3 text-rose-700 text-[11px] leading-relaxed max-w-xs" title={sim.reason}>
                            {sim.reason}
                          </td>
                          <td className="p-3 text-slate-500 text-[10px] font-mono">
                            {sim.syncSource || "Hệ thống"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                {deletedTotalPages > 1 && (
                  <div className="flex items-center justify-between pt-4 px-3 pb-3 border-t border-slate-100 text-xs">
                    <button
                      onClick={() => {
                        if (deletedPage > 1) fetchDeletedSims(deletedPage - 1);
                      }}
                      disabled={deletedPage === 1}
                      className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors disabled:opacity-50 cursor-pointer font-bold"
                    >
                      Trang trước
                    </button>
                    <span className="text-slate-500">
                      Trang <span className="font-bold text-slate-800">{deletedPage}</span> / {deletedTotalPages}
                    </span>
                    <button
                      onClick={() => {
                        if (deletedPage < deletedTotalPages) fetchDeletedSims(deletedPage + 1);
                      }}
                      disabled={deletedPage === deletedTotalPages}
                      className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors disabled:opacity-50 cursor-pointer font-bold"
                    >
                      Trang sau
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// Simple Play Icon wrapper for lucide compatibility
function PlayIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="6 3 20 12 6 21 6 3" />
    </svg>
  );
}
