import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "bachtv";

/** Default share image: paper ground, ink wordmark, one signal mark. */
export default async function OpenGraphImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const line = locale === "en" ? "Software, open-source libraries and notes." : "Phần mềm, thư viện mã nguồn mở và ghi chép.";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#f6f4ef", color: "#141414", padding: 80 }}>
        <div style={{ fontSize: 32, display: "flex", alignItems: "center", gap: 20 }}>
          <svg width="72" height="72" viewBox="0 0 64 64">
            <rect width="64" height="64" rx="14" fill="#141414" />
            <path d="M18 46V18h28" stroke="#f6f4ef" strokeWidth="7" strokeLinecap="square" fill="none" />
            <circle cx="42" cy="42" r="6" fill="#ff5b1f" />
          </svg>
          <span style={{ display: "flex" }}>
            bachtv<span style={{ color: "#ff5b1f" }}>.</span>
          </span>
        </div>
        <div style={{ fontSize: 76, lineHeight: 1.05, maxWidth: 960, letterSpacing: -2 }}>{line}</div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, color: "#5e5b55" }}>
          <span>Trần Văn Bách</span>
          <span>github.com/faker6996</span>
        </div>
      </div>
    ),
    size,
  );
}
