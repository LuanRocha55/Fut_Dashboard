/**
 * apiConfig.js
 * Carrega as chaves de API de forma OPCIONAL.
 *
 * O arquivo apiKeys.js está no .gitignore (contém segredos), então ele NÃO existe
 * no GitHub Pages nem em clones novos do repositório. Um `import` estático de um
 * arquivo inexistente derruba toda a cadeia de módulos (erro 404 no script inline
 * do index.html). Por isso usamos import dinâmico com fallback.
 *
 * Para usar a API-Football localmente, copie apiKeys.example.js para apiKeys.js
 * e preencha sua chave (ou salve-a no localStorage em "FUT_API_KEY").
 */

let config = {};
try {
  const mod = await import("./apiKeys.js");
  config = mod.API_KEYS_CONFIG || {};
} catch (e) {
  console.info("apiKeys.js não encontrado: rodando sem chave de API (usando fallbacks gratuitos).");
}

export const API_KEYS_CONFIG = config;
