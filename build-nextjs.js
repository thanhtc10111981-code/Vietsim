import fs from "fs";
import path from "path";
import AdmZip from "adm-zip";

console.log("=== BẮT ĐẦU QUY TRÌNH BIÊN DỊCH & SYNC SANG NEXT.JS ===");

const workspaceRoot = process.cwd();
const nextjsRoot = path.join(workspaceRoot, "nextjs-app");
const srcComponentsDir = path.join(workspaceRoot, "src", "components");
const targetComponentsDir = path.join(nextjsRoot, "src", "components");

// 1. Khởi tạo cấu trúc các thư mục quan trọng
const dirsToEnsure = [
  path.join(nextjsRoot, "src"),
  path.join(nextjsRoot, "src", "components"),
  path.join(nextjsRoot, "src", "app"),
  path.join(nextjsRoot, "src", "app", "api"),
  path.join(nextjsRoot, "src", "db"),
  path.join(nextjsRoot, "src", "utils")
];

dirsToEnsure.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`+ Khởi tạo thư mục: ${dir}`);
  }
});

// Helper to transform relative imports to absolute Next.js alias paths & optimize hydration
function transformImports(content) {
  let result = content;
  
  // Thay thế đường dẫn import
  result = result.replace(/import\s+(.*?)\s+from\s+["']\.\.\/types["']/g, 'import $1 from "@/types"');
  result = result.replace(/import\s+(.*?)\s+from\s+["']\.\/components\/(.*?)["']/g, 'import $1 from "@/components/$2"');
  result = result.replace(/import\s+(.*?)\s+from\s+["']\.\/([A-Z].*?)["']/g, 'import $1 from "@/components/$2"');
  result = result.replace(/import\s+(.*?)\s+from\s+["']\.\/types["']/g, 'import $1 from "@/types"');
  result = result.replace(/import\s+(.*?)\s+from\s+["']\.\.\/utils\/phongthuyEngine["']/g, 'import $1 from "@/utils/phongthuyEngine"');

  // Khắc phục lỗi Hydration/SSR bằng cách bọc window.location.origin vào SafeClientOrigin component
  let safeClientImportStr = "";
  if (result.includes("{window.location.origin}")) {
    const alreadyHasSafeClientOriginImport = result.includes("import SafeClientOrigin");
    result = result.replace(/\{window\.location\.origin\}/g, "<SafeClientOrigin />");
    if (!alreadyHasSafeClientOriginImport) {
      safeClientImportStr = `import SafeClientOrigin from "@/components/SafeClientOrigin";\n`;
    }
  }

  // Check if it already has "use client" or if we want to ensure it is there
  let hasUseClient = result.trim().startsWith('"use client"') || result.trim().startsWith("'use client'");
  
  // Strip existing 'use client' at the absolute top to avoid duplicate or displaced directives
  if (hasUseClient) {
    result = result.replace(/^\s*['"]use client['"];?\s*/, "");
  }

  // Put "use client" at the absolute top, followed by our custom import, followed by the rest
  result = `"use client";\n\n` + safeClientImportStr + result;

  return result;
}

// 2. Chép toàn bộ các Components sang Next.js và chèn "use client" (bao gồm cả thư mục con)
function copyComponentsRecursive(srcDir, destDir) {
  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
  }
  const items = fs.readdirSync(srcDir);
  items.forEach(item => {
    const srcPath = path.join(srcDir, item);
    const destPath = path.join(destDir, item);
    const stat = fs.statSync(srcPath);
    if (stat.isDirectory()) {
      copyComponentsRecursive(srcPath, destPath);
    } else if (item.endsWith(".tsx") || item.endsWith(".ts")) {
      let content = fs.readFileSync(srcPath, "utf-8");
      content = transformImports(content);
      fs.writeFileSync(destPath, content, "utf-8");
      console.log(`  -> Sao chép component: ${path.relative(srcComponentsDir, srcPath)}`);
    }
  });
}

if (fs.existsSync(srcComponentsDir)) {
  copyComponentsRecursive(srcComponentsDir, targetComponentsDir);
}

// 2.5. Sao chép và đồng bộ hóa thư mục src/db sang nextjs-app/src/db để đồng nhất thiết lập cơ sở dữ liệu
const srcDbDir = path.join(workspaceRoot, "src", "db");
const targetDbDir = path.join(nextjsRoot, "src", "db");
if (fs.existsSync(srcDbDir)) {
  const dbFiles = fs.readdirSync(srcDbDir);
  dbFiles.forEach(file => {
    const srcPath = path.join(srcDbDir, file);
    const destPath = path.join(targetDbDir, file);
    
    const stat = fs.statSync(srcPath);
    if (stat.isFile()) {
      let content = fs.readFileSync(srcPath, "utf-8");
      
      // Next.js ESM khuyên dùng không nên ghi trực tiếp đuôi mở rộng .ts trong câu lệnh import của chính nó
      content = content.replace(/import\s+(.*?)\s+from\s+["']\.\/schema\.ts["']/g, 'import $1 from "./schema"');
      
      fs.writeFileSync(destPath, content, "utf-8");
      console.log(`  -> Đồng bộ database file: ${file}`);
    }
  });
}

// 2.7. Sao chép và đồng bộ hóa các file types.ts và các utilities phụ trợ
const srcTypesFile = path.join(workspaceRoot, "src", "types.ts");
const targetTypesFile = path.join(nextjsRoot, "src", "types.ts");
if (fs.existsSync(srcTypesFile)) {
  let content = fs.readFileSync(srcTypesFile, "utf-8");
  fs.writeFileSync(targetTypesFile, content, "utf-8");
  console.log("  -> Đồng bộ file: types.ts");
}

const srcPtEngine = path.join(workspaceRoot, "src", "utils", "phongthuyEngine.ts");
const targetPtEngine = path.join(nextjsRoot, "src", "utils", "phongthuyEngine.ts");
if (fs.existsSync(srcPtEngine)) {
  let content = fs.readFileSync(srcPtEngine, "utf-8");
  fs.writeFileSync(targetPtEngine, content, "utf-8");
  console.log("  -> Đồng bộ file: utils/phongthuyEngine.ts");
}

// 2.8. Sao chép các tệp tin public từ /public sang /nextjs-app/public
const srcPublicDir = path.join(workspaceRoot, "public");
const targetPublicDir = path.join(nextjsRoot, "public");
if (!fs.existsSync(targetPublicDir)) {
  fs.mkdirSync(targetPublicDir, { recursive: true });
}
if (fs.existsSync(srcPublicDir)) {
  const publicFiles = fs.readdirSync(srcPublicDir);
  publicFiles.forEach(file => {
    const srcPath = path.join(srcPublicDir, file);
    const destPath = path.join(targetPublicDir, file);
    
    const stat = fs.statSync(srcPath);
    if (stat.isFile()) {
      fs.copyFileSync(srcPath, destPath);
      console.log(`  -> Sao chép tệp static public: ${file}`);
    }
  });
}

// 3. Sao chép và biên dịch src/App.tsx thành AppPageClient.tsx trong Next.js
const appFile = path.join(workspaceRoot, "src", "App.tsx");
if (fs.existsSync(appFile)) {
  let content = fs.readFileSync(appFile, "utf-8");
  content = transformImports(content);
  
  const destAppPageClient = path.join(nextjsRoot, "src", "app", "AppPageClient.tsx");
  fs.writeFileSync(destAppPageClient, content, "utf-8");
  console.log("  -> Tạo AppPageClient.tsx từ nguồn App.tsx thành công!");
}

// 4. Tạo file index page.tsx chính cho Next.js hỗ trợ Dynamic Import (ssr: false)
const destPageMain = path.join(nextjsRoot, "src", "app", "page.tsx");
const pageMainContent = `"use client";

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
`;
fs.writeFileSync(destPageMain, pageMainContent, "utf-8");
console.log("  -> Tạo root page.tsx tối ưu Hydration/SSR thành công!");

// 4.5. Tối ưu hóa các API Routes thành Dynamic Server Endpoints để tránh lỗi Build-time pre-rendering khi on-premise
function optimizeApiRoutes(dir) {
  if (!fs.existsSync(dir)) return;
  const files = fs.readdirSync(dir);
  files.forEach(file => {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      optimizeApiRoutes(fullPath);
    } else if (file === "route.ts" || file === "route.js") {
      let content = fs.readFileSync(fullPath, "utf-8");
      // Thêm khai báo dynamic server endpoint nếu chưa có
      if (!content.includes("export const dynamic")) {
        content = `export const dynamic = "force-dynamic";\n\n` + content;
        fs.writeFileSync(fullPath, content, "utf-8");
        console.log(`  -> Đã tối ưu hóa API Route thành Dynamic Server Endpoint: ${path.relative(nextjsRoot, fullPath)}`);
      }
    }
  });
}

const apiDir = path.join(nextjsRoot, "src", "app", "api");
optimizeApiRoutes(apiDir);
console.log("  -> Tối ưu hóa cấu hình Dynamic Server Endpoints hoàn tất!");

// 5. Đóng gói ZIP file nextjs_source_code.zip bằng AdmZip để đảm bảo mở được trên Windows
function zipNextJSFolder() {
  return new Promise((resolve, reject) => {
    try {
      console.log("\n📦 Đang nén thư mục nextjs-app thành file nextjs_source_code.zip...");
      
      const zipPath = path.join(workspaceRoot, "nextjs_source_code.zip");
      const zip = new AdmZip();
      
      // 1. Thêm các thư mục cốt lõi vào zip
      const srcPath = path.join(nextjsRoot, "src");
      if (fs.existsSync(srcPath)) {
        zip.addLocalFolder(srcPath, "src");
        console.log("  -> Đã nén thư mục: src/");
      }
      
      const publicPath = path.join(nextjsRoot, "public");
      if (fs.existsSync(publicPath)) {
        zip.addLocalFolder(publicPath, "public");
        console.log("  -> Đã nén thư mục: public/");
      }

      // 2. Thêm từng file cấu hình chính ở thư mục gốc của nextjs-app
      const filesToCopy = [
        "package.json",
        "postcss.config.mjs",
        "next.config.js",
        "tsconfig.json",
        ".dockerignore",
        ".env.example",
        "Dockerfile",
        "docker-compose.yaml"
      ];

      for (const fileName of filesToCopy) {
        const filePath = path.join(nextjsRoot, fileName);
        if (fs.existsSync(filePath)) {
          zip.addLocalFile(filePath, "");
          console.log(`  -> Đã nén tệp tin: ${fileName}`);
        } else {
          console.log(`  ⚠️ Cảnh báo: Không tìm thấy tệp tin cấu hình ${fileName} để đóng gói!`);
        }
      }
      
      // Ghi file zip
      zip.writeZip(zipPath);
      
      const stats = fs.statSync(zipPath);
      console.log(`✅ Thành công! Đã ghi file sản phẩm: nextjs_source_code.zip (${stats.size} bytes)`);
      resolve(true);
    } catch (err) {
      reject(err);
    }
  });
}

try {
  await zipNextJSFolder();
  console.log("=== KHỞI TẠO VÀ ĐÓNG GÓI HYBRID ARCHITECTURE NEXT.JS THÀNH CÔNG RỰC RỠ ===");
} catch (err) {
  console.error("❌ Lỗi trong quá trình nén và đóng gói ZIP:", err);
  process.exit(1);
}
