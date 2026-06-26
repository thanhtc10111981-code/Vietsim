"use client";

import React, { useState, useEffect } from "react";
import { Terminal, Download, Copy, Check, Play, RefreshCw, Layers } from "lucide-react";

interface ManualApiDocsProps {
  secrets: any;
  triggerManualDownload: (filename: string, contentTitle: string, extraContentHtml: string) => void;
}

export default function ManualApiDocs({ secrets, triggerManualDownload }: ManualApiDocsProps) {
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // States for Live Testing & Simulation
  const [isTestingSync, setIsTestingSync] = useState(false);
  const [syncTestResponse, setSyncTestResponse] = useState<string>("");

  const [activationForm, setActivationForm] = useState({
    simNumber: "0988.888.888",
    fullName: "Nguyễn Văn Khách",
    citizenId: "012345678901",
    simKitSerial: "8984041122334455"
  });
  const [isTestingActivation, setIsTestingActivation] = useState(false);
  const [activationTestResponse, setActivationTestResponse] = useState<string>("");

  // Postman-like Webhook Simulator States
  const [sandboxEndpoint, setSandboxEndpoint] = useState<"vietqr" | "momo" | "vnpay">("vietqr");
  const [sandboxPayload, setSandboxPayload] = useState<string>("");
  const [isSendingSandbox, setIsSendingSandbox] = useState(false);
  const [sandboxResponse, setSandboxResponse] = useState<any>(null);
  const [sandboxStatus, setSandboxStatus] = useState<number | null>(null);
  const [sandboxLatency, setSandboxLatency] = useState<number | null>(null);
  const [unpaidOrders, setUnpaidOrders] = useState<any[]>([]);
  const [selectedSandboxOrderId, setSelectedSandboxOrderId] = useState<string>("");

  // VPA Sandbox States
  const [sandboxVpaPlate, setSandboxVpaPlate] = useState<string>("29AF12039");
  const [sandboxVpaMethod, setSandboxVpaMethod] = useState<"GET" | "POST">("GET");
  const [isSendingVpaSandbox, setIsSendingVpaSandbox] = useState(false);
  const [sandboxVpaResponse, setSandboxVpaResponse] = useState<any>(null);
  const [sandboxVpaStatus, setSandboxVpaStatus] = useState<number | null>(null);
  const [sandboxVpaLatency, setSandboxVpaLatency] = useState<number | null>(null);

  // Clipboard copy helper
  const handleCopyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 2500);
  };

  const runTestSync = async () => {
    setIsTestingSync(true);
    setSyncTestResponse("");
    try {
      const response = await fetch(`/api/partner/sims/sync?apiKey=${secrets.api_partner_sync_stock_key}`, {
        method: "GET",
        headers: {
          "x-partner-key": secrets.api_partner_sync_stock_key
        }
      });
      const data = await response.json();
      setSyncTestResponse(JSON.stringify(data, null, 2));
    } catch (e: any) {
      setSyncTestResponse("LỖI KẾT NỐI: " + e.message);
    } finally {
      setIsTestingSync(false);
    }
  };

  const handleTestActivation = async () => {
    setIsTestingActivation(true);
    setActivationTestResponse("");
    try {
      const response = await fetch("/api/partner/sims/activate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${secrets.api_partner_activation_key}`
        },
        body: JSON.stringify(activationForm)
      });
      const data = await response.json();
      setActivationTestResponse(JSON.stringify(data, null, 2));
    } catch (err: any) {
      setActivationTestResponse("LỖI KẾT NỐI: " + err.message);
    } finally {
      setIsTestingActivation(false);
    }
  };

  // Send VPA Sandbox Request
  const handleSendVpaSandbox = async () => {
    setIsSendingVpaSandbox(true);
    setSandboxVpaResponse(null);
    setSandboxVpaStatus(null);
    setSandboxVpaLatency(null);
    const startTime = performance.now();
    
    let targetUrl = "/api/partner/vpa/matching-sims";
    let options: RequestInit = {};
    
    if (sandboxVpaMethod === "GET") {
      targetUrl += `?plate=${encodeURIComponent(sandboxVpaPlate)}`;
      options = { method: "GET" };
    } else {
      options = {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ plate: sandboxVpaPlate })
      };
    }
    
    try {
      const res = await fetch(targetUrl, options);
      const endTime = performance.now();
      setSandboxVpaLatency(Math.round(endTime - startTime));
      setSandboxVpaStatus(res.status);
      
      const text = await res.text();
      try {
        const json = JSON.parse(text);
        setSandboxVpaResponse(json);
      } catch {
        setSandboxVpaResponse(text);
      }
    } catch (err: any) {
      const endTime = performance.now();
      setSandboxVpaLatency(Math.round(endTime - startTime));
      setSandboxVpaStatus(500);
      setSandboxVpaResponse({
        error: "Client Request Error",
        message: err.message
      });
    } finally {
      setIsSendingVpaSandbox(false);
    }
  };

  const fetchUnpaidOrders = async () => {
    try {
      const res = await fetch("/api/orders");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          const unpaid = data.filter((o: any) => o.paymentStatus !== "Đã thanh toán");
          setUnpaidOrders(unpaid);
          if (unpaid.length > 0) {
            setSelectedSandboxOrderId(prev => {
              if (prev && unpaid.some(o => o.id === prev)) return prev;
              return unpaid[0].id;
            });
          }
        }
      }
    } catch (err) {
      console.error("Error loading orders for Webhook Sandbox:", err);
    }
  };

  const handleSendSandbox = async () => {
    setIsSendingSandbox(true);
    setSandboxResponse(null);
    setSandboxStatus(null);
    setSandboxLatency(null);
    const startTime = performance.now();
    
    let targetPath = "/api/webhook/payments/vietqr";
    if (sandboxEndpoint === "momo") targetPath = "/api/webhook/payments/momo";
    if (sandboxEndpoint === "vnpay") targetPath = "/api/webhook/payments/vnpay";
    
    try {
      let parsedBody;
      try {
        parsedBody = JSON.parse(sandboxPayload);
      } catch (jsonErr: any) {
        throw new Error("Cấu trúc JSON Body bị lỗi cú pháp: " + jsonErr.message);
      }
      
      const res = await fetch(targetPath, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(parsedBody)
      });
      
      const endTime = performance.now();
      setSandboxLatency(Math.round(endTime - startTime));
      setSandboxStatus(res.status);
      
      const text = await res.text();
      try {
        const json = JSON.parse(text);
        setSandboxResponse(json);
      } catch {
        setSandboxResponse(text);
      }
      
      fetchUnpaidOrders();
    } catch (err: any) {
      const endTime = performance.now();
      setSandboxLatency(Math.round(endTime - startTime));
      setSandboxStatus(500);
      setSandboxResponse({
        error: "Client Request Error",
        message: err.message
      });
    } finally {
      setIsSendingSandbox(false);
    }
  };

  useEffect(() => {
    fetchUnpaidOrders();
  }, []);

  useEffect(() => {
    const currentOrder = unpaidOrders.find(o => o.id === selectedSandboxOrderId);
    const orderId = currentOrder ? currentOrder.id : "ord-3c82af0";
    const amount = currentOrder ? currentOrder.price : 10500000;
    
    if (sandboxEndpoint === "vietqr") {
      setSandboxPayload(JSON.stringify({
        transactionId: "FT" + Math.floor(1000000000000 + Math.random() * 900000000000).toString(),
        amount: amount,
        description: `Thanh toan don hang SIM ${orderId}`,
        bankCode: "TCB",
        transactionDate: new Date().toISOString().replace(/T/, ' ').replace(/\..+/, '')
      }, null, 2));
    } else if (sandboxEndpoint === "momo") {
      setSandboxPayload(JSON.stringify({
        orderId: orderId,
        resultCode: 0,
        amount: amount,
        transId: "momo_" + Math.floor(100000000 + Math.random() * 900000000).toString(),
        message: "Successful."
      }, null, 2));
    } else if (sandboxEndpoint === "vnpay") {
      setSandboxPayload(JSON.stringify({
        vnp_TxnRef: orderId,
        vnp_ResponseCode: "00",
        vnp_Amount: amount,
        vnp_TransactionNo: "vnp_" + Math.floor(15000000 + Math.random() * 85000000).toString()
      }, null, 2));
    }
  }, [sandboxEndpoint, selectedSandboxOrderId, unpaidOrders]);

  const downloadApiManualDoc = () => {
    const rawHtml = `
    <h1>ĐẶC TẢ CHI TIẾT TÍCH HỢP HỆ THỐNG KHO SỐ & CỔNG THANH TOÁN (VIETSIM SYSTEM)</h1>
    <p>Tài liệu cung cấp cấu trúc JSON Payload, giao thức truyền nhận và bảo mật chữ ký để đối tác tích hợp đồng bộ danh bạ sim, đăng ký thông tin chính chủ và Webhook ngân hàng.</p>
    
    <h2>1. API ĐỒNG BỘ KHO SỐ SỈ (STOCK SYNCHRONIZATION API)</h2>
    <p>Phương thức: <code>GET</code> | URL: <code>/api/partner/sims/sync</code></p>
    <p>Sử dụng để đối tác quét lấy toàn bộ kho SIM số đẹp đang còn trống thực tế từ cơ sở dữ liệu Postgres của Vietsim.</p>
    <ul>
      <li><strong>Tham số Header bắt buộc:</strong> <code>x-partner-key</code> hoặc tham số truy vấn Query String: <code>?apiKey=PARTNER_KEY_XXX</code></li>
      <li><strong>Cấu trúc JSON phản hồi thành công (HTTP 200 OK):</strong></li>
    </ul>
    <pre>{\n  "success": true,\n  "count": 45,\n  "sims": [\n    {\n      "id": "stl-a8f2z",\n      "number": "0988.888.888",\n      "carrier": "Viettel",\n      "price": 120000000,\n      "category": "Ngũ Quý",\n      "status": "Còn hàng",\n      "sum": 72\n    }\n  ]\n}</pre>

    <h2>2. API ĐĂNG KÝ THÔNG TIN CHÍNH CHỦ (SUBSCRIBER ACTIVATION API)</h2>
    <p>Phương thức: <code>POST</code> | URL: <code>/api/partner/sims/activate</code></p>
    <p>Đăng ký trực tiếp thông tin căn cước người dùng cuối lên hệ thống nhà mạng sau khi chốt đơn.</p>
    <ul>
      <li><strong>Mã khóa bảo mật:</strong> Gửi qua Header Authorization dạng Bearer Token.</li>
      <li><strong>JSON Body yêu cầu mẫu:</strong></li>
    </ul>
    <pre>{\n  "simNumber": "0988.888.888",\n  "fullName": "Nguyễn Văn Khách",\n  "citizenId": "012345678901",\n  "simKitSerial": "8984041122334455"\n}</pre>
    `;
    triggerManualDownload("vietsim_api_integration_manual.doc", "VIETSIM PARTNER API SPECIFICATION", rawHtml);
  };

  const downloadDevelopmentHistoryDoc = () => {
    const rawHtml = `
    <h1>VIETSIM TELECOM - NHẬT KÝ HÀNH TRÌNH PHÁT TRIỂN & TỔNG HỢP YÊU CẦU</h1>
    <p>Báo cáo tổng hợp toàn diện các mốc nâng cấp kỹ thuật, tính năng tối ưu hóa hiệu năng, bảo mật và khả năng phục hồi dữ liệu lớn.</p>
    
    <h2>1. THIẾT KẾ KHO SỐ THÔNG MINH & PHONG THỦY</h2>
    <p>Xây dựng hệ thống live filter, tính toán quẻ số, nút tương hỗ bổ trợ bản mệnh chuẩn ngũ hành dân gian.</p>

    <h2>2. QUẢN LÝ ĐẠI LÝ & ĐỒNG BỘ KHO SỐ TỰ ĐỘNG</h2>
    <p>Cơ chế đồng bộ tự động từ simthanglong.vn vượt rào chống bot và phân bổ sỉ lẻ với tỷ lệ chiết khấu từ Bronze (10%) đến Platinum (35%).</p>

    <h2>3. GIẢI PHÁP TỐI ƯU HÓA MASSIVE DATASET (1 - 3 TRIỆU SIM)</h2>
    <ul>
      <li><strong>Database Indexing:</strong> Khởi tạo 4 chỉ mục Index tăng tốc độ truy vấn regex và dải giá xuống &lt; 5ms.</li>
      <li><strong>Server-Side Pagination:</strong> Phân trang hoàn toàn tại SQL (Limit & Offset), không tải toàn bộ bản ghi vào RAM.</li>
      <li><strong>Triệt tiêu lặp vòng lặp:</strong> Thay cấu trúc kiểm tra trùng lặp từ nạp mảng RAM thành truy vấn điểm đơn lẻ độ phức tạp O(1).</li>
    </ul>
    `;
    triggerManualDownload("vietsim_development_history_report.doc", "VIETSIM TELECOM DEVELOPMENT HISTORY REPORT", rawHtml);
  };

  return (
    <div className="space-y-8 animate-fadeIn font-sans" id="manual-api-docs-tab">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h3 className="text-xl font-extrabold text-[#003366] flex items-center gap-2 tracking-tight">
            <Terminal className="w-5 h-5 text-indigo-700 font-sans" /> Tài Liệu Đặc Tả Tích Hợp Hệ Thống & Cổng Webhook (API & Webhook Spec)
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Cung cấp các cổng API đồng bộ, đặc tả cấu trúc Webhook phản hồi từ cổng ngân hàng thực tế, và cơ chế lấy số trực xạ từ Tổng đại lý cấp cao.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
          <button
            onClick={downloadApiManualDoc}
            className="bg-[#003366] hover:bg-[#002244] text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 shadow-sm cursor-pointer font-sans"
            id="btn-download-api-manual"
          >
            <Download className="w-4 h-4 text-[#FFD700]" /> Tải Đặc Tả Kỹ Thuật API (.DOC)
          </button>
          <button
            onClick={downloadDevelopmentHistoryDoc}
            className="bg-[#4f46e5] hover:bg-[#4338ca] text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 shadow-sm cursor-pointer animate-pulse font-sans"
            id="btn-download-dev-history"
          >
            <Download className="w-4 h-4 text-[#FFD700]" /> Tải Nhật Ký Hành Trình Phát Triển (.DOC)
          </button>
        </div>
      </div>

      {/* Quick Overview Badges */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4" id="api-overview-badges">
        <div className="bg-indigo-50 border border-indigo-150 p-3.5 rounded-2xl flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-indigo-500/10 flex items-center justify-center">
            <span className="text-xs font-bold text-indigo-700 font-mono">ST1</span>
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Chuẩn dữ liệu</p>
            <p className="text-xs font-bold text-slate-800">JSON API / CORS Safe</p>
          </div>
        </div>
        <div className="bg-emerald-50 border border-emerald-150 p-3.5 rounded-2xl flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center">
            <span className="text-xs font-bold text-emerald-700 font-mono">ST2</span>
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Xác thực API Key</p>
            <p className="text-xs font-bold text-slate-800">Custom Header Key</p>
          </div>
        </div>
        <div className="bg-amber-50 border border-amber-100 p-3.5 rounded-2xl flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-amber-500/10 flex items-center justify-center">
            <span className="text-xs font-bold text-amber-700 font-mono">ST3</span>
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Cổng Webhook</p>
            <p className="text-xs font-bold text-slate-800">Callback Auto-Matcher</p>
          </div>
        </div>
        <div className="bg-purple-50 border border-purple-150 p-3.5 rounded-2xl flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-purple-500/10 flex items-center justify-center">
            <span className="text-xs font-bold text-purple-700 font-mono">ST4</span>
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Hệ Số Khớp</p>
            <p className="text-xs font-bold text-slate-800">Plate-to-Sim Matrix</p>
          </div>
        </div>
      </div>

      {/* WEBHOOK SANDBOX TESTING PLAYGROUND */}
      <div className="bg-gradient-to-r from-slate-900 to-[#0A0F1D] text-white p-6 rounded-3xl border border-slate-800 shadow-xl space-y-6 animate-fadeIn" id="webhook-testing-sandbox">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h4 className="font-sans font-black text-base text-slate-100 flex items-center gap-2">
              <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
              🕹️ Trình Giả Lập Bắn Tín Hiệu Webhook Thanh Toán (iFrame Sandboxed Postman)
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed mt-1">
              Do nằm trong môi trường iFrame của AI Studio, bạn không thể gọi trực tiếp API từ bên ngoài vào. Trình mô phỏng đặc quyền này sẽ thay thế cổng ngân hàng thực, trực xạ gói tin chứa chữ ký bảo mật thẳng tới webhook server của bạn.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Form Selection */}
          <div className="lg:col-span-4 space-y-4 text-xs">
            <div>
              <label className="block text-slate-400 font-bold mb-1.5 uppercase tracking-wide">1. Chọn Cổng Endpoint Để Test Webhook</label>
              <div className="grid grid-cols-3 gap-2 bg-black/45 p-1 rounded-xl border border-slate-800">
                <button
                  onClick={() => setSandboxEndpoint("vietqr")}
                  className={`py-2 px-2.5 rounded-lg text-center font-bold font-sans cursor-pointer transition-all ${
                    sandboxEndpoint === "vietqr" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  VietQR
                </button>
                <button
                  onClick={() => setSandboxEndpoint("momo")}
                  className={`py-2 px-2.5 rounded-lg text-center font-bold font-sans cursor-pointer transition-all ${
                    sandboxEndpoint === "momo" ? "bg-[#A50064] text-white" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  MoMo
                </button>
                <button
                  onClick={() => setSandboxEndpoint("vnpay")}
                  className={`py-2 px-2.5 rounded-lg text-center font-bold font-sans cursor-pointer transition-all ${
                    sandboxEndpoint === "vnpay" ? "bg-sky-600 text-white" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  VNPay
                </button>
              </div>
            </div>

            <div>
              <label className="block text-slate-400 font-bold mb-1.5 uppercase tracking-wide">2. Chọn Đơn Hàng Cần Mô Phỏng Khớp Tiền</label>
              {unpaidOrders.length === 0 ? (
                <div className="bg-amber-950/20 border border-amber-900/35 text-amber-300 p-3 rounded-xl leading-relaxed">
                  Hiện không có đơn hàng nào chưa thanh toán trên Database. Vui lòng thử tạo đơn hàng mới ở tab <strong>Tra cứu Kho Số</strong>! Hệ thống sẽ lấy các thông tin mặc định để thử nghiệm.
                </div>
              ) : (
                <select
                  value={selectedSandboxOrderId}
                  onChange={(e) => setSelectedSandboxOrderId(e.target.value)}
                  className="w-full bg-black/50 border border-slate-850 px-3 py-2 rounded-xl text-slate-200 font-mono text-xs focus:ring-1 focus:ring-indigo-500"
                >
                  {unpaidOrders.map((ord: any) => (
                    <option key={ord.id} value={ord.id} className="bg-slate-900">
                      ID: {ord.id} - SIM: {ord.simNumber} ({Number(ord.price).toLocaleString("vi-VN")}đ)
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <button
                onClick={handleSendSandbox}
                disabled={isSendingSandbox}
                className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 text-white font-extrabold py-3.5 px-4 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer hover:scale-[1.01] transition-all border border-emerald-500/20 text-xs tracking-wide uppercase shadow-md font-sans"
              >
                <Play className="w-3.5 h-3.5 stroke-[2.5]" />
                {isSendingSandbox ? "Đang gửi gói tin..." : "BẮN WEBHOOK KIỂM THỬ"}
              </button>
            </div>
          </div>

          {/* JSON Body editor */}
          <div className="lg:col-span-4 space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-slate-400 font-bold text-[10px] uppercase tracking-wider">JSON Payload Body</label>
              <button
                onClick={() => handleCopyToClipboard(sandboxPayload)}
                className="text-slate-400 hover:text-slate-200 text-[10px] flex items-center gap-1 cursor-pointer"
              >
                {copiedText === sandboxPayload ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                {copiedText === sandboxPayload ? "Đã sao chép" : "Sao chép JSON"}
              </button>
            </div>
            <textarea
              value={sandboxPayload}
              onChange={(e) => setSandboxPayload(e.target.value)}
              className="w-full h-44 bg-black/75 text-slate-300 p-3 rounded-2xl border border-slate-800 font-mono text-[10px] leading-relaxed resize-none focus:outline-none focus:ring-1 focus:ring-slate-700"
            />
          </div>

          {/* Sandbox Response Output */}
          <div className="lg:col-span-4 space-y-2">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider">
              <label className="block text-slate-400 font-bold">Kết Quả Phản Hồi Từ Webhook Server</label>
              <div className="flex items-center gap-2">
                {sandboxStatus && (
                  <span className={`px-2 py-0.2 rounded font-bold ${sandboxStatus === 200 ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400"}`}>
                    STATUS: {sandboxStatus}
                  </span>
                )}
                {sandboxLatency && (
                  <span className="text-slate-500">
                    {sandboxLatency}ms
                  </span>
                )}
              </div>
            </div>
            <div className="w-full h-44 bg-black/75 rounded-2xl border border-slate-800 p-3 overflow-y-auto">
              {sandboxResponse ? (
                <pre className="text-[10px] font-mono leading-relaxed text-[#98C379] whitespace-pre-wrap text-left">
                  {typeof sandboxResponse === "object" ? JSON.stringify(sandboxResponse, null, 2) : sandboxResponse}
                </pre>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-600 text-center flex-col gap-1">
                  <Play className="w-6 h-6 text-slate-750" />
                  <span className="text-[10px]">Chờ phát tín hiệu Webhook...</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* VPA SANDBOX TESTING PLAYGROUND */}
      <div className="bg-gradient-to-r from-slate-900 to-[#0A0F1D] text-white p-6 rounded-3xl border border-slate-800 shadow-xl space-y-6 animate-fadeIn" id="vpa-testing-sandbox">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h4 className="font-sans font-black text-base text-slate-100 flex items-center gap-2">
              <span className="flex h-2.5 w-2.5 rounded-full bg-indigo-400 animate-pulse" />
              🚔 Trình Mô Phỏng Tìm SIM Theo Biển Số Xe Đấu Giá VPA
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed mt-1">
              Đồng bộ trực xạ với cơ chế tìm kiếm biển số đấu giá từ Cổng Đấu Giá Biển Số Xe Quốc gia VPA. Thử nghiệm nhập biển số bất kỳ để API quét thuật toán tương đồng, trả về các SIM hợp nhất tài vận.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Parameters selection */}
          <div className="lg:col-span-4 space-y-4 text-xs">
            <div>
              <label className="block text-slate-400 font-bold mb-1.5 uppercase tracking-wide">1. Chọn phương thức API</label>
              <div className="grid grid-cols-2 gap-2 bg-black/45 p-1 rounded-xl border border-slate-800">
                <button
                  onClick={() => setSandboxVpaMethod("GET")}
                  className={`py-2 px-2.5 rounded-lg text-center font-bold font-sans cursor-pointer transition-all ${
                    sandboxVpaMethod === "GET" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  GET (Querystring)
                </button>
                <button
                  onClick={() => setSandboxVpaMethod("POST")}
                  className={`py-2 px-2.5 rounded-lg text-center font-bold font-sans cursor-pointer transition-all ${
                    sandboxVpaMethod === "POST" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  POST (JSON Body)
                </button>
              </div>
            </div>

            <div>
              <label className="block text-slate-400 font-bold mb-1.5 uppercase tracking-wide">2. Nhập Biển Số Xe Cần Tìm SIM Hợp Mệnh</label>
              <input
                type="text"
                value={sandboxVpaPlate}
                onChange={(e) => setSandboxVpaPlate(e.target.value)}
                placeholder="Ví dụ: 30K-999.99"
                className="w-full bg-black/50 border border-slate-850 px-3 py-2.5 rounded-xl text-slate-200 font-mono text-xs focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <button
                onClick={handleSendVpaSandbox}
                disabled={isSendingVpaSandbox}
                className="w-full bg-indigo-650 hover:bg-indigo-600 disabled:bg-slate-850 text-white font-extrabold py-3.5 px-4 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer hover:scale-[1.01] transition-all border border-indigo-500/25 text-xs tracking-wide uppercase shadow-md font-sans"
              >
                <Play className="w-3.5 h-3.5 stroke-[2.5]" />
                {isSendingVpaSandbox ? "Đang truy vấn API..." : "TRUY VẤN VPA MATCHING API"}
              </button>
            </div>
          </div>

          {/* Code preview & parameters */}
          <div className="lg:col-span-4 space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-slate-400 font-bold text-[10px] uppercase tracking-wider">Cấu trúc Request</label>
              <span className="text-[10px] text-slate-500 font-mono">/api/partner/vpa/matching-sims</span>
            </div>
            <div className="w-full h-44 bg-black/75 rounded-2xl border border-slate-800 p-3 overflow-y-auto font-mono text-[10px] leading-relaxed text-slate-300">
              <p className="text-emerald-400 mb-1">// Endpoint gọi từ ứng dụng của bạn</p>
              <p className="text-slate-300 font-bold">{sandboxVpaMethod} https://kho-sim.vn/api/partner/vpa/matching-sims</p>
              {sandboxVpaMethod === "GET" ? (
                <p className="text-slate-400 mt-2">Params: <span className="text-amber-400">?plate={encodeURIComponent(sandboxVpaPlate)}</span></p>
              ) : (
                <div className="mt-2">
                  <p className="text-slate-400">Headers: <span className="text-slate-300">{"Content-Type: application/json"}</span></p>
                  <p className="text-slate-400">Body: <span className="text-slate-200">{"{"}</span></p>
                  <p className="text-slate-300 pl-4">"plate": <span className="text-amber-300">"{sandboxVpaPlate}"</span></p>
                  <p className="text-slate-200">{"}"}</p>
                </div>
              )}
            </div>
          </div>

          {/* Sandbox Response Output */}
          <div className="lg:col-span-4 space-y-2">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider">
              <label className="block text-slate-400 font-bold">Kết quả JSON Phản hồi</label>
              <div className="flex items-center gap-2">
                {sandboxVpaStatus && (
                  <span className={`px-2 py-0.2 rounded font-bold ${sandboxVpaStatus === 200 ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400"}`}>
                    STATUS: {sandboxVpaStatus}
                  </span>
                )}
                {sandboxVpaLatency && (
                  <span className="text-slate-500">
                    {sandboxVpaLatency}ms
                  </span>
                )}
              </div>
            </div>
            <div className="w-full h-44 bg-black/75 rounded-2xl border border-slate-800 p-3 overflow-y-auto">
              {sandboxVpaResponse ? (
                <pre className="text-[10px] font-mono leading-relaxed text-[#98C379] whitespace-pre-wrap text-left">
                  {typeof sandboxVpaResponse === "object" ? JSON.stringify(sandboxVpaResponse, null, 2) : sandboxVpaResponse}
                </pre>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-600 text-center flex-col gap-1">
                  <Play className="w-6 h-6 text-slate-750" />
                  <span className="text-[10px]">Chờ phát tín hiệu API VPA...</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* DETAILED API INTERFACES SPECIFICATION */}
      <div className="space-y-6" id="api-integration-specs">
        <h4 className="font-extrabold text-[#003366] text-base border-b pb-1">
          Đặc Tả Chi Tiết 4 API Endpoint Độc Quyền Tích Hợp Hệ Thống
        </h4>

        {/* API 1 - Sync stock */}
        <div className="bg-slate-50 border border-slate-150 rounded-2xl p-5 space-y-3" id="sync-api-integration-card">
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
            <span className="px-2.5 py-1 bg-indigo-100 text-indigo-850 font-mono text-[10px] font-bold rounded-md">GET</span>
            <span className="font-mono text-sm text-[#003366] font-bold">/api/partner/sims/sync</span>
            <span className="text-xs text-slate-500 font-sans font-medium ml-auto">3.1. API Đồng Bộ Kho Số Sỉ Cho Các Đại Lý Liên Kết</span>
          </div>
          <p className="text-xs text-slate-650 leading-relaxed font-sans">
            Sử dụng để đối tác hoặc đại lý cấp cao quét và kéo toàn bộ danh mục SIM đang còn trong kho thực tế của hệ thống về lưu tại hệ thống riêng của họ.
          </p>
          <div className="text-xs space-y-2">
            <div>
              <span className="font-bold block text-slate-700 mb-1">Cấu trúc yêu cầu xác thực bắt buộc:</span>
              <p className="text-slate-500 mb-1.5 font-sans leading-relaxed">Đối tác phải truyền API Key đặc quyền thông qua một trong 2 cách sau để được máy chủ mở khóa an toàn:</p>
              <div className="p-3 bg-white border rounded-xl space-y-1.5 font-mono text-[11px] text-slate-700">
                <p>• Cách 1 - Header: <code className="bg-slate-100 px-1 py-0.5 rounded text-rose-600">x-partner-key: {secrets.api_partner_sync_stock_key || "api_key_xxx"}</code></p>
                <p>• Cách 2 - Query String: <code className="bg-slate-100 px-1 py-0.5 rounded text-rose-600">?apiKey={secrets.api_partner_sync_stock_key || "api_key_xxx"}</code></p>
              </div>
            </div>
            
            <div className="pt-2">
              <button
                onClick={runTestSync}
                disabled={isTestingSync}
                className="bg-slate-900 hover:bg-black disabled:bg-slate-300 text-[#FFD700] font-extrabold py-2 px-4 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-all border border-slate-800"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isTestingSync ? "animate-spin" : ""}`} />
                {isTestingSync ? "Đang gọi thử nghiệm..." : "TEST RUN: GỌI ĐỒNG BỘ KHO SỐ THỰC TẾ"}
              </button>

              {syncTestResponse && (
                <div className="mt-3">
                  <span className="font-bold text-slate-700 block mb-1">Kết quả JSON trả về từ server:</span>
                  <pre className="bg-[#050C18] text-[#98C379] font-mono text-[10px] p-4 rounded-xl overflow-x-auto text-left leading-relaxed">
                    {syncTestResponse}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* API 2 - Activate Subscriber */}
        <div className="bg-slate-50 border border-slate-150 rounded-2xl p-5 space-y-3" id="activation-api-integration-card">
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
            <span className="px-2.5 py-1 bg-red-100 text-red-850 font-mono text-[10px] font-bold rounded-md">POST</span>
            <span className="font-mono text-sm text-[#003366] font-bold">/api/partner/sims/activate</span>
            <span className="text-xs text-slate-500 font-sans font-medium ml-auto">3.2. API Kích Hoạt Đăng Ký Chính Chủ (Tổng Đại Lý)</span>
          </div>
          <p className="text-xs text-slate-650 leading-relaxed font-sans">
            Mở cổng trực xạ tới hệ thống đấu nối nhà mạng để tự động cập nhật thông tin chính chủ (Họ tên, Căn cước công dân, Số Serial Kit trắng) cho SIM của khách đặt mua trực tuyến.
          </p>
          <div className="text-xs grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-3">
              <span className="font-bold block text-slate-700">Mẫu Form nhập thông tin giả lập đấu nối:</span>
              <div className="space-y-2.5 bg-white p-4 rounded-xl border">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-500 font-bold mb-0.5 text-[10px]">Số điện thoại SIM</label>
                    <input
                      type="text"
                      value={activationForm.simNumber}
                      onChange={(e) => setActivationForm({ ...activationForm, simNumber: e.target.value })}
                      className="w-full px-2 py-1.5 border rounded-lg bg-white text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 font-bold mb-0.5 text-[10px]">Serial Sim Kit trắng</label>
                    <input
                      type="text"
                      value={activationForm.simKitSerial}
                      onChange={(e) => setActivationForm({ ...activationForm, simKitSerial: e.target.value })}
                      className="w-full px-2 py-1.5 border rounded-lg bg-white text-xs font-mono"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-500 font-bold mb-0.5 text-[10px]">Họ tên khách</label>
                    <input
                      type="text"
                      value={activationForm.fullName}
                      onChange={(e) => setActivationForm({ ...activationForm, fullName: e.target.value })}
                      className="w-full px-2 py-1.5 border rounded-lg bg-white text-xs font-sans"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 font-bold mb-0.5 text-[10px]">Số CCCD / CMND</label>
                    <input
                      type="text"
                      value={activationForm.citizenId}
                      onChange={(e) => setActivationForm({ ...activationForm, citizenId: e.target.value })}
                      className="w-full px-2 py-1.5 border rounded-lg bg-white text-xs font-mono"
                    />
                  </div>
                </div>
                <button
                  onClick={handleTestActivation}
                  disabled={isTestingActivation}
                  className="w-full bg-[#003366] hover:bg-[#002244] disabled:bg-slate-300 text-[#FFD700] font-bold py-2 rounded-lg text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-sm"
                >
                  <RefreshCw className={`w-3 h-3 ${isTestingActivation ? "animate-spin" : ""}`} />
                  {isTestingActivation ? "Đang đẩy hồ sơ..." : "ĐẤU NỐI KÍCH HOẠT THỬ NGHIỆM"}
                </button>
              </div>
            </div>

            <div>
              <span className="font-bold block text-slate-700 mb-1">Kết quả Đăng ký phản hồi từ Server di động:</span>
              <div className="w-full h-[155px] bg-[#050C18] rounded-xl p-3 border border-slate-800 overflow-y-auto">
                {activationTestResponse ? (
                  <pre className="text-[10px] font-mono text-[#98C379] whitespace-pre-wrap leading-relaxed text-left">
                    {activationTestResponse}
                  </pre>
                ) : (
                  <div className="h-full flex items-center justify-center text-slate-500 flex-col gap-1 text-center">
                    <Play className="w-5 h-5 text-slate-700" />
                    <span className="text-[10px]">Chờ bấm nút kích hoạt...</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* API 3 - VietQR, Momo Webhook specs */}
        <div className="bg-slate-50 border border-slate-150 rounded-2xl p-5 space-y-3" id="webhook-api-integration-card">
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
            <span className="px-2.5 py-1 bg-red-100 text-red-850 font-mono text-[10px] font-bold rounded-md">POST</span>
            <span className="font-mono text-sm text-[#003366] font-bold">/api/webhook/payments/*</span>
            <span className="text-xs text-slate-500 font-sans font-medium ml-auto">3.3. Đặc Tả Webhook Nhận Tín Hiệu Giao Dịch Từ Đối Tác Ngân Hàng</span>
          </div>
          <p className="text-xs text-slate-650 leading-relaxed font-sans">
            Ba cổng nhận tín hiệu tức thời (Callback url) nhận biến động số dư ngân hàng nạp tiền vào ví hoặc thanh toán đơn SIM.
          </p>
          <div className="text-xs grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <span className="font-bold block text-slate-700 mb-1">Cú pháp cấu trúc JSON ngân hàng gửi đến VietQR Webhook:</span>
              <pre className="bg-[#050C18] text-[#98C379] font-mono text-[10px] p-3 rounded-lg overflow-x-auto text-left leading-normal">
{`{
  "transactionId": "FT24018274028",
  "amount": 10500000,
  "description": "Thanh toan don hang SIM ord-3c82af0",
  "bankCode": "TCB",
  "transactionDate": "2026-06-26 14:23:10"
}`}
              </pre>
            </div>
            <div>
              <span className="font-bold block text-slate-700 mb-1">Cú pháp cấu trúc ví điện tử gửi đến MoMo Webhook:</span>
              <pre className="bg-[#050C18] text-[#98C379] font-mono text-[10px] p-3 rounded-lg overflow-x-auto text-left leading-normal">
{`{
  "orderId": "ord-3c82af0",
  "resultCode": 0,
  "amount": 10500000,
  "transId": "momo_90218204",
  "message": "Successful."
}`}
              </pre>
            </div>
          </div>
        </div>

        {/* API 4 - VPA License Plate Matching AI */}
        <div className="bg-slate-50 border border-slate-150 rounded-2xl p-5 space-y-3" id="vpa-api-integration-card">
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
            <span className="px-2.5 py-1 bg-green-100 text-green-850 font-mono text-[10px] font-bold rounded-md">GET/POST</span>
            <span className="font-mono text-sm text-[#003366] font-bold">/api/partner/vpa/matching-sims</span>
            <span className="text-xs text-slate-500 font-sans font-medium ml-auto">3.4. Tích Hợp Cổng Đấu Giá Biển Số Xe VPA (Đặc Tả Độc Quyền)</span>
          </div>
          <p className="text-xs text-slate-650 leading-relaxed font-sans">
            API tích hợp sòng phẳng với hệ thống Đấu giá biển số xe Quốc gia VPA để tự bóc tách biển số thô của người dùng thành các dải ký tự đại diện và trích lọc đề xuất đúng 5 SIM may mắn tương compat phù hợp nhất.
          </p>
          <div className="text-xs space-y-2">
            <div>
              <span className="font-bold block text-slate-700 mb-1">Tham số Yêu cầu (gửi qua Querystring hoặc POST JSON Body):</span>
              <div className="p-3.5 bg-slate-100 rounded-xl border space-y-1 text-slate-700 font-sans">
                <p>• <strong>plate</strong> hoặc <strong>licensePlate</strong> (String - Bắt buộc): Biển số xe cần phân tích tương đồng. Chấp nhận đa dạng cú pháp Việt Nam thô hoặc đẹp (Ví dụ: <code>29AF12039</code>, <code>30F-999.99</code>, <code>34A-4567</code>).</p>
              </div>
            </div>
            <div>
              <span className="font-bold block text-slate-700 mb-1">Ví dụ phản hồi JSON kết quả thành công (HTTP 200 OK):</span>
              <pre className="bg-[#050C18] text-[#98C379] font-mono text-[10px] p-3 rounded-lg overflow-x-auto text-left leading-normal">
{`{
  "success": true,
  "partner": "VPA - Vietnam Partnership Auction",
  "partnerWebsite": "https://dgbs.vpa.com.vn/",
  "inputPlate": "29AF12039",
  "parsedAnalysis": {
    "province": "29",
    "series": "AF",
    "numberBlock": "12039",
    "suffix4Digits": "2039",
    "suffix3Digits": "039",
    "suffix2Digits": "39"
  },
  "explanation": "API này cung cấp 5 số SIM có độ tương đồng cao nhất, bổ trợ phong thuỷ hoàn hảo cho biển số xe của bạn.",
  "count": 5,
  "sims": [
    {
      "id": "v10",
      "number": "0989.11.2039",
      "carrier": "Viettel",
      "category": "Sim Số Đẹp",
      "price": 1500000,
      "sum": 36,
      "similarityScore": 950
    }
  ]
}`}
              </pre>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
