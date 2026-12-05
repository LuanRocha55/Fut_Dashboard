const fs = require("fs");
const path = require("path");
const {
  parseCSVLine,
  normalizeString,
  buildColumnIndex,
} = require("../build_tools/gerador.js");

const DB_COLUMNS = [
  "name",
  "name_norm",
  "ovr",
  "position",
  "alt_positions",
  "nation",
  "team",
  "league",
  "age",
  "foot",
  "playstyles",
  "pac",
  "sho",
  "pas",
  "dri",
  "def",
  "phy",
  "stamina",
  "acceleration",
  "sprint_speed",
  "positioning",
  "finishing",
  "shot_power",
  "long_shots",
  "volleys",
  "penalties",
  "vision",
  "crossing",
  "fk_acc",
  "short_passing",
  "long_passing",
  "curve",
  "agility",
  "balance",
  "reactions",
  "ball_control",
  "composure",
  "interceptions",
  "heading_acc",
  "def_aware",
  "stand_tackle",
  "slide_tackle",
  "jumping",
  "strength",
  "aggression",
  "gk_diving",
  "gk_handling",
  "gk_kicking",
  "gk_positioning",
  "gk_reflexes",
];

function toInt(val) {
  const n = parseInt(val, 10);
  return Number.isFinite(n) ? n : 0;
}

function getStr(row, idx) {
  if (idx === -1 || row[idx] === undefined || row[idx] === "") return null;
  return String(row[idx]).trim();
}

function getInt(row, idx) {
  if (idx === -1 || row[idx] === undefined || row[idx] === "") return 0;
  return toInt(row[idx]);
}

/**
 * Converte uma linha CSV já parseada em um objeto e tupla ordenada de colunas do SQLite.
 */
function buildDbRow(values, cols) {
  const name = getStr(values, cols.idxName) || "";
  const record = {
    name,
    name_norm: normalizeString(name),
    ovr: getInt(values, cols.idxOvr),
    position: getStr(values, cols.idxPos),
    alt_positions: getStr(values, cols.idxAltPos),
    nation: getStr(values, cols.idxNat),
    team: getStr(values, cols.idxClub),
    league: getStr(values, cols.idxLeague),
    age: getInt(values, cols.idxAge),
    foot: getStr(values, cols.idxFoot),
    playstyles: getStr(values, cols.idxPlayStyle),
    pac: getInt(values, cols.idxPac),
    sho: getInt(values, cols.idxSho),
    pas: getInt(values, cols.idxPas),
    dri: getInt(values, cols.idxDri),
    def: getInt(values, cols.idxDef),
    phy: getInt(values, cols.idxPhy),
    stamina: getInt(values, cols.idxSta),
    acceleration: getInt(values, cols.idxAcc),
    sprint_speed: getInt(values, cols.idxSpr),
    positioning: getInt(values, cols.idxPosit),
    finishing: getInt(values, cols.idxFinish),
    shot_power: getInt(values, cols.idxShotP),
    long_shots: getInt(values, cols.idxLongS),
    volleys: getInt(values, cols.idxVolleys),
    penalties: getInt(values, cols.idxPenalties),
    vision: getInt(values, cols.idxVision),
    crossing: getInt(values, cols.idxCrossing),
    fk_acc: getInt(values, cols.idxFKAcc),
    short_passing: getInt(values, cols.idxShortP),
    long_passing: getInt(values, cols.idxLongP),
    curve: getInt(values, cols.idxCurve),
    agility: getInt(values, cols.idxAgi),
    balance: getInt(values, cols.idxBal),
    reactions: getInt(values, cols.idxRea),
    ball_control: getInt(values, cols.idxBallC),
    composure: getInt(values, cols.idxComp),
    interceptions: getInt(values, cols.idxInt),
    heading_acc: getInt(values, cols.idxHead),
    def_aware: getInt(values, cols.idxDefAw),
    stand_tackle: getInt(values, cols.idxStandT),
    slide_tackle: getInt(values, cols.idxSlideT),
    jumping: getInt(values, cols.idxJump),
    strength: getInt(values, cols.idxStr),
    aggression: getInt(values, cols.idxAgg),
    gk_diving: getInt(values, cols.idxDiv),
    gk_handling: getInt(values, cols.idxHan),
    gk_kicking: getInt(values, cols.idxKic),
    gk_positioning: getInt(values, cols.idxPosGk),
    gk_reflexes: getInt(values, cols.idxRef),
  };

  const tuple = DB_COLUMNS.map((c) => record[c]);
  return { record, tuple };
}

function migrateCsvToSqlite({
  csvPath = path.join(__dirname, "../all_players.csv"),
  dbPath = path.join(__dirname, "players.db"),
} = {}) {
  let Database;
  try {
    Database = require("better-sqlite3");
  } catch {
    throw new Error(
      "Módulo 'better-sqlite3' não encontrado. Execute 'npm install' para instalar better-sqlite3 antes de rodar a migração SQLite.",
    );
  }

  if (!fs.existsSync(csvPath)) {
    throw new Error(`CSV não encontrado: ${csvPath}`);
  }

  if (fs.existsSync(dbPath)) fs.unlinkSync(dbPath);
  const db = new Database(dbPath);

  try {
    db.exec(`
      CREATE TABLE players (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        name_norm TEXT,
        ovr INTEGER,
        position TEXT,
        alt_positions TEXT,
        nation TEXT,
        team TEXT,
        league TEXT,
        age INTEGER,
        foot TEXT,
        playstyles TEXT,
        pac INTEGER,
        sho INTEGER,
        pas INTEGER,
        dri INTEGER,
        def INTEGER,
        phy INTEGER,
        stamina INTEGER,
        acceleration INTEGER,
        sprint_speed INTEGER,
        positioning INTEGER,
        finishing INTEGER,
        shot_power INTEGER,
        long_shots INTEGER,
        volleys INTEGER,
        penalties INTEGER,
        vision INTEGER,
        crossing INTEGER,
        fk_acc INTEGER,
        short_passing INTEGER,
        long_passing INTEGER,
        curve INTEGER,
        agility INTEGER,
        balance INTEGER,
        reactions INTEGER,
        ball_control INTEGER,
        composure INTEGER,
        interceptions INTEGER,
        heading_acc INTEGER,
        def_aware INTEGER,
        stand_tackle INTEGER,
        slide_tackle INTEGER,
        jumping INTEGER,
        strength INTEGER,
        aggression INTEGER,
        gk_diving INTEGER,
        gk_handling INTEGER,
        gk_kicking INTEGER,
        gk_positioning INTEGER,
        gk_reflexes INTEGER
      );
      CREATE INDEX idx_player_name ON players(name);
      CREATE INDEX idx_player_name_norm ON players(name_norm);
      CREATE INDEX idx_player_team ON players(team);
    `);

    const csvText = fs
      .readFileSync(csvPath, "utf8")
      .replace(/^\uFEFF/, "")
      .replace(/\r\n?/g, "\n");
    const lines = csvText.split("\n").filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      throw new Error("O arquivo CSV está vazio.");
    }

    const firstLine = lines[0];
    const sep = firstLine.includes(";")
      ? ";"
      : firstLine.includes("\t")
        ? "\t"
        : ",";

    const headers = parseCSVLine(firstLine, sep);
    const cols = buildColumnIndex(headers);

    const placeholders = DB_COLUMNS.map(() => "?").join(", ");
    const insert = db.prepare(
      `INSERT INTO players (${DB_COLUMNS.join(", ")}) VALUES (${placeholders})`,
    );

    let inserted = 0;
    db.transaction(() => {
      for (let i = 1; i < lines.length; i++) {
        const values = parseCSVLine(lines[i], sep);
        const { tuple } = buildDbRow(values, cols);
        if (!tuple[0]) continue;
        insert.run(...tuple);
        inserted++;
      }
    })();

    return { inserted, dbPath };
  } finally {
    db.close();
  }
}

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const eq = a.indexOf("=");
      if (eq !== -1) {
        opts[a.slice(2, eq)] = a.slice(eq + 1);
      } else {
        const key = a.slice(2);
        const next = argv[i + 1];
        if (next && !next.startsWith("--")) {
          opts[key] = next;
          i++;
        } else {
          opts[key] = true;
        }
      }
    }
  }
  return opts;
}

if (require.main === module) {
  const opts = parseArgs(process.argv.slice(2));
  const csvPath = opts.csv
    ? path.resolve(opts.csv)
    : path.join(__dirname, "../all_players.csv");
  const dbPath = opts.db
    ? path.resolve(opts.db)
    : path.join(__dirname, "players.db");

  console.log("🚀 Iniciando migração de CSV para SQLite...");
  try {
    const res = migrateCsvToSqlite({ csvPath, dbPath });
    console.log(`✅ Migração concluída! ${res.inserted} jogadores salvos em ${res.dbPath}.`);
  } catch (err) {
    console.error("❌ Erro na migração:", err.message);
    process.exit(1);
  }
}

module.exports = {
  buildDbRow,
  DB_COLUMNS,
  migrateCsvToSqlite,
};
