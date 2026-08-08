// Fungsi serverless (Vercel) yang meneruskan permintaan chat ke Anthropic API.
// API key TETAP DI SERVER — tidak pernah dikirim ke browser pengguna.
//
// Wajib mengatur environment variable ANTHROPIC_API_KEY di dashboard
// hosting Anda (lihat README.md).

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    res.status(500).json({
      error: "ANTHROPIC_API_KEY belum diatur di server. Tambahkan environment variable ini di pengaturan hosting Anda.",
    });
    return;
  }

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify(req.body),
    });
    const data = await response.json();
    res.status(response.status).json(data);
  } catch {
    res.status(500).json({ error: "Gagal menghubungi Anthropic API." });
  }
}
