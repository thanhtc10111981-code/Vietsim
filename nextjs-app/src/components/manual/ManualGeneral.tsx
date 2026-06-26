"use client";

import React from "react";
import { Cpu, ArrowLeftRight, Sparkles } from "lucide-react";

export default function ManualGeneral() {
  return (
    <div className="space-y-6 animate-fadeIn" id="manual-general-tab">
      <h3 className="text-lg font-bold text-slate-800 border-b pb-2 flex items-center gap-2">
        <Cpu className="w-5 h-5 text-indigo-600" /> Tổng Quan Về Kiến Trúc & Công Nghệ Lõi
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Box A: Plate matcher */}
        <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 flex flex-col justify-between" id="plate-matcher-info">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                <ArrowLeftRight className="w-4 h-4" />
              </div>
              <h4 className="font-bold text-[#003366] text-sm">Thuật Toán Khớp Biển Số Xe (Vehicle Plate Matcher)</h4>
            </div>
            <p className="text-slate-600 text-xs leading-relaxed mb-4">
              Để đáp ứng trào lưu xe sang cần SIM số đẹp hợp phong thủy xe, hệ thống áp dụng thuật toán chấm điểm độ tương đồng <strong>Plate-to-Sim Matrix</strong> tự động như sau:
            </p>
            <ul className="space-y-2 text-[11px] text-slate-500">
              <li className="flex gap-2">
                <span className="text-indigo-600 font-bold">1. Khớp hậu tố (Ends-with):</span> 
                Ưu tiên tuyệt đối nếu đuôi SIM trùng khớp hoàn toàn với chuỗi biển số xe. Điểm cộng mạnh: <code className="bg-white px-1 py-0.5 rounded border text-[10px]">100 + độ dài biển số</code>.
              </li>
              <li className="flex gap-2">
                <span className="text-indigo-600 font-bold">2. Khớp chuỗi con (Contains):</span> 
                Nếu biển số xuất hiện bất kỳ đâu ở vị trí giữa của SIM. Chấm điểm tương quan ví trị: <code className="bg-white px-1 py-0.5 rounded border text-[10px]">50 + vị trí xuất hiện</code>.
              </li>
              <li className="flex gap-2">
                <span className="text-indigo-600 font-bold">3. Khớp một phần đuôi (Partial End):</span> 
                Nếu không khớp hoàn toàn, thuật toán rà từ 1 đến 6 chữ số tận cùng của biển số để so so khớp với đuôi SIM. Điểm số: <code className="bg-white px-1 py-0.5 rounded border text-[10px]">số ký tự khớp * 10</code>.
              </li>
            </ul>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-200/60 text-slate-400 text-[10px] font-mono flex items-center justify-between">
            <span>Module: server.ts → Line ~140-180</span>
            <span className="text-emerald-600 font-bold">Chạy chính xác 100%</span>
          </div>
        </div>

        {/* Box B: AI consultant */}
        <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 flex flex-col justify-between" id="ai-consultant-info">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
                <Sparkles className="w-4 h-4" />
              </div>
              <h4 className="font-bold text-[#003366] text-sm">Công Nghệ Tư Vấn Phong Thủy & Quẻ Số AI</h4>
            </div>
            <p className="text-slate-600 text-xs leading-relaxed mb-3">
              Hệ thống Vietsim sử dụng mô hình trí tuệ nhân tạo thế hệ mới nhất của Google <strong>Gemini 3.5 Flash</strong> thông qua bộ thư viện phần mềm chính thức <strong>@google/genai SDK</strong> xử lý tại server-side bảo mật cao:
            </p>
            <p className="text-slate-600 text-xs leading-relaxed mb-2">
              Cơ chế hoạt động cụ thể:
            </p>
            <ul className="space-y-1.5 text-[11px] text-slate-500 list-disc pl-4">
              <li>Kho dữ liệu SIM đang sẵn có thực tế (lọc ra 40 mã SIM ngẫu nhiên, sẵn sàng chuyển nhượng) được trực tiếp nhét vào dưới dạng JSON Context khi gọi mô hình.</li>
              <li>Mô hình Gemini 3.5 tự động phân tích tuổi, bổ trợ can chi, cát hung của người dùng để so khớp, tính số nút mệnh.</li>
              <li>
                AI phản hồi văn bản bình giải kèm định dạng đặc biệt 
                <code className="bg-amber-100 text-[#003366] font-bold px-1.5 py-0.5 rounded text-[10px] ml-1">[RECOMMENDED_IDS:id1,id2]</code>.
              </li>
              <li>Phía Client bắt được token này và hiển thị trực quan các đầu SIM gợi ý dưới dạng Button/Card để người dùng một click mua luôn.</li>
            </ul>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-200/60 text-slate-400 text-[10px] font-mono flex items-center justify-between">
            <span>SDK: @google/genai @ Gemini-3.5-Flash</span>
            <span className="text-rose-600 font-bold">Server-side Lazy load</span>
          </div>
        </div>
      </div>
    </div>
  );
}
