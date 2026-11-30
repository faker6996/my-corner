import Link from "next/link";

// Fallback for paths outside any locale segment.
export default function RootNotFound() {
  return (
    <html lang="vi">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0 }}>
        <main style={{ textAlign: "center" }}>
          <p style={{ fontSize: 14, opacity: 0.6 }}>404</p>
          <h1 style={{ fontWeight: 400 }}>Không tìm thấy trang · Page not found</h1>
          <Link href="/">Về trang chủ · Go home</Link>
        </main>
      </body>
    </html>
  );
}
