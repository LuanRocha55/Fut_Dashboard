# FutDashboard

Simulador de técnico de futebol que roda no navegador. Você cria o seu treinador, escolhe um clube entre mais de 750 times reais, monta a escalação no campo e disputa partidas e temporadas inteiras, com narração lance a lance.

Feito em JavaScript puro (módulos ES), sem framework e sem etapa de build.

## Funcionalidades

- **Carreira:** criação do treinador, escolha do time e save automático no navegador (IndexedDB), com opção de continuar o jogo depois.
- **Escalação:** campo visual com formações táticas, preenchimento automático, 14 posições (de GOL a CA) e editor de jogadores.
- **Simulação de partidas:** motor próprio com eventos, cartões, VAR (cada árbitro tem um perfil diferente), disputa de pênaltis e narração.
- **Ligas e temporadas:** tabela, rodadas, artilharia, competições continentais, histórico de temporadas e virada de ano.
- **Exportação:** salva a tática como imagem ou JSON.

## Como rodar

Como o código usa módulos ES (`import`/`export`), o navegador não carrega abrindo o `index.html` direto do disco. Use um servidor local na pasta do projeto:

```bash
npx serve .
# ou
python3 -m http.server 8000
```

Depois abra o endereço indicado no terminal. No VS Code, a extensão Live Server também funciona.

## Dados dos times

Os elencos em `data/teams` foram gerados a partir de uma base pública de jogadores do EA FC 25 (Kaggle) pelo script `gerador.js`:

```bash
node gerador.js "Real Madrid"   # gera um time
node gerador.js TODOS           # gera todos
```

Para rodar o gerador, baixe o `all_players.csv` do Kaggle e coloque na pasta do projeto.

## Estrutura

```
index.html          telas (menu, criação de técnico, escolha de time, app)
script/
  core.js           estado do jogo (elenco, formações, partida)
  matchEngine.js    árbitros, adversários e regras da partida
  simulation/       motor da simulação, eventos e visualização
  league*.js        ligas, tabela e calendário
  narrator.js       narração dos lances
  storage.js        salvamento (IndexedDB)
data/               times, lista de ligas e táticas
```

## Autor

**Luan Rocha** · Designer UI/UX e desenvolvedor front-end · Fortaleza, CE
[GitHub](https://github.com/LuanRocha55)
