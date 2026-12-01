import {
  squad,
  activePlayerId,
  setActivePlayerId,
  removePlayer,
  updatePlayerData,
} from "../core/appCore.js";
import { showCustomModal } from "../ui/uiModal.js";
import { renderApp } from "../ui/uiMain.js";
import {
  formatMoney,
  getPlayerMarketValue,
  formatGameDateShort,
  getTransferWindowMonthsLabel,
} from "../core/appUtils.js";
import { Storage } from "../core/appStorage.js";

export async function openMenu(id) {
  setActivePlayerId(id);
  const { switchMainView } = await import("../ui/views.js");
  const { renderPlayerDetail } = await import("../ui/render.js");

  switchMainView("playerDetail");
  renderPlayerDetail(id);
}

export async function sellPlayer(id) {
  const coach = await Storage.getCoachInfo();
  const { isTransferWindowOpen } = await import("../core/appUtils.js");

  const calType = coach?.calendarType || "eu";
  if (!coach || !isTransferWindowOpen(coach.currentDate, calType)) {
    showCustomModal(
      `<strong>Janela Fechada!</strong><br><br>Vendas só são permitidas durante os períodos de transferência (${getTransferWindowMonthsLabel(calType)}).`,
      "alert",
      "btn-danger",
    );
    return;
  }

  const p = squad.find((x) => x.id === id);
  // Antes usava p.marketValue (geralmente vazio) e a venda rendia €0
  const sellValue = p ? Math.round(getPlayerMarketValue(p) * 0.8) : 0;

  const proceed = await showCustomModal(
    `Deseja vender <strong>${p ? p.name : "este jogador"}</strong>?<br><br>Retorno financeiro: <strong>${formatMoney(sellValue)}</strong>.`,
    "confirm",
    "btn-danger",
  );

  if (proceed) {
    coach.budget += sellValue;
    if (!coach.transactions) coach.transactions = [];
    coach.transactions.push({
      type: "revenue",
      desc: `Venda de ${p ? p.name : "jogador"} (mercado)`,
      amount: sellValue,
      date: coach.currentDate
        ? formatGameDateShort(coach.currentDate)
        : new Date().toLocaleDateString("pt-BR"),
    });
    // Propostas pendentes por esse jogador deixam de valer
    coach.proposals = (coach.proposals || []).filter((x) => x.playerId !== id);
    await Storage.saveCoachInfo(coach);
    removePlayer(id);
    const { switchMainView } = await import("../ui/views.js");
    switchMainView("dashboard");
    renderApp();
    showCustomModal(`Venda realizada! ${formatMoney(sellValue)} adicionados ao orçamento.`, "alert", "btn-primary");
  }
}

export async function releasePlayer(id) {
  const p = squad.find((x) => x.id === id);
  const proceed = await showCustomModal(
    `Deseja rescindir o contrato de <strong>${p ? p.name : "este jogador"}</strong>?<br><br><span style="color:var(--danger); font-weight:bold;">Atenção:</span> O clube não receberá nenhum valor por esta ação.`,
    "confirm",
    "btn-danger",
  );

  if (proceed) {
    const coach = await Storage.getCoachInfo();
    if (coach && coach.proposals) {
      coach.proposals = coach.proposals.filter((x) => x.playerId !== id);
      await Storage.saveCoachInfo(coach);
    }
    removePlayer(id);
    const { switchMainView } = await import("../ui/views.js");
    switchMainView("dashboard");
    renderApp();
    showCustomModal(`Contrato de <strong>${p ? p.name : "Atleta"}</strong> rescindido.`, "alert", "btn-secondary");
  }
}

// Funções legadas mantidas para compatibilidade se necessário, mas simplificadas
export function setEditMode() { }
export function initEditorEvents() { }
export function closeMenu() {
  import("../ui/views.js").then(m => m.switchMainView("dashboard"));
}
