"use client";

import dynamic from "next/dynamic";

// Tải ứng dụng phía client một cách động để tránh triệt để lỗi Hydration Mismatch và "window is not defined" khi chạy On-Premises
const AppPageClient = dynamic(() => import("./AppPageClient"), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-200 font-sans p-6">
      <div className="w-12 h-12 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 animate-spin mb-4"></div>
      <p className="text-sm font-semibold tracking-wide text-indigo-400">ĐANG KHỞI TẠO HỆ THỐNG VIETSIM...</p>
      <p className="text-xs text-slate-500 mt-1">Đang cấu hình sơ đồ phong thủy và kết nối cơ sở dữ liệu sỉ...</p>
    </div>
  )
});

export default function NextJSAppEntryPage() {
  return <AppPageClient />;
}
