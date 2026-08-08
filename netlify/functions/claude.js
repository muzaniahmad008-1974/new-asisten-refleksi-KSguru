// Fungsi serverless (Netlify) yang meneruskan permintaan chat ke Anthropic API.
// API key TETAP DI SERVER — tidak pernah dikirim ke browser pengguna.
//
// Wajib mengatur environment variable ANTHROPIC_API_KEY di dashboard
// Netlify Anda (lihat README.md). Bersama netlify.toml, endpoint ini
// otomatis bisa diakses lewat /api/claude — sama seperti versi Vercel.

export const handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: "ANTHROPIC_API_KEY belum diatur di server. Tambahkan environment variable ini di pengaturan Netlify Anda.",
      }),
    };
  }

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: event.body,
    });
    const data = await response.text();
    return { statusCode: response.status, headers: { "Content-Type": "application/json" }, body: data };
  } catch {
    return { statusCode: 500, body: JSON.stringify({ error: "Gagal menghubungi Anthropic API." }) };
  }
};
