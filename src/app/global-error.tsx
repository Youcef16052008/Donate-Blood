"use client";

/** Last resort when even the layout cannot render, for example while the database restarts. */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="ar" dir="rtl">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          fontFamily: "Tahoma, sans-serif",
          color: "#0f172a",
          background: "linear-gradient(180deg,#fff7f8 0%,#ffffff 100%)",
        }}
      >
        <main style={{ padding: 24, maxWidth: 560, width: "100%", textAlign: "center", lineHeight: 1.8 }}>
          <div style={{ width: 72, height: 72, margin: "0 auto 16px", borderRadius: 20, background: "#fff1f2", display: "grid", placeItems: "center", fontSize: 34 }}>??</div>
          <h1 style={{ fontSize: 30, margin: "0 0 10px", color: "#9f1239" }}>???? DZ ??? ????? ??????</h1>
          <p style={{ margin: "0 0 14px", color: "#334155" }}>?? ????? ?? ??????? ??????? ????. ???? ??????? ??? ?????.</p>
          <div style={{ background: "#fff", border: "1px solid #fecdd3", borderRadius: 18, padding: 16, margin: "18px 0", textAlign: "start" }}>
            <p style={{ margin: 0, fontWeight: 700, color: "#9f1239" }}>??????? ????:</p>
            <p style={{ margin: "8px 0 0" }}>??????? ???????: <strong style={{ fontSize: 22 }}>14</strong> ?? <strong style={{ fontSize: 22 }}>1021</strong></p>
            <p style={{ margin: "8px 0 0", color: "#475569" }}>????? ????? ??????? ?????? ?????? ??????????? ????? ??????.</p>
          </div>
          <p lang="fr" dir="ltr" style={{ margin: "0 0 18px", color: "#475569" }}>
            HayatDZ est momentan?ment indisponible. Urgence : Protection civile <strong>14</strong> ou <strong>1021</strong>.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              minHeight: 48,
              padding: "0 24px",
              border: 0,
              borderRadius: 14,
              background: "#c93756",
              color: "#fff",
              fontSize: 17,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            ??? ???????? / R?essayer
          </button>
        </main>
      </body>
    </html>
  );
}
