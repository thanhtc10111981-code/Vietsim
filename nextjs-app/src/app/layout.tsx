import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VIETSIM TELECOM - Đại Lý Phân Phối Sim Số Đẹp Phong Thủy",
  description: "Hệ thống mua bán, tư vấn và phân tích sim số đẹp phong thủy hàng đầu Việt Nam dựa trên nền tảng lai Hybrid AI.",
  icons: {
    icon: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body className="antialiased">{children}</body>
    </html>
  );
}
