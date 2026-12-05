export function dbgToast(msg, bg = "#222", duration = 4000) {
  // Logs desativados na interface a pedido do usuário
  // Mantendo apenas no console para depuração via F12
  console.log("[DBG]", msg);
}

if (typeof window !== "undefined") {
  window.addEventListener("dbgToast", (e) => {
    dbgToast(e?.detail?.msg, e?.detail?.color);
  });
}
