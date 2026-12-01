import { Storage } from "../core/appStorage.js";
import { showCustomModal } from "../ui/uiModal.js";
import { getRatingColor } from "../ui/uiGraphics.js";
import { renderApp, switchMainView } from "../ui/uiMain.js";
import { simulateCurrentRound } from "../league/leagueMain.js";
import { renderLeagueData } from "../league/leagueRenderer.js";

export const handleMatchPostGame = async ({
  homeScore,
  awayScore,
  matchInfo,
  currentOpponent,
  homePlayedIds,
  homeScorersIds,
  homeCards,
  homeScorers,
  awayScorers,
  homeAssists,
  awayAssists,
  leagueData,
  currentMatchDate,
  homeInjuriesList,
  homeFitnessTracker,
  homeAssistsIds,
  homeTacklesIds,
  isLeagueMatch,
  isCupMatch,
  leagueMatch,
  cupMatch,
  continentalMatch,
  isHomeInLeague,
  isHomeInCup,
  isHomeInContinental,
  isContinentalMatch,
  awayActivePlayers,
  closeSimulationView,
  squad,
  applyMatchResults,
  registerMatchResult,
}) => {
  let homePlayerRatings = {};
  // Nas variáveis abaixo "home" = time do usuário e "away" = adversário,
  // independentemente do mando de campo.
  const userTeamName = matchInfo.home || "Seu Time";
  const isUserHome = isLeagueMatch
    ? isHomeInLeague
    : isCupMatch
      ? isHomeInCup
      : isContinentalMatch
        ? isHomeInContinental
        : true;
  let compType = "league";
  if (isCupMatch) compType = "cup";
  if (isContinentalMatch) compType = "continental";
  const isWin = homeScore > awayScore;
  const isDraw = homeScore === awayScore;

  let homePenScore = window.simPenalties ? window.simPenalties.home : null;
  let awayPenScore = window.simPenalties ? window.simPenalties.away : null;
  window.simPenalties = null;

  let bestPlayer = { name: "Nenhum", rating: 0 };
  let playersReport = [];

  homePlayedIds.forEach((id) => {
    let p = squad.find((x) => x.id === id);
    if (p) {
      let r = 60; // Nota Base (6.0)
      if (isWin) r += 5;
      if (!isWin && !isDraw) r -= 5;

      let goals = homeScorersIds.filter((gId) => gId === id).length;
      r += goals * 15;

      let card = homeCards.find((c) => c.id === id);
      if (card) {
        if (card.type === "yellow") r -= 5;
        if (card.type === "red") r -= 15;
      }

      const isDef =
        p.aptitude &&
        ["GL", "ZE", "ZD", "LE", "LD", "VOL"].includes(p.aptitude[0]);
      if (isDef) {
        if (awayScore === 0) r += 10;
        else r -= awayScore * 3;
      }

      r += Math.random() * 15 - 7.5; // Fator de aleatoriedade
      const finalRating = Math.max(30, Math.min(100, Math.round(r)));
      // applyMatchResults espera nota de 0 a 10 (antes recebia 30-100)
      homePlayerRatings[id] = finalRating / 10;

      playersReport.push({ name: p.name, rating: finalRating });
      if (finalRating > bestPlayer.rating) {
        bestPlayer = { name: p.name, rating: finalRating };
      }
    }
  });

  playersReport.sort((a, b) => b.rating - a.rating);

  const homeScorersCount = homeScorers.reduce((acc, name) => {
    acc[name] = (acc[name] || 0) + 1;
    return acc;
  }, {});
  const awayScorersCount = awayScorers.reduce((acc, name) => {
    acc[name] = (acc[name] || 0) + 1;
    return acc;
  }, {});
  const homeAssistsCount = homeAssists.reduce((acc, name) => {
    acc[name] = (acc[name] || 0) + 1;
    return acc;
  }, {});
  const awayAssistsCount = awayAssists.reduce((acc, name) => {
    acc[name] = (acc[name] || 0) + 1;
    return acc;
  }, {});

  // Placar exibido na ordem mandante x visitante
  const [leftName, rightName] = isUserHome
    ? [userTeamName, currentOpponent.name]
    : [currentOpponent.name, userTeamName];
  const [leftScore, rightScore] = isUserHome
    ? [homeScore, awayScore]
    : [awayScore, homeScore];
  const [leftPen, rightPen] = isUserHome
    ? [homePenScore, awayPenScore]
    : [awayPenScore, homePenScore];
  let scoreDisplay = `${leftScore} x ${rightScore}`;
  if (homePenScore !== null && awayPenScore !== null) {
    scoreDisplay = `${leftScore} (${leftPen}) - (${rightPen}) ${rightScore}`;
  }

  let scorersHTML =
    '<div style="display: flex; justify-content: space-around; font-size: 0.8rem; margin-bottom: 15px; text-align: left; background: #1a1a1a; padding: 10px; border-radius: 8px;">';
  scorersHTML += `<div><strong style="color: #fff;">Gols (${userTeamName}):</strong><br>`;
  scorersHTML +=
    Object.keys(homeScorersCount).length > 0
      ? Object.entries(homeScorersCount)
          .map(([name, count]) => `⚽ ${name} ${count > 1 ? `(${count})` : ""}`)
          .join("<br>")
      : "Nenhum";
  scorersHTML +=
    `<br><br><strong style="color: #fff;">Assistências (${userTeamName}):</strong><br>`;
  scorersHTML +=
    Object.keys(homeAssistsCount).length > 0
      ? Object.entries(homeAssistsCount)
          .map(([name, count]) => `👟 ${name} ${count > 1 ? `(${count})` : ""}`)
          .join("<br>")
      : "Nenhuma";
  scorersHTML += "</div>";

  scorersHTML += `<div><strong style="color: #fff;">Gols (${currentOpponent.name}):</strong><br>`;
  scorersHTML +=
    Object.keys(awayScorersCount).length > 0
      ? Object.entries(awayScorersCount)
          .map(([name, count]) => `⚽ ${name} ${count > 1 ? `(${count})` : ""}`)
          .join("<br>")
      : "Nenhum";
  scorersHTML +=
    `<br><br><strong style="color: #fff;">Assistências (${currentOpponent.name}):</strong><br>`;
  scorersHTML +=
    Object.keys(awayAssistsCount).length > 0
      ? Object.entries(awayAssistsCount)
          .map(([name, count]) => `👟 ${name} ${count > 1 ? `(${count})` : ""}`)
          .join("<br>")
      : "Nenhuma";
  scorersHTML += "</div></div>";

  let reportHTML = `<div style="text-align: center; margin-bottom: 15px;">
    <h3 style="color: var(--accent); margin: 0 0 5px 0;">Fim de Partida!</h3>
    <p style="font-size: 1.2rem; font-weight: bold; margin: 0;">${leftName} ${scoreDisplay} ${rightName}</p>
  </div>
  <div style="text-align: center; margin-bottom: 15px; color: var(--warning); font-weight: bold;">
    🌟 MVP da Partida: ${bestPlayer.name} (${((bestPlayer.rating || 60) / 10).toFixed(1)})
  </div>
  ${scorersHTML}
  <div style="max-height: 350px; overflow-y: auto; text-align: left; background: #1a1a1a; padding: 10px; border-radius: 8px; font-size: 0.9rem;">`;

  playersReport.forEach((p) => {
    reportHTML += `<div style="display: flex; justify-content: space-between; padding: 8px 5px; border-bottom: 1px solid #333;">
      <span>${p.name}</span>
      <strong style="color: ${getRatingColor(p.rating)}">${((p.rating || 60) / 10).toFixed(1)}</strong>
  </div>`;
  });
  reportHTML += `</div>`;

  await showCustomModal(reportHTML, "alert", "btn-primary");

  let daysPassed = 7;
  if (leagueData) {
    const lastDate = leagueData.lastMatchDate || currentMatchDate - 7;
    daysPassed = currentMatchDate - lastDate;
    if (daysPassed < 1) daysPassed = 7;
    if (daysPassed > 14) daysPassed = 14;
    leagueData.lastMatchDate = currentMatchDate;
  }

  await applyMatchResults(
    homePlayerRatings,
    homeScorersIds,
    homeAssistsIds,
    homeCards,
    homeInjuriesList,
    homeTacklesIds,
    homeFitnessTracker,
    compType,
  );
  const coachForDate = await Storage.getCoachInfo();
  await registerMatchResult(
    userTeamName,
    currentOpponent.name,
    homeScore,
    awayScore,
    {
      isHome: isUserHome,
      compType,
      gameDate: coachForDate?.currentDate || null,
    },
  );

  if (isLeagueMatch) {
    leagueMatch.played = true;
    if (isHomeInLeague) {
      leagueMatch.homeScore = homeScore;
      leagueMatch.awayScore = awayScore;
    } else {
      leagueMatch.homeScore = awayScore;
      leagueMatch.awayScore = homeScore;
    }

    const getTeam = (id) => {
      if (leagueData.divisions) {
        for (let d of leagueData.divisions) {
          let t = d.table.find((x) => x.id === id);
          if (t) return t;
        }
      }
      return leagueData.table.find((x) => x.id === id);
    };

    const homeTeam = getTeam(leagueMatch.home);
    const awayTeam = getTeam(leagueMatch.away);

    if (homeTeam && awayTeam) {
      homeTeam.p++;
      homeTeam.gf += leagueMatch.homeScore;
      homeTeam.ga += leagueMatch.awayScore;
      homeTeam.gd = homeTeam.gf - homeTeam.ga;
      awayTeam.p++;
      awayTeam.gf += leagueMatch.awayScore;
      awayTeam.ga += leagueMatch.homeScore;
      awayTeam.gd = awayTeam.gf - awayTeam.ga;

      if (leagueMatch.homeScore > leagueMatch.awayScore) {
        homeTeam.w++;
        homeTeam.pts += 3;
        awayTeam.l++;
      } else if (leagueMatch.awayScore > leagueMatch.homeScore) {
        awayTeam.w++;
        awayTeam.pts += 3;
        homeTeam.l++;
      } else {
        homeTeam.d++;
        awayTeam.d++;
        homeTeam.pts += 1;
        awayTeam.pts += 1;
      }
    }

    if (!leagueData.scorers) leagueData.scorers = {};
    const updateScorers = (scorersArr, teamName) => {
      scorersArr.forEach((name) => {
        const key = `${name} (${teamName})`;
        if (!leagueData.scorers[key])
          leagueData.scorers[key] = { name, team: teamName, goals: 0 };
        leagueData.scorers[key].goals++;
      });
    };
    updateScorers(isHomeInLeague ? homeScorers : awayScorers, homeTeam.name);
    updateScorers(isHomeInLeague ? awayScorers : homeScorers, awayTeam.name);

    if (!leagueData.assists) leagueData.assists = {};
    const updateAssists = (assistsArr, teamName) => {
      assistsArr.forEach((name) => {
        const key = `${name} (${teamName})`;
        if (!leagueData.assists[key])
          leagueData.assists[key] = {
            name,
            team: teamName,
            assists: 0,
          };
        leagueData.assists[key].assists++;
      });
    };
    updateAssists(isHomeInLeague ? homeAssists : awayAssists, homeTeam.name);
    updateAssists(isHomeInLeague ? awayAssists : homeAssists, awayTeam.name);

    if (!leagueData.ratings) leagueData.ratings = {};
    const updateRatings = (ratingsArr, teamName) => {
      ratingsArr.forEach((p) => {
        const key = `${p.name} (${teamName})`;
        if (!leagueData.ratings[key])
          leagueData.ratings[key] = {
            name: p.name,
            team: teamName,
            sumRatings: 0,
            matches: 0,
          };
        // Mesma escala (0-10) usada nos jogos simulados pela IA
        leagueData.ratings[key].sumRatings += p.rating / 10;
        leagueData.ratings[key].matches++;
      });
    };
    updateRatings(playersReport, userTeamName);
    const awayPlayersReport = awayActivePlayers.map((p) => {
      let r = 60 + (!isWin && !isDraw ? 5 : 0) - (isWin ? 5 : 0);
      r += awayScorers.filter((n) => n === p.name).length * 15;
      return {
        name: p.name,
        rating: Math.max(30, Math.min(100, Math.round(r + (Math.random() * 15 - 7.5)))),
      };
    });
    updateRatings(awayPlayersReport, currentOpponent.name);

    await Storage.saveLeagueData(leagueData);

    // As outras partidas da rodada são sempre simuladas. Antes, se o usuário
    // respondia "não", a rodada não avançava e o mesmo jogo podia ser
    // disputado de novo, somando pontos em dobro.
    {
      await simulateCurrentRound(true);

      const updatedLeague = await Storage.getLeagueData();
      const updatedUserDiv =
        updatedLeague && updatedLeague.divisions
          ? updatedLeague.divisions.find((d) => d.table.some((t) => t.isUser))
          : updatedLeague;

      if (
        updatedLeague &&
        updatedUserDiv &&
        updatedUserDiv.rounds &&
        updatedLeague.currentRound <= updatedUserDiv.rounds.length
      ) {
        const playNext = await showCustomModal(
          "Rodada da Liga finalizada! Deseja ir para a Prancheta Tática se preparar para o PRÓXIMO JOGO?",
          "confirm",
          "btn-primary",
        );
        if (playNext) {
          closeSimulationView();
          switchMainView("pitch"); // Abre a prancheta para escalar o time
          return;
        }
      }

      closeSimulationView();
      switchMainView("league");
      renderLeagueData();
      showCustomModal(
        "Rodada finalizada com sucesso! A tabela da Liga foi atualizada.",
        "alert",
        "btn-primary",
      );
      return; // Termina a execução para não abrir o Dashboard
    }
  } else if (isCupMatch) {
    cupMatch.played = true;
    if (isHomeInCup) {
      cupMatch.homeScore = homeScore;
      cupMatch.awayScore = awayScore;
      if (homePenScore !== null && awayPenScore !== null) {
        cupMatch.homePen = homePenScore;
        cupMatch.awayPen = awayPenScore;
      }
    } else {
      cupMatch.homeScore = awayScore;
      cupMatch.awayScore = homeScore;
      if (homePenScore !== null && awayPenScore !== null) {
        cupMatch.homePen = awayPenScore;
        cupMatch.awayPen = homePenScore;
      }
    }
    await Storage.saveLeagueData(leagueData);
    // O restante da fase é simulado junto com a próxima rodada da liga
    // (simulateCurrentRound), que já trata ida/volta, pênaltis e final.
    // A simulação duplicada que existia aqui foi removida.
    closeSimulationView();
    renderApp();
    showCustomModal(
      "Resultado registrado! Os demais jogos desta fase da Copa serão disputados junto com a próxima rodada da Liga.",
      "alert",
      "btn-primary",
    );
    return;
  } else if (isContinentalMatch) {
    continentalMatch.played = true;
    if (isHomeInContinental) {
      continentalMatch.homeScore = homeScore;
      continentalMatch.awayScore = awayScore;
      if (homePenScore !== null && awayPenScore !== null) {
        continentalMatch.homePen = homePenScore;
        continentalMatch.awayPen = awayPenScore;
      }
    } else {
      continentalMatch.homeScore = awayScore;
      continentalMatch.awayScore = homeScore;
      if (homePenScore !== null && awayPenScore !== null) {
        continentalMatch.homePen = awayPenScore;
        continentalMatch.awayPen = homePenScore;
      }
    }

    // Fase de grupos: atualiza a tabela do grupo (o simulador da IA pula
    // jogos já disputados, então ninguém mais faria isso).
    const cont = leagueData.continentalCup;
    if (cont && cont.currentPhaseIndex < 3 && Array.isArray(cont.groups)) {
      const group = cont.groups.find((g) => (g.matches || []).includes(continentalMatch));
      if (group) {
        const hTeam = group.teams.find((t) => t.id === continentalMatch.home);
        const aTeam = group.teams.find((t) => t.id === continentalMatch.away);
        if (hTeam && aTeam) {
          const hs = continentalMatch.homeScore;
          const as = continentalMatch.awayScore;
          hTeam.p++;
          aTeam.p++;
          hTeam.gf += hs;
          hTeam.ga += as;
          hTeam.gd = hTeam.gf - hTeam.ga;
          aTeam.gf += as;
          aTeam.ga += hs;
          aTeam.gd = aTeam.gf - aTeam.ga;
          if (hs > as) {
            hTeam.w++;
            hTeam.pts += 3;
            aTeam.l++;
          } else if (as > hs) {
            aTeam.w++;
            aTeam.pts += 3;
            hTeam.l++;
          } else {
            hTeam.d++;
            aTeam.d++;
            hTeam.pts += 1;
            aTeam.pts += 1;
          }
        }
      }
    }
    await Storage.saveLeagueData(leagueData);
    closeSimulationView();
    renderApp();
    showCustomModal(
      "Resultado registrado! Os demais jogos desta fase continental serão disputados junto com a próxima rodada da Liga.",
      "alert",
      "btn-primary",
    );
    return;
  }

  closeSimulationView();
  renderApp();
};
