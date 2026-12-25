import assert from "node:assert/strict";
const base = process.env.APP_URL || "http://localhost:3000";
const password = process.env.ADMIN_PASSWORD || "CambiarEstaClave123!";
let cookie = "";
async function request(path, method = "GET", body, authorized = false) {
  const headers = { Origin: new URL(base).origin };
  if (authorized) headers.Cookie = cookie;
  if (body !== undefined && !(body instanceof FormData))
    headers["Content-Type"] = "application/json";
  const res = await fetch(base + path, {
    method,
    headers,
    body:
      body === undefined
        ? undefined
        : body instanceof FormData
          ? body
          : JSON.stringify(body),
    redirect: "manual",
  });
  const out = await res.json().catch(() => null);
  return { status: res.status, out, cookie: res.headers.get("set-cookie") };
}
try {
  const denied = await request("/api/admin/alerts");
  assert.equal(denied.status, 401);
  const auth = await request("/api/admin/login", "POST", { password });
  assert.equal(auth.status, 200);
  cookie = auth.cookie.split(";")[0];
  assert.ok(auth.cookie.includes("HttpOnly"));
  const slug = "smoke-" + Date.now();
  const created = await request(
    "/api/products",
    "POST",
    {
      title: "Producto prueba automatizada",
      slug,
      description: "Solo pruebas",
      category: "Pruebas",
      price: 1234,
      compareAtPrice: 1500,
      stock: 5,
      sku: "SMOKE",
      images: [],
      active: true,
    },
    true,
  );
  assert.equal(created.status, 201, JSON.stringify(created));
  const p = created.out;
  const invalid = await request("/api/orders", "POST", {
    customerName: "Cliente prueba",
    customerEmail: "test@example.invalid",
    customerPhone: "912345678",
    shippingAddress: "Calle de prueba 123",
    shippingCity: "Puerto Montt",
    paymentGateway: "MANUAL_TEST",
    items: [{ productId: p.id, quantity: 6 }],
  });
  assert.equal(invalid.status, 409);
  const input = {
    customerName: "Cliente prueba",
    customerEmail: "test@example.invalid",
    customerPhone: "912345678",
    shippingAddress: "Calle de prueba 123",
    shippingCity: "Puerto Montt",
    paymentGateway: "MANUAL_TEST",
    items: [{ productId: p.id, quantity: 2 }],
    totalAmount: 1,
  };
  const invalidPhone = await request("/api/orders", "POST", {
    ...input,
    customerPhone: "+5691234",
  });
  assert.equal(invalidPhone.status, 400);
  const order = await request("/api/orders", "POST", {
    ...input,
    customerPhone: "+56 9 1234 5678",
  });
  assert.equal(order.status, 201, JSON.stringify(order));
  assert.equal(order.out.totalAmount, 2468);
  const id = order.out.id;
  const change = async (orderId, status, cancellationReason) =>
    (
      await request(
        "/api/orders/" + orderId,
        "PATCH",
        { status, cancellationReason },
        true,
      )
    ).status;
  const orders = async () =>
    (await request("/api/orders", "GET", undefined, true)).out;
  assert.equal(await change(id, "SHIPPED"), 409);
  assert.ok(!(await orders()).some((row) => row.id === id));
  const paid = await request("/api/payments/manual", "POST", { orderId: id });
  assert.equal(paid.status, 200, JSON.stringify(paid));
  assert.equal(
    (await orders()).find((row) => row.id === id).customerPhone,
    "+56912345678",
  );
  const repeated = await request("/api/payments/manual", "POST", {
    orderId: id,
  });
  assert.equal(repeated.status, 200);
  const products = await request("/api/products");
  assert.equal(products.out.find((x) => x.id === p.id).stock, 3);
  const alerts = await request("/api/admin/alerts", "GET", undefined, true);
  assert.ok(alerts.out.alerts.some((a) => a.id === id));
  const acknowledged = await request(
    "/api/admin/alerts",
    "POST",
    { ids: [id] },
    true,
  );
  assert.equal(acknowledged.status, 200);
  const afterAlerts = await request(
    "/api/admin/alerts",
    "GET",
    undefined,
    true,
  );
  assert.ok(!afterAlerts.out.alerts.some((a) => a.id === id));
  assert.equal(
    (await request("/api/orders/" + id, "PATCH", { status: "PREPARING" }, true))
      .status,
    200,
  );
  assert.equal(
    (await request("/api/orders/" + id, "PATCH", { status: "SHIPPED" }, true))
      .status,
    200,
  );
  assert.equal(
    (await request("/api/orders", "GET", undefined, true)).out.find(
      (o) => o.id === id,
    ).status,
    "SHIPPED",
  );
  assert.equal(await change(id, "DELIVERED"), 200);
  assert.equal(await change(id, "CANCELLED", "Solicitud"), 409);
  // Simula dos órdenes pendientes que compiten por las últimas unidades.
  const pendingA = await request("/api/orders", "POST", input);
  const pendingB = await request("/api/orders", "POST", input);
  assert.equal(pendingA.status, 201);
  assert.equal(pendingB.status, 201);
  assert.equal(
    (
      await request("/api/payments/manual", "POST", {
        orderId: pendingA.out.id,
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await request("/api/payments/manual", "POST", {
        orderId: pendingB.out.id,
      })
    ).status,
    200,
  );
  const incident = (
    await request("/api/orders", "GET", undefined, true)
  ).out.find((o) => o.id === pendingB.out.id);
  assert.equal(incident.status, "PAID");
  assert.equal(incident.inventoryIssue, true);
  assert.equal(
    (await request("/api/products")).out.find((x) => x.id === p.id).stock,
    1,
  );
  assert.equal(
    (
      await request(
        "/api/orders/" + incident.id + "/inventory",
        "POST",
        undefined,
        true,
      )
    ).status,
    409,
  );
  assert.equal(
    (await request("/api/products/" + p.id, "PATCH", { stock: 4 }, true))
      .status,
    200,
  );
  assert.equal(
    (
      await request(
        "/api/orders/" + incident.id + "/inventory",
        "POST",
        undefined,
        true,
      )
    ).status,
    200,
  );
  assert.equal(
    (await request("/api/products")).out.find((x) => x.id === p.id).stock,
    2,
  );
  assert.equal(
    (
      await request(
        "/api/orders/" + incident.id + "/inventory",
        "POST",
        undefined,
        true,
      )
    ).status,
    409,
  );
  assert.equal(await change(incident.id, "CANCELLED", "  "), 400);
  assert.equal(await change(incident.id, "CANCELLED", "Cliente desistió"), 200);
  assert.equal(await change(incident.id, "CANCELLED", "Repetida"), 409);
  const cancelled = (await orders()).find((row) => row.id === incident.id);
  assert.equal(cancelled.cancellationReason, "Cliente desistió");
  assert.equal(cancelled.status, "CANCELLED");
  assert.equal(
    (await request("/api/products")).out.find((x) => x.id === p.id).stock,
    4,
  );
  for (const path of [
    "/",
    "/checkout",
    "/producto/" + slug,
    "/orden/" + id,
    "/admin",
    "/admin/productos",
    "/admin/ordenes",
    "/admin/ordenes/" + id,
    "/admin/pagos",
    "/admin/tienda",
  ]) {
    const res = await fetch(base + path, {
      headers: { Cookie: cookie },
      redirect: "manual",
    });
    assert.equal(res.status, 200, path + ": " + res.status);
  }
  const logout = await request("/api/admin/logout", "POST", undefined, true);
  assert.equal(logout.status, 200);
  console.log(
    "PASS: protección admin, login, producto, stock insuficiente, precio servidor, pago, idempotencia, stock -2, alerta, lectura, despacho, entrega, cancelación con motivo, resolución de incidencia y páginas.",
  );
} catch (e) {
  console.error(e);
  process.exitCode = 1;
}
