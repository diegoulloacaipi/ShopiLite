# ShopiLite

Base reutilizable de comercio electrónico para Chile. Aplicación independiente con Next.js 15 (App Router), React 19, TypeScript estricto, Tailwind CSS, Lucide React, Prisma 6 + SQLite, SDKs oficiales de Transbank y Mercado Pago, y Nodemailer.

## 1. Instalación local en VS Code

Requisitos: Node.js 22 LTS (mínimo 20.19), npm. Abre la carpeta **ShopiLite** en VS Code y utiliza su terminal.

En Windows (PowerShell):

```powershell
Copy-Item .env.example .env
# Genera SESSION_SECRET y cambia ADMIN_PASSWORD en .env antes de iniciar.
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
npm install
npx prisma db push
npx prisma db seed
npm run dev
```

En Linux/macOS, reemplaza el primer comando por `cp .env.example .env`.

- Tienda: http://localhost:3000
- Admin: http://localhost:3000/admin
- Contraseña inicial: `CambiarEstaClave123!` (cámbiala en `.env`).
- Base de datos: `prisma/dev.db` (se crea automáticamente).
- La carga de demostración crea ocho productos ilustrados y ocho pedidos DEMO con pago simulado. Se incluyen en las métricas y descuentan stock salvo cancelación. No usar en producción. Repetir la carga conserva los productos y omite los pedidos existentes.
- En Administración → Tienda se configura el logo compartido con el favicon y la paleta del panel. Para actualizar una instalación existente ejecuta `npx prisma db push` antes de iniciar.

## 2. Primera compra

1. Entra a la tienda y agrega un producto.
2. Abre el carrito y pasa al checkout.
3. Completa los datos ficticios de despacho y selecciona **Pago simulado**.
4. Presiona **Simular pago**. No se realiza ningún cargo.
5. Desde /admin podrás revisar la orden, alerta, inventario, KPIs y despacho. La campana consulta cada 10 segundos; activa el sonido desde la propia campana (restricción de autoplay del navegador).
6. Abre la orden, prepara el pedido y márcalo como enviado. Puedes imprimir o copiar la etiqueta de entrega.

El modo manual solo funciona si `NODE_ENV !== production` y `ALLOW_MANUAL_TEST=true`. Los totales KPI incluyen órdenes simuladas; no mezcles pruebas y ventas reales.

## 3. Configuración de pagos

En Admin > Pagos, las entradas de credenciales vacías conservan la configuración anterior y no revelan los secretos existentes. Valores guardados en BD tienen prioridad sobre los de .env. En desarrollo, si no se proporcionó PAYMENT_ENCRYPTION_KEY la configuración local se guarda como JSON en SQLite. En producción se exige una clave de 32+ caracteres al guardar credenciales; configura la misma clave en todas las instancias. No compartas la BD ni .env. Configura una clave antes de introducir credenciales reales.

### Webpay Plus REST

Webpay activado por defecto en modo Integración. El adaptador utiliza las constantes públicas de integración exportadas por el SDK si faltan llaves. Cuando se proporcionan ambas, utiliza el par configurado. En producción requiere el Commerce Code y API Key reales asignados al comercio.

- POST /api/payments/webpay/init: recibe `orderId`, genera el token del proveedor.
- GET/POST /api/payments/webpay/commit: recibe `token_ws`, valida token registrado, estado AUTHORIZED, response_code, buy_order, session_id y monto antes de pagar.
- Una interrupción o rechazo no confirma el pago; vuelve a la orden pendiente. Los pagos fallidos o abandonados requieren conciliación.

### Mercado Pago Checkout Pro v2

Desactivado al instalar. Configura Access Token de la aplicación y Public Key (se guarda como configuración; Checkout Pro redirigido no la necesita en el navegador), activa el método y elige ambiente. Usa la API clásica de preferencias solicitada y la consulta API Payment. La documentación actual de MP recomienda Orders para integraciones nuevas; se ha mantenido Preference por el requisito explícito.

- POST /api/payments/mercadopago/init: crea una Preference con ítems, referencias, back_urls y notification_url.
- POST /api/payments/mercadopago/webhook: consulta Payment por ID, exige approved, CLP, monto, referencia y live_mode coincidentes. En producción valida x-signature con el SDK; en pruebas también si se configuró secreto.
- Configura el webhook de pagos en la aplicación de Mercado Pago. Utiliza una URL pública HTTPS alcanzable por el proveedor, no localhost.
- El retorno a /orden/[id] no confirma el pago por sí mismo: la página actualiza el estado cada 5 segundos mientras esté pendiente.

Documentación oficial:

- https://github.com/TransbankDevelopers/transbank-sdk-nodejs
- https://www.mercadopago.cl/developers/es/docs/checkout-pro-preferences/create-payment-preference
- https://www.mercadopago.cl/developers/es/docs/checkout-pro-preferences/additional-settings/optional-notifications

**Importante:** las integraciones externas se han implementado y tipado con los SDK instalados, pero no se efectuaron transacciones remotas ni se probaron credenciales reales. Antes de producción, realiza las pruebas/certificación formal con ambas pasarelas. No cambies ambiente, comercio o credenciales mientras existan transacciones externas pendientes.

## 4. Notificaciones

- `ADMIN_EMAIL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`: envío HTML y texto con pedido y despacho.
- Si falta SMTP, el recibo sale en consola (contiene datos de envío; protege los registros y utiliza datos ficticios durante pruebas).
- `ADMIN_WEBHOOK_URL`: webhook JSON genérico, Discord, Slack o Bot API de Telegram; para Telegram agrega `ADMIN_TELEGRAM_CHAT_ID`.
- Solo configura destinos privados autorizados para compartir datos personales de despacho.
- El estado adminNotified corresponde a la lectura de la campana, no al envío de email.
- El pago y el descuento son atómicos; las notificaciones externas se emiten luego del commit. Por ahora la entrega de correo/webhook es best effort, con errores visibles en consola; para producción se recomienda una cola/outbox durable y reintentos.

## 5. Arquitectura

```
app/
  (store)/                   Tienda, detalle, checkout y comprobante
  admin/
    login/
    (protected)/             Dashboard, productos, órdenes, pagos y tienda
  api/
    products/                CRUD y edición rápida (escritura protegida)
    upload/                  PNG/JPEG/WebP hasta 5 MB, almacenamiento en WebP
    orders/                  Alta pública, gestión protegida y resolver stock
    admin/                   Sesión, alertas, configuración
    payments/                Webpay, Mercado Pago y simulación
components/                  Componentes de UI reutilizables
lib/
  auth.ts                    Sesión HTTP-only firmada, origen verificado
  orders.ts                  Precio servidor, correlativo, pago atómico
  payments/                  PaymentProvider, adaptadores, configuración
  notifications/orderAlert.ts
prisma/
  schema.prisma
  seed.ts
public/
  products/                  Imágenes de ejemplo
  uploads/                   Archivos locales subidos desde el panel
scripts/smoke.mjs            Prueba HTTP de flujo
```

### Integridad de inventario

El servidor ignora precios enviados por el cliente y consulta productos activos, precio y stock reales. El pago se valida por proveedor y el monto esperado. Confirmación + descuento condicional se realizan en una única transacción. Un pago duplicado no modifica stock ni dispara la alerta otra vez. Si dos clientes pagan por las últimas unidades, el segundo pago puede ser válido pero quedarse sin stock: se conserva como PAID con incidencia, no se generan negativos, y el admin debe reponer y usar **Resolver stock** para asignarlo de forma atómica. No hay reserva temporizada en esta primera versión.

El correlativo nace en ORD-1001 y se incrementa atómicamente. Los snapshots mantienen el historial aunque se cambie un producto; no se puede borrar un producto con órdenes.

### Despacho

Esta versión incluye despacho sin cargo adicional (total = subtotal). No calcula tarifas, etiquetas de courier, impuestos ni reembolsos automáticos. No canceles ni modifiques manualmente órdenes con solicitudes externas de pago en curso; concilia con el proveedor.

## 6. Verificación

```bash
npm run typecheck
npm run build
```

Para el smoke test, levanta la app con npm run dev en otra terminal y ejecuta `npm run test:flow`. Utiliza una base de pruebas: crea un producto y una orden simulada, comprueba login, acceso denegado sin sesión, validación de stock y monto, doble confirmación, alerta, lectura y despacho, y visita las pantallas. Los registros de prueba permanecen en la BD; no ejecutar con datos reales.

## 7. Paso a producción

Esta es una base MVP de desarrollo local, no una solución comercial certificada. Antes de producción:

- Cambia ADMIN_PASSWORD y genera SESSION_SECRET y PAYMENT_ENCRYPTION_KEY aleatorios de al menos 32 caracteres. Por ejemplo, `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` (genera cada secreto por separado).
- APP_URL debe ser tu dominio HTTPS exacto; desactiva ALLOW_MANUAL_TEST y comprueba que no aparezca en checkout.
- Para PostgreSQL: cambia provider de sqlite a postgresql, ajusta DATABASE_URL, genera migraciones nuevas específicas del motor, ejecuta prisma migrate deploy y migra los datos de forma controlada. El esquema utiliza tipos compatibles, pero la migración y las pruebas correspondientes no se ejecutaron aquí.
- Usa almacenamiento de imágenes persistente adecuado para despliegue; /public/uploads está diseñado principalmente para ejecución local.
- Añade protección antiabuso distribuida, gestión de usuarios/roles y MFA, monitoreo, conciliación/reembolsos, cola de alertas, reservas de inventario y políticas de privacidad/venta/entrega acordes al negocio. Certifica las pasarelas antes de habilitar pagos reales.

## 8. SEO y publicación

La portada y las fichas activas generan títulos, descripciones, enlaces canónicos, vistas previas sociales y datos estructurados. El archivo `/sitemap.xml` se consulta dinámicamente. Los precios de oferta y el stock se obtienen del catálogo al servir la ficha.

1. Configura `APP_URL` con el origen HTTPS definitivo antes de iniciar el servidor de producción. El modo de desarrollo, localhost y los dominios temporales de Codespaces quedan fuera del índice.
2. En **Administración → Configuraciones → SEO y buscadores**, confirma la ciudad. Deja vacíos el título y la descripción para usar los textos automáticos, o personalízalos.
3. Añade el sitio a [Google Search Console](https://search.google.com/search-console/). Para verificar por etiqueta HTML, elige una propiedad de prefijo de URL, guarda únicamente el valor del atributo `content` en el panel y pulsa Verificar en Google. Para una propiedad de dominio utiliza la verificación DNS.
4. Tras verificar el sitio, envía `sitemap.xml` una vez. Comprueba una ficha en la [prueba de resultados enriquecidos](https://search.google.com/test/rich-results). Las nuevas fichas activas se incorporan automáticamente al mapa. Google decide cuándo rastrear e indexar cada URL.

El atributo `noindex` no restringe el acceso a información. Conserva las protecciones de acceso del panel y mantén los entornos de prueba en privado.

## 9. Reparto por distancia

El cálculo está desactivado por defecto. Mientras esté desactivado el despacho sigue incluido. Al actualizar una instalación SQLite, respalda la base, ejecuta `npx prisma db push` y regenera el cliente con `npx prisma generate`.

1. En **Administración → Configuraciones → Reparto por distancia**, ingresa la latitud y longitud del punto fijo de salida, los radios en km y los precios en CLP. Configura un límite de cobertura para evitar aceptar destinos a cualquier distancia. Activa las tarifas y guarda.
2. En el checkout, escribe la dirección y marca la entrega en el mapa o pulsa **Usar mi ubicación** (requiere permiso y HTTPS o localhost). Revisa el punto rojo y pulsa **Calcular despacho**. La tienda aparece en verde y su ubicación es pública.
3. El servidor calcula la distancia en línea recta desde la tienda. Cada límite está incluido en su tramo. La cotización dura 15 minutos y se invalida si cambia el punto, la dirección o la configuración. El pedido conserva las coordenadas para **Ruta**. Verifica las discrepancias antes de despachar, ya que el mapa no valida la dirección escrita ni el país.

Leaflet usa [mapas de OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/) sin clave. Las solicitudes de mapas revelan al proveedor la zona consultada. Revisa su política de uso antes de publicar. Para probar las tarifas ejecuta `node --require tsx/cjs scripts/delivery.test.ts`.

### Sectores y planificador

En **Administración → Configuraciones → Reparto por distancia → Sectores de reparto**, elige un nombre y marca los vértices del perímetro en orden. Pulsa **Guardar reparto**. Los nombres iniciales son una propuesta para Puerto Montt y no tienen límites predefinidos. Usa contornos simples sin cruces. Puedes deshacer puntos, borrar el contorno, renombrar, agregar o eliminar sectores.

Con tarifas activas, el cliente elige un sector. Si el mapa identifica uno o más polígonos, la selección debe coincidir con uno de ellos. Fuera de los polígonos se permite Otros o un sector sin delimitar. Los casos ambiguos o sin límites requieren revisión. El sector no cambia la tarifa por radio ni sustituye la comprobación de la dirección escrita.

**Administración → Reparto** agrupa los pedidos pagados, en preparación y enviados según los límites actuales. Permite filtrar por fecha de creación en Chile, sector y estado, imprimir la selección y confirmar entregas de pedidos enviados. Si falta un sector y no hay un único polígono aplicable, se busca un nombre de sector en la dirección de Puerto Montt. Estas sugerencias necesitan revisión. Las paradas se ordenan por vecino más cercano desde la tienda en cada grupo. Sin coordenadas quedan al final y el enlace de ruta usa la dirección escrita.

### Modo reparto

Desde **Administración → Reparto → Modo reparto** se abre una vista móvil sin navegación lateral. Conserva el sector y la fecha del planificador y muestra solo pedidos enviados, pagados y sin problemas de stock. El botón **Salir** vuelve al planificador. La vista utiliza la sesión administrativa y no crea un perfil con permisos restringidos.

Confirma la recepción para registrar la entrega y avanzar. **Dejar para después** mueve la parada al final de la lista actual. El contador y los aplazamientos pertenecen al recorrido en pantalla y se reinician al recargar o cambiar de sector. Las entregas reales confirmadas quedan guardadas.

**Practicar con pedidos de prueba** muestra los pedidos enviados con pago simulado. En esta vista se ocultan los enlaces de contacto y navegación y las confirmaciones no modifican pedidos.
