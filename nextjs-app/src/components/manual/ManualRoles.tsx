"use client";

import React from "react";
import { Users, Shield, Download } from "lucide-react";

interface ManualRolesProps {
  triggerManualDownload: (filename: string, contentTitle: string, extraContentHtml: string) => void;
}

export default function ManualRoles({ triggerManualDownload }: ManualRolesProps) {
  const downloadUserManualDocx = () => {
    const rawHtml = `
    <h1>HƯỚNG DẪN THAO TÁC CHI TIẾT CÁC CHỨC NĂNG TRÊN WEBSITE CHO TỪNG ĐỔI TƯỢNG</h1>
    <p>Tài liệu này hướng dẫn chi tiết từng nút bấm, biểu mẫu và luồng xử lý thực tế trên Website Đại Lý Vietsim nhằm tối ưu hóa vận hành cho từng vai trò trong hệ thống.</p>
    
    <h2>1. KHÁCH HÀNG VÃNG LAI (GUEST USER)</h2>
    <div class="role-section" style="border-left-color: #4b5563;">
      <div class="role-title">Mục tiêu: Tìm kiếm SIM, chấm điểm biển số xe hợp phong thủy và mua SIM trực tuyến không cần đăng ký.</div>
      <ol>
        <li><strong>Nút "Tra cứu Kho Số" trên thanh điều hướng:</strong> Đây là điểm bắt đầu. Nhấp vào đây để xem toàn bộ danh sách SIM trống.</li>
        <li><strong>Truy vấn qua ô tìm kiếm thông minh:</strong> Nhập số điện thoại cần tìm.
          <ul>
            <li>Hỗ trợ tìm kiếm thông thường (gõ số bất kỳ, ví dụ <code>098</code> để lọc đầu số).</li>
            <li>Hỗ trợ ký tự đại diện wildcard (gõ <code>*888</code> để tìm tất cả các SIM kết thúc bằng đuôi 888, hoặc gõ <code>09*7</code> để tìm dải số đầu 09 và đuôi kết thúc là 7).</li>
          </ul>
        </li>
        <li><strong>Bộ lọc mở rộng bổ trợ:</strong> Bấm vào nút <code>Bộ lọc nâng cao</code> (Có hình biểu tượng thanh trượt), hệ thống sẽ thả xuống 4 hộp chọn:
          <ul>
            <li>Hộp mạng di động: Viettel, Vinaphone, Mobifone, Vietnamobile, Itelecom...</li>
            <li>Hộp phân mục sính số: Ngũ Quý, Tứ Quý, Sảnh Tiến, Lộc Phát, Thần Tài, Tam Hoa.</li>
            <li>Khoảng giá: Dưới 3 triệu, Từ 3M-10M, 10M-50M, Trên 200 Triệu...</li>
            <li>Tổng điểm nút phong thủy: Thang điểm tổng từ 1 đến 81 để rà chọn SIM may mắn.</li>
          </ul>
        </li>
      </ol>
    </div>

    <h2>2. CỘNG TÁC VIÊN (CTV) & ĐẠI LÝ (AGENT)</h2>
    <div class="role-section" style="border-left-color: #10b981;">
      <div class="role-title">Mục tiêu: Sử dụng chiết khấu buôn sỉ, nạp tiền, theo dõi biến động số dư, quản lý ví cá nhân và rút hoa hồng.</div>
      <ol>
        <li><strong>Cấp bậc chiết khấu phân tầng tự động:</strong>
          <ul>
            <li>Bronze (Cấp Đồng): Chiết khấu sỉ mặc định 10% giá trị SIM gốc.</li>
            <li>Silver (Cấp Bạc): Chiết khấu sỉ 15% khi doanh số đạt mốc tích lũy.</li>
            <li>Gold (Cấp Vàng): Chiết khấu sỉ đặc quyền lên tới 25% cho đại lý kỳ cựu.</li>
            <li>Platinum (Cấp Bạch Kim): Hạn mức chiết khấu tối đa 35% dành cho Tổng đại lý phân phối sỉ toàn quốc.</li>
          </ul>
        </li>
        <li><strong>Theo dõi hoa hồng độc quyền:</strong> Nhấp vào tab <code>Chiết Khấu Sim</code> để theo dõi chi tiết cấp bậc, tiến độ doanh số và bảng biểu phân tích hiệu năng bán hàng của riêng bạn.</li>
        <li><strong>Bán hàng hưởng chênh lệch:</strong> Duyệt danh mục kho số, giá bán sỉ đặc quyền (màu xanh) đã tự động khấu trừ hoa hồng tương ứng sẽ hiển thị cạnh giá lẻ, cho phép CTV tư vấn bán lẻ cho khách và hưởng lợi ích dòng tiền chênh lệch ngay khi thanh toán.</li>
      </ol>
    </div>

    <h2>3. ĐỐI TÁC THƯƠNG MẠI (PARTNER / CARRIER)</h2>
    <div class="role-section" style="border-left-color: #3b82f6;">
      <div class="role-title">Mục tiêu: Đặt sỉ số lượng lớn, tích hợp hệ thống qua API, và theo dõi báo cáo doanh thu tài chính chuyên sâu.</div>
      <ol>
        <li><strong>Hưởng đặc quyền chiết khấu 12%:</strong> Đối tác thương mại luôn nhận chiết khấu cố định 12% khấu trừ trực xạ trên mọi hóa đơn đặt SIM tự động.</li>
        <li><strong>Truy cập Báo cáo Doanh thu (Tab "Báo Cáo Doanh Thu"):</strong> Nhấp chọn tab chuyên dụng để hiển thị các chỉ số tài chính, tổng số đơn đặt hàng và đồ thị Recharts thống kê phần trăm doanh số phân phối sỉ từ hệ thống.</li>
      </ol>
    </div>

    <h2>4. QUẢN TRỊ VIÊN (ADMIN)</h2>
    <div class="role-section" style="border-left-color: #ef4444;">
      <div class="role-title">Mục tiêu: Toàn quyền kiểm soát hệ thống, thay đổi hoa hồng đại lý, import sim sỉ hàng loạt, và quản trị báo cáo tổng tài chính.</div>
      <ol>
        <li><strong>Tính năng "Quản Lý Đại Lý" (Tab chuyên dụng):</strong>
          <ul>
            <li>Admin bấm tab <code>Quản Lý Đại Lý</code> để hiển thị danh sách toàn bộ Đại lý, Đối tác, CTV hiện hữu trên Database.</li>
            <li>Click nút <code>Sửa</code> (Hình cái bút chì) trên dòng tài khoản đại lý.</li>
            <li>Khung Biên tập xuất hiện, cho phép thay đổi: <strong>Tên đại lý</strong>, <strong>Cấp bậc vai trò</strong>, và đặc biệt là <strong>Tỷ lệ chiết khấu (%)</strong>. Nhấn <code>Lưu thay đổi</code> để áp lực hoạt động lập tức.</li>
            <li>Bấm <code>Thêm Đại Lý Mới</code> ở góc trên bên phải để trực tiếp tạo một đại lý/CTV mới vào PostgreSQL database.</li>
          </ul>
        </li>
        <li><strong>Tính năng Nhập kho SIM sỉ hàng loạt (Bulk Import):</strong>
          <ul>
            <li>Vào tab <code>Tra cứu Kho Số</code>. Nhấp nút biểu tượng đám mây màu vàng đỏ có ghi <code>Nhập Kho Sim Hàng Loạt</code> ở bên phải ô tìm kiếm.</li>
            <li>Nhập danh sách SIM thô vào khung văn bản lớn theo định dạng: <code>Số sim, Nhà mạng, Giá bán</code>. Ví dụ:
              <pre>0988888888, Viettel, 1500000;\n0912111222, Vinaphone, 8500000;\n0909999999, Mobifone, 250000000;</pre>
            </li>
            <li>Sau khi điền danh sách, nhấp nút <code>Bắt đầu Import vào Database</code>. Bộ lọc phân tích tự động (Parser) sẽ bóc tách các dòng, tự gán danh mục hợp lý, đếm số tổng nút phong thủy và ghi nhận đồng loạt vào Postgres thành kho số sạch tức thì.</li>
          </ul>
        </li>
      </ol>
    </div>
    `;

    triggerManualDownload("Vietsim_Huong_Dan_Su_Dung_Chi_Tiet.doc", "CAM NANG HUONG DAN SU DUNG VIETSIM", rawHtml);
  };

  return (
    <div className="space-y-6 animate-fadeIn" id="manual-roles-tab">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-3">
        <div>
          <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-600" /> Hướng Dẫn Thao Tác Chi Tiết Cho Từng Vai Trò
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Nhấp vào nút tải để tải về tài liệu Microsoft Word (.doc) định dạng tối ưu hóa, không bị lỗi file khi mở.
          </p>
        </div>
        <button
          onClick={downloadUserManualDocx}
          className="bg-[#003366] hover:bg-[#002244] text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 shadow-sm cursor-pointer self-start sm:self-auto shrink-0 animate-pulse"
          id="btn-download-user-manual"
        >
          <Download className="w-4 h-4 text-[#FFD700]" /> Tải Cẩm Nang Sử Dụng (.DOC)
        </button>
      </div>

      <div className="space-y-6">
        {/* Guest Client */}
        <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 space-y-3" id="guest-guide">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-500"></span>
            <h4 className="font-bold text-slate-800 text-sm">A. KHÁCH HÀNG VÃNG LAI (GUEST RETAIL)</h4>
          </div>
          <div className="text-xs text-slate-600 space-y-2 pl-4 leading-relaxed">
            <p><strong>Bước 1: Tìm kiếm số SIM thích hợp:</strong> Truy cập tab <code>Tra cứu Kho Số</code> trên thanh điều hướng. Sử dụng ô Tìm kiếm thông minh hỗ trợ wildcard (ví dụ: gõ <code className="bg-white px-1.5 py-0.5 rounded border text-red-600">*888</code> để tìm sim có đuôi lặp 888, hoặc gõ <code className="bg-white px-1.5 py-0.5 rounded border text-red-600">09*7</code> để lọc đầu, cuối). Nhấp <code>Bộ lọc nâng cao</code> để thu hẹp vùng tìm kiếm bằng nhà mạng, phân loại sính số phong thủy hoặc khoảng giá sỉ/lẻ.</p>
            <p><strong>Bước 2: Tìm số theo phong thủy xe:</strong> Tại ô <code>Khớp biển số xe</code> ở đầu bảng lọc, nhập biển số xe hiện có của bạn (ví dụ: <code>29A-387.68</code>). Thuật toán Plate-to-Sim lập tức rà soát và so khớp tỉ lệ đuôi số xe lặp lại trên SIM để tính điểm và hiển thị kết quả SIM tương thích tốt nhất ngay đầu danh sách.</p>
            <p><strong>Bước 3: Thao tác đặt mua và thanh toán:</strong> Click nút <code>Đặt SIM</code> của số xe ưng ý để mở giỏ hàng. Điền thông tin cá nhân (Họ tên, Điện thoại, Địa chỉ nhận hàng). Nhấn nút <code>Xác nhận đặt hàng</code> để mở màn hình VietQR/Momo mô phỏng thời gian thực. Bấm nút <code>Thanh toán giả lập</code> để kiểm thử thông đặt mua thành công.</p>
            <p><strong>Bước 4: Sử dụng Chuyên gia phong thủy AI:</strong> Vào tab <code>Tư vấn Phong Thủy AI</code>. Trò chuyện trực tiếp với AI (Gemini 3.5 Flash) bằng cách nhập ngày sinh, bổn mệnh hoặc nhu cầu cụ thể. AI sẽ trả về kết quả bình giải cát hung, kèm theo một danh sách nút bấm <code>Mua Ngay</code> cho các SIM phù hợp đang trống trong kho thực tế để bạn chọn mua chỉ với 1 lượt nhấp chuột.</p>
          </div>
        </div>

        {/* Agents CTV */}
        <div className="bg-emerald-50/20 rounded-2xl p-5 border border-emerald-100 space-y-3" id="agent-guide">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
            <h4 className="font-bold text-emerald-950 text-sm">B. CỘNG TÁC VIÊN (CTV) & ĐẠI LÝ (CẤP 1 - CẤP 2)</h4>
          </div>
          <div className="text-xs text-slate-600 space-y-2 pl-4 leading-relaxed">
            <p><strong>Bước 1: Truy cập và Nhận diện Chiết khấu:</strong> Sử dụng <code>Hộp khởi chạy khảo sát chức năng</code> (Simulation Ribbon ở dải băng xanh trên cùng) hoặc đăng nhập tài khoản. Chuyển đổi trạng thái sang Cộng tác viên (Chiết khấu 10%), Đại lý Cấp 2 (15%) hoặc Đại lý Cấp 1 (20%).</p>
            <p><strong>Bước 2: Sử dụng tab Chuyên biệt "Chiết Khấu Sim":</strong> Nhấp vào tab này để xem hồ sơ hạn mức của mình. Bạn sẽ thấy rõ cấp bậc, tỷ lệ chiết khấu (%) và đồ thị thống kê doanh thu bán sỉ tích lũy hàng tháng của mình.</p>
            <p><strong>Bước 3: Rà soát và Bán SIM sỉ ăn chênh lệch:</strong> Khi duyệt tab <code>Tra cứu Kho Số</code>, bạn sẽ thấy cột giá hiển thị giá bán lẻ gốc kèm theo 1 nhãn giá sỉ đặc quyền (màu xanh lá) đã được hệ thống trừ sẵn tỷ lệ chiết khấu (10% - 20% tùy theo vai trò hoạt động). Điều này giúp bạn đàm phán chốt giao dịch nhanh chóng với khách lẻ.</p>
            <p><strong>Bước 4: Thanh toán & Tích lũy Hoa hồng:</strong> CTV đặt sim giống quy trình của khách vãng lai, nhưng điền thông tin người thụ hưởng là khách hàng lẻ. Khi khách thanh toán qua cổng VietQR giả lập thành công, tiền hoa hồng bán SIM tương ứng sẽ lập tức được cộng vào phần <code>Hoa hồng khả dụng</code> trong tài khoản cá nhân của bạn.</p>
          </div>
        </div>

        {/* Partners */}
        <div className="bg-blue-50/20 rounded-2xl p-5 border border-blue-100 space-y-3" id="partner-guide">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
            <h4 className="font-bold text-blue-950 text-sm">C. ĐỐI TÁC THƯƠNG MẠI (PARTNER)</h4>
          </div>
          <div className="text-xs text-slate-600 space-y-2 pl-4 leading-relaxed">
            <p><strong>Bước 1: Thao tác đặt mua chiết khấu cao:</strong> Đối tác Partner được áp chiết khấu mặc định 12% trực xạ vào tất cả đơn đặt hàng, giúp phân phối sim ra mạng lưới bán hàng bên ngoài dễ dàng.</p>
            <p><strong>Bước 2: Sử dụng tab "Báo Cáo Doanh Thu":</strong> Nhấp tab <code>Báo Cáo Doanh Thu</code> riêng biệt. Partner xem được chỉ số tổng quan tài chính, đồng thời rà soát biểu đồ phần trăm dòng tiền phân phối sỉ từ hệ thống Recharts trực quan.</p>
          </div>
        </div>

        {/* Admin */}
        <div className="bg-amber-50/30 rounded-2xl p-5 border border-amber-100 space-y-3" id="admin-guide">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-amber-600" />
            <h4 className="font-bold text-amber-950 text-sm">D. QUẢN TRỊ VIÊN (ADMIN)</h4>
          </div>
          <div className="text-xs text-slate-600 space-y-2 pl-4 leading-relaxed">
            <p><strong>Thao tác 1 - Quản lý Danh Bộ Đại Lý (Tab "Quản Lý Đại Lý"):</strong> Bạn có quyền xem toàn bộ danh dách cộng sự, CTV, đại lý nguồn trong PostgreSQL. Click nút <code>Sửa</code> (Bút chì) tại dòng đại lý bất kỳ, nhập biểu mẫu để sửa đổi <strong>Tên</strong>, <strong>Cấp bậc vai trò</strong>, và đặc biệt là tăng/giảm <strong>Tỷ lệ chiết khấu (%)</strong> thủ công theo thời gian thực.</p>
            <p><strong>Thao tác 2 - Nhập SIM sỉ số lượng lớn (Bulk Import):</strong> Admin vào tab <code>Tra cứu Kho Số</code>, nhấp biểu tượng tải lên màu đỏ cam <code>Nhập Kho Sim Hàng Loạt</code>. Nhập tệp text thô gồm nhiều dòng sim ngăn phân tách bằng dấu phẩy và chấm phẩy (ví dụ: <code>0981234567, Viettel, 3500000;</code>). Hệ thống tự bóc tách, dán nhãn tứ quý/ngũ quý, sum tổng nút và bắn dữ liệu trực tiếp vào database PostgreSQL.</p>
            <p><strong>Thao tác 3 - Bật tắt Simulation Ribbon:</strong> Khi nghiệm thu bàn giao hệ thống sang môi trường Production, Admin nhấp nút công tác <code>Production Mode</code> trên Navbar sang màu cam. Khối giả lập chuyển vai trò sẽ bị tắt hoàn toàn khỏi màn hình người tiêu dùng để bảo mật.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
