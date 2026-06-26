export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export async function POST(request: Request) {
  try {
    const { gemini_api_key } = await request.json();
    if (!gemini_api_key) {
      return NextResponse.json({ success: false, error: "Thiếu API Key để kiểm tra." }, { status: 400 });
    }

    const ai = new GoogleGenAI({
      apiKey: gemini_api_key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: "Kiểm tra kết nối. Vui lòng phản hồi ngắn gọn: 'OK'."
    });

    if (response && response.text) {
      return NextResponse.json({ success: true, message: `Kết nối thành công! Phản hồi từ Gemini: "${response.text.trim()}"` });
    } else {
      return NextResponse.json({ success: false, error: "Không nhận được phản hồi hợp lệ từ mô hình." }, { status: 500 });
    }
  } catch (err: any) {
    console.error("Test Gemini Connection Error (Next.js):", err);
    return NextResponse.json({ success: false, error: err.message || "Lỗi không xác định khi kết nối tới Gemini API." }, { status: 500 });
  }
}
