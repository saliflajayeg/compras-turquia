// ============================================================
//  AJUSTES DEL NEGOCIO — cambia aquí los números y guarda.
// ============================================================
window.CONFIG = {
  // Tipo de cambio: cuántos FCFA vale 1 lira turca (TRY) y 1 euro.
  // TRY actualizado el 05/10/2026 (1 TRY ≈ 11,86 FCFA). Revísalo cada semana.
  TASA_TRY: 11.86,
  TASA_EUR: 655.957, // fijo (el FCFA está atado al euro)

  // Tu margen sobre el precio de la tienda turca (0.20 = 20 %).
  MARGEN: 0.20,

  // Redondeo de precios hacia arriba (500 → 12.340 pasa a 12.500).
  REDONDEO: 500,

  // Envío Turquía → Malabo por avión, en FCFA por kilo.
  // Déjalo en null para mostrar "envío a consultar".
  // Ejemplo: ENVIO_FCFA_KG: 9000
  ENVIO_FCFA_KG: null,

  // Anticipo que pide la agencia al confirmar el pedido (texto libre).
  ANTICIPO: "50 %",

  // Número de WhatsApp que recibe los pedidos (sin + ni espacios).
  WHATSAPP: "905466175501",
  WHATSAPP_VISIBLE: "+90 546 617 55 01",

  // Plazo aproximado de entrega en Malabo.
  PLAZO: "2–4 semanas",
};
