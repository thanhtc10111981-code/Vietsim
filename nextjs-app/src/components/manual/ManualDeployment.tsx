"use client";

import React from "react";
import { Server, Download, Layers, Code, Play, CheckCircle2, Shield, AlertTriangle } from "lucide-react";

interface ManualDeploymentProps {
  handleZipDownloadInitiated: (e: React.MouseEvent) => void;
  dbInfo: {
    SQL_HOST: string;
    SQL_USER: string;
    SQL_DB_NAME: string;
    SQL_PORT: string;
  };
  isExportingSql: boolean;
  exportSqlError: string | null;
  handleDownloadSql: (e: React.MouseEvent) => void;
  sqlBackupText: string | null;
  triggerManualDownload: (filename: string, contentTitle: string, extraContentHtml: string) => void;
}

export default function ManualDeployment({
  handleZipDownloadInitiated,
  dbInfo,
  isExportingSql,
  exportSqlError,
  handleDownloadSql,
  sqlBackupText,
  triggerManualDownload
}: ManualDeploymentProps) {
  
  const downloadDeploymentDocx = () => {
    const rawHtml = `
    <h1>HƯỚNG DẪN TRIỂN KHAI HỆ THỐNG VIETSIM ON-PREMISE TRONG PRIVATE DATACENTER</h1>
    <p>Tài liệu hướng dẫn cấu hình chi tiết dành cho kỹ sư hệ thống thông tin của công ty để sao lưu mã nguồn, cấu hình database Postgres và deploy ứng dụng an toàn trong DC nội bộ.</p>
    
    <h2>1. KIẾN TRÚC HỆ THỐNG AN TOÀN (ON-PREMISE ARCHITECTURE)</h2>
    <ul>
      <li><strong>Frontend Layer:</strong> Trình diễn Single Page Application (SPA) phát triển bằng React 18, Vite, đóng gói file tĩnh tối ưu trong thư mục <code>dist/</code>.</li>
      <li><strong>Backend Layer:</strong> Node.js Express server chạy an toàn ở cổng <code>3000</code>, đóng vai trò Proxy kín bảo vệ khóa API và xử lý truy xuất.</li>
      <li><strong>Database Layer:</strong> Cơ sở dữ liệu quan hệ PostgreSQL 14+, được kết nối thông qua Drizzle ORM có hỗ trợ tự động đồng bộ Schema và tạo Index hiệu năng cao.</li>
    </ul>

    <h2>2. HƯỚNG DẪN DUMP CƠ SỞ DỮ LIỆU POSTGRESQL</h2>
    <p>Sử dụng công cụ dòng lệnh <code>pg_dump</code> đi kèm của PostgreSQL để trích xuất toàn bộ dữ liệu hiện tại từ xa:</p>
    <pre># Sao lưu schema và data sạch ra file vietsim_backup.sql\npg_dump -h ${dbInfo.SQL_HOST || "127.0.0.1"} -p ${dbInfo.SQL_PORT || "5432"} -U ${dbInfo.SQL_USER || "postgres"} -d ${dbInfo.SQL_DB_NAME || "postgres"} -F p -v -f vietsim_backup.sql</pre>
    <p>Khi khôi phục cơ sở dữ liệu trên máy chủ nội bộ mới, sử dụng lệnh:</p>
    <pre># Tạo mới database sạch trên server đích\ncreatedb -h localhost -p 5432 -U postgres vietsim_prod\n\n# Khôi phục dữ liệu từ tệp sao lưu\npsql -h localhost -p 5432 -U postgres -d vietsim_prod -f vietsim_backup.sql</pre>

    <h2>3. CẤU HÌNH TỆP MÔI TRƯỜNG (.ENV) AN TOÀN TRÊN SẢN PHẨM THỰC</h2>
    <p>Tạo tệp <code>.env</code> tại thư mục gốc của dự án trên máy chủ chạy môi trường Production với nội dung cấu hình bắt buộc:</p>
    <pre># Cấu hình Cơ sở dữ liệu PostgreSQL cục bộ\nDATABASE_URL=postgresql://${dbInfo.SQL_USER || "postgres"}:[MAT_KHAU_BAO_MAT]@localhost:5432/${dbInfo.SQL_DB_NAME || "postgres"}?sslmode=disable\n\n# Cấu hình cổng chạy ứng dụng\nPORT=3000\nNODE_ENV=production\n\n# Khóa API trí tuệ nhân tạo Gemini của hệ thống\nGEMINI_API_KEY=[KHOA_API_GEMINI_CUA_BAN]</pre>

    <h2>4. QUY TRÌNH CHẠY & DEPLOY HỆ THỐNG QUA PM2</h2>
    <p>Khuyến nghị sử dụng bộ quản lý tiến trình <code>PM2</code> để giữ máy chủ Node.js Express hoạt động bền bỉ, tự động khởi động lại khi gặp lỗi phần cứng hoặc sập tiến trình:</p>
    <ol>
      <li>Cài đặt PM2 toàn cục trên server: <code>npm install pm2 -g</code></li>
      <li>Cài đặt các gói thư viện dự án: <code>npm install --production</code></li>
      <li>Build đóng gói mã nguồn: <code>npm run build</code></li>
      <li>Khởi chạy server qua PM2: <code>pm2 start dist/server.cjs --name "vietsim-production-api"</code></li>
      <li>Lưu trạng thái khởi động tự động cùng hệ điều hành: <code>pm2 save</code> và <code>pm2 startup</code></li>
    </ol>
    `;

    triggerManualDownload("Vietsim_Huong_Dan_Deploy.doc", "HUONG DAN TRIEN KHAI VIETSIM ON-PREMISE", rawHtml);
  };

  return (
    <div className="space-y-6 animate-fadeIn" id="manual-deployment-tab">
      {/* NEXT.JS MIGRATION PACKAGE DOWNLOAD PORTAL */}
      <div className="bg-gradient-to-br from-[#003366] to-[#001f3f] text-white p-6 rounded-2xl border border-blue-900/40 shadow-mid space-y-4 animate-fadeIn" id="nextjs-migration-panel">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="bg-[#FFD700] text-[#003366] font-bold text-[9px] px-2 py-0.5 rounded-full uppercase tracking-wider">Mã Nguồn Chuyển Đổi</span>
            <h4 className="font-sans font-black text-lg text-slate-100 flex items-center gap-2">
              📦 Khung Dự Án Next.js 15 (App Router) + React 19
            </h4>
            <p className="text-xs text-blue-200 leading-relaxed max-w-2xl">
              Tải về mã nguồn đầy đủ được cấu trúc tối tân theo chuẩn kiến trúc Server-Side rendering của Next.js, tích hợp sẵn Drizzle ORM kết nối PostgreSQL và đầy đủ tất cả các thành phần UI, dynamic routing, và cấu hình tối ưu.
            </p>
          </div>
          <button
            onClick={handleZipDownloadInitiated}
            className="bg-[#FFD700] hover:bg-[#ffe043] text-[#003366] font-extrabold text-xs px-5 py-3 rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer hover:scale-102 shrink-0 self-start md:self-auto text-center font-sans tracking-wide"
            id="btn-download-nextjs-zip"
          >
            <Download className="w-4 h-4 text-[#003366] stroke-[2.5]" />
            TẢI MÃ NGUỒN NEXTJS (.ZIP)
          </button>
        </div>
        <div className="pt-3 border-t border-blue-900/60 grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs text-blue-200">
          <div className="space-y-1 bg-blue-950/25 p-2.5 rounded-lg border border-blue-900/30">
            <strong className="text-white">🚀 Trình nạp tối tân:</strong>
            <span className="block text-[11px] text-slate-300">Kết hợp AppPageClient dynamic SSR=false tăng tốc độ nạp & tương thích.</span>
          </div>
          <div className="space-y-1 bg-blue-950/25 p-2.5 rounded-lg border border-blue-900/30">
            <strong className="text-white">💾 Drizzle ORM:</strong>
            <span className="block text-[11px] text-slate-300">Tích hợp sẵn các bảng dữ liệu Postgres (sims, orders, agents, v.v.).</span>
          </div>
          <div className="space-y-1 bg-blue-950/25 p-2.5 rounded-lg border border-blue-900/30">
            <strong className="text-white">🌐 API App Router:</strong>
            <span className="block text-[11px] text-slate-300">Thừa hưởng sẵn các API Endpoint mẫu cực kỳ chi tiết, chuẩn chỉ.</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-3 pt-3">
        <div>
          <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Server className="w-5 h-5 text-sky-600" /> Hướng Dẫn Triển Khai On-Premise (Private Datacenter)
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Nhấp vào nút tải để tải về tài liệu triển khai MS Word (.doc) hoàn chỉnh, tương thích an toàn.
          </p>
        </div>
        <button
          onClick={downloadDeploymentDocx}
          className="bg-[#003366] hover:bg-[#002244] text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 shadow-sm cursor-pointer self-start sm:self-auto shrink-0 animate-pulse"
          id="btn-download-deploy-doc"
        >
          <Download className="w-4 h-4 text-[#FFD700]" /> Tải Hướng Dẫn Kỹ Thuật (.DOC)
        </button>
      </div>

      <div className="space-y-4">
        {/* Architecture diagram */}
        <div className="bg-slate-50 border border-slate-150 p-5 rounded-2xl" id="architecture-diagram">
          <h4 className="font-bold text-[#003366] text-xs uppercase mb-3 tracking-wider flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-orange-500" /> Sơ Đồ Kiến Trúc Hệ Thống (System Diagram)
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-center">
            <div className="p-3 bg-white rounded-lg border text-xs shadow-3xs">
              <span className="font-bold block text-slate-700">UI / Frontend</span>
              <span className="text-[10px] text-slate-400 font-mono block">React 18 + SPA</span>
            </div>
            <div className="p-3 bg-white rounded-lg border text-xs shadow-3xs flex items-center justify-center font-bold text-indigo-600">
              ⟶ API requests ⟶
            </div>
            <div className="p-3 bg-white rounded-lg border text-xs shadow-3xs">
              <span className="font-bold block text-slate-700">Express Core API</span>
              <span className="text-[10px] text-slate-400 font-mono block">Node.js server.ts</span>
            </div>
            <div className="p-3 bg-white rounded-lg border text-xs shadow-3xs">
              <span className="font-bold block text-slate-700">Database Engine</span>
              <span className="text-[10px] text-slate-400 font-mono block">PostgreSQL (Drizzle)</span>
            </div>
          </div>
        </div>

        {/* Data Export Guideline */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-4">
            <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <Code className="w-4 text-sky-600" /> Quy trình đóng gói và sao lưu mã nguồn, database
            </h4>
            <ol className="list-decimal pl-5 text-slate-600 text-xs space-y-2 leading-relaxed">
              <li>
                <strong>Trích xuất mã nguồn:</strong> Admin tải mã nguồn nén qua menu Settings ở góc cao AI Studio workspace (Download ZIP), hoặc đẩy trực tiếp lên kho chứa riêng của công ty bằng cách cấu hình kho Github cá nhân.
              </li>
              <li>
                <strong>Sao lưu dữ liệu PostgreSQL (Data Backup Dump):</strong>
                <p className="text-slate-500 text-[11px] mt-1">
                  Hệ thống tự động phát hiện thông tin kết nối và điền tham số thực tế từ Cloud Run cho dự án của bạn:
                </p>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 my-2 space-y-1.5 text-xs">
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-slate-400">Database Host:</span>
                      <strong className="text-slate-700 font-mono block text-xs">{dbInfo.SQL_HOST || "127.0.0.1"}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400">Port:</span>
                      <strong className="text-slate-700 font-mono block text-xs">{dbInfo.SQL_PORT || "5432"}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400">Username:</span>
                      <strong className="text-slate-700 font-mono block text-xs">{dbInfo.SQL_USER || "postgres"}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400">Database Name:</span>
                      <strong className="text-slate-700 font-mono block text-xs">{dbInfo.SQL_DB_NAME || "postgres"}</strong>
                    </div>
                  </div>
                  <div className="pt-2.5 border-t border-slate-100 mt-2 flex flex-col gap-2">
                    <button
                      onClick={handleDownloadSql}
                      disabled={isExportingSql}
                      className="w-full bg-[#003366] hover:bg-[#002244] disabled:bg-slate-300 text-white font-bold py-2 px-3 rounded-lg text-[11px] flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                    >
                      {isExportingSql ? (
                        <>Đang đóng gói file...</>
                      ) : (
                        <>
                          <Download className="w-3.5 h-3.5 text-[#FFD700]" />
                          TẢI DUMP SQL SAO LƯU (.SQL)
                        </>
                      )}
                    </button>
                    {exportSqlError && (
                      <p className="text-[10px] text-amber-600 bg-amber-50 p-2 rounded-md leading-relaxed border border-amber-100 flex gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-500 mt-0.5" />
                        <span>{exportSqlError}</span>
                      </p>
                    )}
                  </div>
                </div>
              </li>
              <li>
                <strong>Cấu hình Environment và Chạy sản xuất:</strong>
                <p className="text-slate-500 text-[11px]">Đảm bảo cài đặt các gói PM2 để khởi động liên tục Node Express cổng 3000 và bảo trì tự động.</p>
              </li>
            </ol>
          </div>

          {/* Code display boxes */}
          <div className="space-y-4" id="deployment-snippets">
            <div className="bg-slate-900 rounded-xl p-4 border border-slate-800 shadow-sm relative">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] text-slate-400 font-mono">Lệnh Dump PostgreSQL</span>
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              </div>
              <pre className="text-[10px] text-slate-300 font-mono leading-relaxed overflow-x-auto whitespace-pre-wrap select-all p-1 bg-black/30 rounded">
{`pg_dump -h ${dbInfo.SQL_HOST || "127.0.0.1"} -p ${dbInfo.SQL_PORT || "5432"} -U ${dbInfo.SQL_USER || "postgres"} -d ${dbInfo.SQL_DB_NAME || "postgres"} -F p -v -f vietsim_backup.sql`}
              </pre>
            </div>

            <div className="bg-slate-900 rounded-xl p-4 border border-slate-800 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] text-slate-400 font-mono">Lệnh Khôi Phục (Restore)</span>
                <span className="w-2 h-2 rounded-full bg-sky-400"></span>
              </div>
              <pre className="text-[10px] text-slate-300 font-mono leading-relaxed overflow-x-auto whitespace-pre-wrap select-all p-1 bg-black/30 rounded">
{`psql -h localhost -p 5432 -U postgres -d vietsim_prod -f vietsim_backup.sql`}
              </pre>
            </div>
          </div>
        </div>

        {/* Display SQL Dump Preview if loaded */}
        {sqlBackupText && (
          <div className="bg-[#121824] border border-slate-800 rounded-2xl p-4 text-xs font-mono shadow-inner mt-4 animate-fadeIn" id="sql-dump-preview">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
              <span className="text-[#FFD700] text-[10px] font-bold flex items-center gap-1">
                <Play className="w-3 h-3 text-emerald-400" />
                DUMP FILE PREVIEW: vietsim_backup.sql ({Math.round(sqlBackupText.length / 1024)} KB)
              </span>
              <span className="text-[10px] text-slate-500">Chỉ sao chép nếu không thể tải trực tiếp file</span>
            </div>
            <textarea
              readOnly
              value={sqlBackupText.slice(0, 1500) + "\n\n... [TRUNCATED - FILE DỮ LIỆU CÒN RẤT DÀI PHÍA SAU] ..."}
              className="w-full h-40 bg-black/45 text-slate-300 p-2.5 rounded-lg border border-slate-800 text-[10.5px] font-mono leading-relaxed resize-none focus:outline-none"
            />
          </div>
        )}
      </div>
    </div>
  );
}
