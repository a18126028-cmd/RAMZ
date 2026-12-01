import { getStore } from "@netlify/blobs";

const headers = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers });
}

function isAdmin(request) {
  const configuredPassword = process.env.ADMIN_PASSWORD;
  return Boolean(configuredPassword) &&
    request.headers.get("x-admin-password") === configuredPassword;
}

export default async (request) => {
  const store = getStore("neosantara-orders");
  if (request.method === "GET") {
    if (!isAdmin(request)) return json({ error: "Unauthorized" }, 401);
    try {
      const { blobs } = await store.list();
      const orders = await Promise.all(blobs.map(({ key }) => store.get(key, { type: "json" })));
      orders.sort((a, b) => new Date(b.dibuatPada || 0) - new Date(a.dibuatPada || 0));
      return json(orders);
    } catch (error) {
      console.error("Failed to read orders:", error);
      return json({ error: "Failed to read orders" }, 500);
    }
  }

  if (request.method === "POST") {
    try {
      const order = await request.json();
      const required = ["nama", "cabang", "menu", "total"];
      if (!order || typeof order !== "object" || required.some((key) => !String(order[key] || "").trim())) {
        return json({ error: "Data pesanan belum lengkap." }, 400);
      }
      const savedOrder = {
        id: `#NS-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`,
        nama: String(order.nama).slice(0, 120),
        cabang: String(order.cabang).slice(0, 120),
        menu: String(order.menu).slice(0, 2000),
        total: String(order.total).slice(0, 40),
        tamu: String(order.tamu || "").slice(0, 10),
        tanggal: String(order.tanggal || "").slice(0, 20),
        jam: String(order.jam || "").slice(0, 20),
        metode: String(order.metode || "").slice(0, 80),
        catatan: String(order.catatan || "-").slice(0, 1000),
        status: "Diproses",
        dibuatPada: new Date().toISOString(),
      };
      await store.set(savedOrder.id, JSON.stringify(savedOrder), { metadata: { createdAt: savedOrder.dibuatPada } });
      return json({ ok: true, id: savedOrder.id }, 201);
    } catch (error) {
      console.error("Failed to save order:", error);
      return json({ error: "Failed to save order" }, 500);
    }
  }

  return json({ error: "Method not allowed" }, 405);
};
