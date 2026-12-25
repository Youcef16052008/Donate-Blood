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
          color: "#2a1419",
          background: "#fff",
        }}
      >
        <main style={{ padding: 24, maxWidth: 460, textAlign: "center", lineHeight: 1.8 }}>
          <h1 style={{ fontSize: 28 }}>حياة DZ غير متاحة مؤقتًا</h1>
          <p>نعمل على إعادتها. للطوارئ اتصل بالحماية المدنية: 14 أو 1021.</p>
          <p lang="fr" dir="ltr">
            HayatDZ est momentanément indisponible. Urgence : Protection civile, 14 ou 1021.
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
            أعد المحاولة / Réessayer
          </button>
        </main>
      </body>
    </html>
  );
}
