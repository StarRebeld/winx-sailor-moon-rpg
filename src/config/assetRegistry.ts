import type { SpriteAnimState } from '../game/types';
import type { CharacterSheetBundleConfig } from '../canvas/spriteProcessor';
import type { EffectChromaKeyMode } from '../game/combatVfxHelpers';

/**
 * ============================================================================
 * REGISTRO CENTRAL DE ASSETS CUSTOMIZADOS (CENÁRIOS, SPRITE SHEETS E RETRATOS)
 * ============================================================================
 * Substitua qualquer URL abaixo pelo caminho do seu asset real (ex: './assets/sprites/galaxia.png').
 * Quando 'spriteSheetUrl' ou 'portraitUrl' estiver como null, o motor renderiza
 * automaticamente os placeholders pixel-art / HD limpos compatíveis com o recorte.
 */

export interface SpriteAnimSpec {
  row: number;
  frames: number;
  fps: number;
  loop: boolean;
}

export interface SpriteSheetConfig {
  /** Largura exata de cada quadro em pixels */
  frameWidth: number;
  /** Altura exata de cada quadro em pixels */
  frameHeight: number;
  /** Margem externa da borda do sprite sheet (evita recorte torto) */
  margin: number;
  /** Espaçamento transparente em px entre quadros vizinhos (evita pixel bleeding) */
  spacing: number;
  animations: Partial<Record<SpriteAnimState, SpriteAnimSpec>> & {
    idle: SpriteAnimSpec;
    walk: SpriteAnimSpec;
  };
}

export interface CharacterPalette {
  primary: string;
  secondary: string;
  hair: string;
  skin: string;
  aura: string;
  accent: string;
}

export interface CharacterAssetSlot {
  /** Retrato HD exibido nas caixas de diálogo JRPG e na Galeria */
  portraitUrl: string | null;
  /** Arte opcional para a faixa de corte cinematográfico (Cut-In). Se null, usa portraitUrl */
  cutInUrl: string | null;
  /** Grade 2x2 de retratos HD em fundo branco (Superior: Neutro/Batalha; Inferior: Dano/Cut-In) */
  portraitGridUrl?: string | null;
  /** Sprite sheet 2D top-down. Se null, usa o gerador pixel-art limpo de 48x48 */
  spriteSheetUrl: string | null;
  /** Conjunto oficial de 3 folhas chibi (1=4 direções, 2=caminhada/melee/cast, 3=reações) */
  spriteBundle?: CharacterSheetBundleConfig | null;
  /** Configuração de recorte estrito por célula (sx = margin + col*(fw+spacing)) */
  spriteConfig: SpriteSheetConfig;
  palette: CharacterPalette;
  archetype: 'fairy' | 'guardian' | 'witch' | 'boss' | 'sentinel';
}

export interface MapAssetSlot {
  id: string;
  name: string;
  backgroundUrl: string | null;
  /** Dimensões da grade tática em tiles */
  gridCols: number;
  gridRows: number;
  /** Coordenadas de mundo base (canvas lógico 1280x720) onde a grade encaixa no cenário */
  gridOffsetX: number;
  gridOffsetY: number;
  tileSize: number;
  /** Altura opcional do tile (para grades horizontais em perspectiva como a arena 2B) */
  tileHeight?: number;
}

export interface ProjectileAssetSlot {
  id: string;
  /** Sprite sheet horizontal de 3 quadros (96x32 ou 3*(fw+spacing)). Se null, usa o gerador de 3 frames */
  sheetUrl: string | null;
  /** Folha de efeito mágico oficial (fundo branco ou magenta) para recorte automático */
  processedEffectUrl?: string | null;
  /** Comportamento visual do efeito: projétil direcional ('beam'/'orb') ou explosão/área no alvo ('area_impact') */
  renderMode?: 'beam' | 'orb' | 'area_impact';
  /** Se true, fatia em células iguais de largura w/frames preservando alinhamento central entre quadros */
  cellAligned?: boolean;
  /** Quantidade de colunas/linhas quando a folha é uma grade 2D (ex.: 3x2 = 6 quadros) */
  cols?: number;
  rows?: number;
  /** Tipo de fundo para remoção automática ('white' padrão ou modos 'magenta*') */
  chromaKey?: EffectChromaKeyMode;
  /** Margem interna em px recortada de cada célula (evita linhas divisórias pretas) */
  insetPx?: number;
  /** Se true, renderiza com suavização HD (ideal para VFX anime em alta resolução) */
  smooth?: boolean;
  frameWidth: number;
  frameHeight: number;
  spacing: number;
  frames: number;
  fps: number;
  color: string;
  glowColor: string;
  style: 'orb' | 'crescent' | 'lance' | 'bolt' | 'star' | 'wave';
}

export const STANDARD_SPRITE_CONFIG: SpriteSheetConfig = {
  frameWidth: 48,
  frameHeight: 48,
  margin: 1,
  spacing: 2,
  animations: {
    idle: { row: 0, frames: 4, fps: 5, loop: true },
    walk: { row: 1, frames: 4, fps: 9, loop: true },
    melee: { row: 2, frames: 4, fps: 12, loop: false },
    cast: { row: 3, frames: 4, fps: 10, loop: false },
    damage: { row: 4, frames: 2, fps: 8, loop: false },
    guard: { row: 4, frames: 2, fps: 6, loop: false },
    defeat: { row: 5, frames: 2, fps: 4, loop: false },
  },
};

export const TITLE_ASSETS = {
  backdropUrl:
    './assets/aistudio/image_004b1524-ce56-46e0-8a1c-ef92c267109d_0cdd84c2.jpg',
  logoUrl:
    './assets/aistudio/image_0f45cbe4-bfc7-4c21-8ca7-6b84c6f7104c_be3e227c.jpg',
  mascotsSheetUrl:
    './assets/aistudio/image_028e2318-0c57-4546-a589-601518cb539a_ba7912b8.jpg',
};

export const MAP_ASSETS: Record<string, MapAssetSlot> = {
  salao_dourado: {
    id: 'salao_dourado',
    name: 'Salão Dourado da Galática',
    backgroundUrl:
      './assets/aistudio/image_f0c50559-d4a1-48b3-8dd3-70b464102d0c_c48ae799.jpg',
    gridCols: 19,
    gridRows: 11,
    gridOffsetX: 31,
    gridOffsetY: 40,
    tileSize: 64,
  },
  castelo_beryl: {
    id: 'castelo_beryl',
    name: 'Castelo Sombrio da Rainha Beryl',
    backgroundUrl: './assets/aistudio/1797611672320_e17361bc.jpg',
    gridCols: 19,
    gridRows: 11,
    gridOffsetX: 51,
    gridOffsetY: 38,
    tileSize: 62,
  },
  quarto_bunny: {
    id: 'quarto_bunny',
    name: 'Quarto da Bunny',
    backgroundUrl:
      './assets/aistudio/image_ecbf845a-8cf7-4e25-b51b-12be720ca522_f6e8ee64.jpg',
    gridCols: 19,
    gridRows: 11,
    gridOffsetX: 51,
    gridOffsetY: 38,
    tileSize: 62,
  },
  terreo_tsukino: {
    id: 'terreo_tsukino',
    name: 'Térreo da Casa Tsukino',
    backgroundUrl:
      './assets/aistudio/image_dc2f2740-1943-487d-a558-54f5b554f230_5dd3fc59.jpg',
    gridCols: 19,
    gridRows: 11,
    gridOffsetX: 51,
    gridOffsetY: 38,
    tileSize: 62,
  },
  rua_toquio: {
    id: 'rua_toquio',
    name: 'Rua das Cerejeiras · Tóquio',
    backgroundUrl:
      './assets/aistudio/image_ab5fd18c-6227-477f-a65c-6f2b0125cfa3_4af6f19a.jpg',
    gridCols: 19,
    gridRows: 11,
    gridOffsetX: 51,
    gridOffsetY: 38,
    tileSize: 62,
  },
  rua_toquio_battle: {
    id: 'rua_toquio_battle',
    name: 'Rua das Cerejeiras · Arena Tática',
    backgroundUrl:
      './assets/aistudio/image_53b830be-4987-4f90-a699-f82a74d62d41_270ff51a.jpg',
    gridCols: 10,
    gridRows: 6,
    gridOffsetX: 130,
    gridOffsetY: 364,
    tileSize: 102,
    tileHeight: 42,
  },
  praca_comercial: {
    id: 'praca_comercial',
    name: 'Praça Comercial Lateral',
    backgroundUrl:
      './assets/aistudio/8b1502b1b74b8142529b62a4b302bcd7734fda4b4c625e1e4e76fc9186be2ed9_d9c6092c.png',
    gridCols: 20,
    gridRows: 11,
    gridOffsetX: 0,
    gridOffsetY: 0,
    tileSize: 64,
  },
  praca_comercial_battle: {
    id: 'praca_comercial_battle',
    name: 'Praça Comercial · Arena Tática',
    backgroundUrl:
      './assets/aistudio/8b1502b1b74b8142529b62a4b302bcd7734fda4b4c625e1e4e76fc9186be2ed9_d9c6092c.png',
    gridCols: 10,
    gridRows: 6,
    gridOffsetX: 225,
    gridOffsetY: 332,
    tileSize: 82,
    tileHeight: 44,
  },
  portao_escola_juuban: {
    id: 'portao_escola_juuban',
    name: 'Portão da Escola Juuban',
    backgroundUrl:
      './assets/aistudio/7fcf21d471b9d5097d3a20c1861f86630b5beb6eb28de35055dd6fd42309b6b2_c2c91127.png',
    gridCols: 20,
    gridRows: 11,
    gridOffsetX: 0,
    gridOffsetY: 0,
    tileSize: 64,
  },
  sala_aula_juuban: {
    id: 'sala_aula_juuban',
    name: 'Sala de Aula — Escola Juuban',
    backgroundUrl: './assets/aistudio/image_fa466926.png',
    gridCols: 20,
    gridRows: 11,
    gridOffsetX: 0,
    gridOffsetY: 0,
    tileSize: 64,
  },
  plataforma_zenite: {
    id: 'plataforma_zenite',
    name: 'Plataforma Tecnológica de Zênite',
    backgroundUrl:
      './assets/aistudio/235ed61ef171c69003053ce6caf2ff231a135f314fa872e0eea5a70f6c4c15d8_de265c43.png',
    gridCols: 20,
    gridRows: 11,
    gridOffsetX: 0,
    gridOffsetY: 0,
    tileSize: 64,
  },
  plataforma_zenite_battle: {
    id: 'plataforma_zenite_battle',
    name: 'Plataforma de Zênite · Arena Tática',
    backgroundUrl:
      './assets/aistudio/235ed61ef171c69003053ce6caf2ff231a135f314fa872e0eea5a70f6c4c15d8_de265c43.png',
    gridCols: 10,
    gridRows: 6,
    gridOffsetX: 130,
    gridOffsetY: 318,
    tileSize: 100,
    tileHeight: 52,
  },
  escola_hall_terreo: {
    id: 'escola_hall_terreo',
    name: 'Hall Térreo — Escola Juuban',
    backgroundUrl: './assets/aistudio/image__3__76ca8e67.jpg',
    gridCols: 20,
    gridRows: 11,
    gridOffsetX: 0,
    gridOffsetY: 0,
    tileSize: 64,
  },
  escola_corredor_superior: {
    id: 'escola_corredor_superior',
    name: 'Corredor Superior — Escola Juuban',
    backgroundUrl: './assets/aistudio/image_9062c27b.jpg',
    gridCols: 20,
    gridRows: 11,
    gridOffsetX: 0,
    gridOffsetY: 0,
    tileSize: 64,
  },
  escola_patio_interno: {
    id: 'escola_patio_interno',
    name: 'Pátio Interno — Escola Juuban',
    backgroundUrl: './assets/aistudio/image__1__6c72f26b.jpg',
    gridCols: 20,
    gridRows: 11,
    gridOffsetX: 0,
    gridOffsetY: 0,
    tileSize: 64,
  },
  escola_telhado_battle: {
    id: 'escola_telhado_battle',
    name: 'Telhado da Escola Juuban · Arena Tática',
    backgroundUrl: './assets/aistudio/image__2__0f17c796.jpg',
    gridCols: 10,
    gridRows: 6,
    gridOffsetX: 110,
    gridOffsetY: 224,
    tileSize: 106,
    tileHeight: 54,
  },
  centro_toquio: {
    id: 'centro_toquio',
    name: 'Centro Comercial de Tóquio',
    backgroundUrl:
      './assets/aistudio/bbadb63a64149cb2b9eeac1f1a7f22b101ca8a8a96895235ed4080cab183eeee_97d714ce.png',
    gridCols: 20,
    gridRows: 11,
    gridOffsetX: 0,
    gridOffsetY: 0,
    tileSize: 64,
  },
  salao_crown: {
    id: 'salao_crown',
    name: 'Salão de Jogos Crown',
    backgroundUrl:
      './assets/aistudio/519a05e55b82c047647b1aae36d2173576c5cacd3cfa916c4600761558afbeaf_bea46fbf.png',
    gridCols: 20,
    gridRows: 11,
    gridOffsetX: 0,
    gridOffsetY: 0,
    tileSize: 64,
  },
  base_secreta: {
    id: 'base_secreta',
    name: 'Base Secreta Subterrânea',
    backgroundUrl:
      './assets/aistudio/373cd31e38d02047358bf2fa41dec41c301919c4670de2939433c0387241384d_3bf27efd.png',
    gridCols: 20,
    gridRows: 11,
    gridOffsetX: 0,
    gridOffsetY: 0,
    tileSize: 64,
  },
  escola_sala_reutilizavel: {
    id: 'escola_sala_reutilizavel',
    name: 'Sala de Aula · Escola Juuban',
    backgroundUrl: './assets/aistudio/image_0a4d177f.png',
    gridCols: 20,
    gridRows: 11,
    gridOffsetX: 0,
    gridOffsetY: 0,
    tileSize: 64,
  },
  telhado_noturno_ch4: {
    id: 'telhado_noturno_ch4',
    name: 'Telhado Noturno de Tóquio',
    backgroundUrl: './assets/aistudio/image__2__0f17c796.jpg',
    gridCols: 10,
    gridRows: 6,
    gridOffsetX: 110,
    gridOffsetY: 224,
    tileSize: 106,
    tileHeight: 54,
  },
};

export const CH4_SCENE1_ASSETS = {
  rooftopBgUrl: './assets/aistudio/image__2__0f17c796.jpg',
  sailorVBattleUrl: './assets/aistudio/1797941601714_37dd1e30.jpg',
  sailorVExploreUrl: './assets/aistudio/1797941613821_5c4d6fa5.jpg',
  sailorVPortraitsUrl: './assets/aistudio/1797941704786_f3e12926.jpg',
  artemisExploreUrl: './assets/aistudio/1797941702288_2c862d7a.jpg',
  artemisPortraitsUrl: './assets/aistudio/1797941710318_b2607177.jpg',
  bloomCivilExploreUrl: './assets/aistudio/1797941853869_b618744a.jpg',
  bloomCivilPortraitsUrl: './assets/aistudio/download_2c42895e.jpg',
  bloomWinxBattleUrl: './assets/aistudio/1797941800971_19b10c91.jpg',
  bloomWinxPortraitsUrl: './assets/aistudio/1797942054532_d154b0f8.jpg',
  floraCivilExploreUrl: './assets/aistudio/1797941916466_4b1317c5.jpg',
  floraCivilPortraitsUrl: './assets/aistudio/1797941999614_553505ee.jpg',
  floraWinxBattleUrl: './assets/aistudio/1797941808476_3759d152.jpg',
  floraWinxPortraitsUrl: './assets/aistudio/1797942069939_29134baf.jpg',
  morgaBattleUrl: './assets/aistudio/1797942124069_342f740a.jpg',
  morgaPortraitsUrl: './assets/aistudio/1797942393180_dbbe4ba1.jpg',
  knutBattleUrl: './assets/aistudio/1797942375530_82ec59cc.jpg',
  knutPortraitsUrl: './assets/aistudio/1797942423538_94899c15.jpg',
  darkSpecterBattleUrl: './assets/aistudio/1797942385140_a365744f.jpg',
  villainsExploreUrl: './assets/aistudio/1797942388303_b1011649.jpg',
  tuxedoMaskCutsceneUrl: './assets/aistudio/1797942517094_a162032a.jpg',
  tuxedoMaskPortraitsUrl: './assets/aistudio/1797942695191_64f51efb.jpg',
  tecnaWinxCutsceneUrl: './assets/aistudio/1797942698166_1d9b9df1.jpg',
  tecnaWinxPortraitsUrl:
    './assets/aistudio/image_e20c659c-7bda-4a95-8269-e3c5de5a0f29_f98bf770.jpg',
  mayumiOsakaPossessionUrl: './assets/aistudio/mayumi_osaka_possession.jpg',
  sailorVVfxUrl: './assets/aistudio/sailor_v_vfx.jpg',
  bloomWinxVfxUrl: './assets/aistudio/bloom_winx_vfx.jpg',
  floraWinxVfxUrl: './assets/aistudio/flora_winx_vfx.jpg',
  villainsCh4VfxUrl: './assets/aistudio/morga_knut_vfx.jpg',
} as const;

export const CH4_SCENE2_ASSETS = {
  secretBaseBgUrl:
    './assets/aistudio/373cd31e38d02047358bf2fa41dec41c301919c4670de2939433c0387241384d_3bf27efd.png',
  minakoCivilExploreUrl: './assets/aistudio/minako_civil_explore.jpg',
  minakoCivilPortraitsUrl: './assets/aistudio/minako_civil_portraits.jpg',
  sailorVenusBattleUrl: './assets/aistudio/1797941601714_37dd1e30.jpg',
  sailorVenusPortraitsUrl: './assets/aistudio/1797941704786_f3e12926.jpg',
} as const;

/**
 * Folhas 4x4 de exploração top-down em fundo verde (#00FF00):
 * Linha 0 = Baixo (frente), Linha 1 = Esquerda, Linha 2 = Direita, Linha 3 = Cima (costas).
 * Coluna 0 = Parado (idle), Colunas 1..3 = 3 quadros de caminhada suave.
 */
export const EXPLORE_4X4_GREEN_ASSETS = {
  minakoCivilUrl: './assets/aistudio/image_870a5b2e.png',
  bloomCivilUrl: './assets/aistudio/image_d121a9f6.png',
  floraCivilUrl: './assets/aistudio/image_c0dcc45a.png',
  reiCivilUrl: './assets/aistudio/image_3bcdaddf.png',
  musaCivilUrl: './assets/aistudio/image_debf7068.png',
} as const;

/**
 * Folhas oficiais 4×4 top-down em fundo verde (#00FF00) dos Especialistas da Fonte Rubra:
 * Linha 0 = Baixo (frente), Linha 1 = Esquerda, Linha 2 = Direita, Linha 3 = Cima (costas).
 * Coluna 0 = Parado (idle), Colunas 1..3 = 3 quadros de caminhada suave.
 */
export const EXPLORE_4X4_SPECIALISTS_ASSETS = {
  brandonUrl: './assets/aistudio/image_a0d6d625.png',
  skyUrl: './assets/aistudio/image__1__3599d8d0.png',
  timmyUrl: './assets/aistudio/image__2__24883df8.png',
  rivenUrl: './assets/aistudio/image__3__bfa1bbe5.png',
} as const;

/**
 * Folhas green-screen (#00FF00) do Capítulo 4 — Cena 2 (Templo Hikawa):
 * - heroesSheetUrl (4x4): Rei (R0), Sailor Mars (R1), Musa civil (R2), Musa Magic Winx (R3)
 * - transformSheetUrl (2x6): Rei → Sailor Mars (R0), Musa → Magic Winx (R1)
 * - bossesSheetUrl (2x4): Jadeite Semente Implantada (R0), Minotauro de Magix (R1)
 */
export const HIKAWA_TEMPLE_ASSETS = {
  bgUrl: './assets/aistudio/image_7a722b04.png',
  heroesSheetUrl: './assets/aistudio/image_15306a2d.png',
  transformSheetUrl: './assets/aistudio/image_76f886d7.png',
  bossesSheetUrl: './assets/aistudio/image_e6e20664.png',
} as const;

/**
 * Folhas oficiais 4×4 de efeitos visuais (VFX) em fundo verde (#00FF00):
 * - marsVfxUrl: R0 Akuryo Taisan, R1 Mandalas Ardentes, R2 Chama da Paixão, R3 Serpente de Fogo de Marte
 * - musaVfxUrl: R0 Onda Sonora Cortante, R1 Harmonia de Melody, R2 Dissonância Ensurdecedora, R3 Crescendo Sinfônico
 */
export const HERO_VFX_4X4_GREEN_ASSETS = {
  marsVfxUrl: './assets/aistudio/image_d37da456.png',
  musaVfxUrl: './assets/aistudio/image_4dd96f70.png',
} as const;

/**
 * Folhas oficiais 4×4 de efeitos visuais (VFX) em fundo verde (#00FF00) dos Especialistas da Fonte Rubra:
 * - skyVfxUrl: R0 Corte da Phantoblade, R1 Égide de Eraklyon, R2 Investida Real, R3 Lâmina Soberana de Luz
 * - brandonVfxUrl: R0 Golpe Esmagador, R1 Provocação do Guardião, R2 Impacto Sísmico, R3 Fúria da Montanha
 * - timmyVfxUrl: R0 Disparo de Plasma, R1 Varredura Holográfica, R2 Granada EMP, R3 Canhão Orbital da Fonte Rubra
 * - rivenVfxUrl: R0 Bumerangue Sombrio, R1 Passo Fantasma, R2 Corte Duplo Carmesim, R3 Tempestade de Lâminas Roxas
 */
export const SPECIALIST_VFX_4X4_GREEN_ASSETS = {
  skyVfxUrl: './assets/aistudio/image_c8363b33.png',
  brandonVfxUrl: './assets/aistudio/image_0ed25222.png',
  timmyVfxUrl: './assets/aistudio/image_0724d2a2.png',
  rivenVfxUrl: './assets/aistudio/image_6653c284.png',
} as const;

/**
 * Os 8 cenários oficiais em 16:9 (perspectiva ortogonal reta) do Overworld conectado:
 * Hub de Tóquio ↔ Parque/Portal ↔ Praça de Magix ↔ Alfea / Fonte Rubra / Floresta Negra ↔ Torre Nebulosa.
 */
export const OVERWORLD_MAP_ASSETS = {
  bg_ruas_juuban: './assets/aistudio/image__6__9b07790e.jpg',
  bg_parque_portal_tokyo: './assets/aistudio/image__7__cf971101.jpg',
  bg_praca_magix: './assets/aistudio/image__9__67a1b67e.jpg',
  bg_patio_alfea: './assets/aistudio/image__8__30aaf830.jpg',
  bg_salao_alfea: './assets/aistudio/image_3c3c7fba.png',
  bg_escritorio_faragonda: './assets/aistudio/image_ae66023a.png',
  bg_dormitorio_winx: './assets/aistudio/image_35f56c75.png',
  bg_sala_pocoes_alfea: './assets/aistudio/image_333f1933.png',
  bg_fonte_rubra: './assets/aistudio/image__10__67570fae.jpg',
  bg_interior_fonte_rubra: './assets/aistudio/image_55d57d6f.png',
  bg_loja_magix: './assets/aistudio/image_3199da8d-08fb-4ea5-bb2b-77f63f9f72e7_48a36ade.jpg',
  bg_floresta_negra: './assets/aistudio/image__11__08f610d1.jpg',
  bg_torre_nebulosa: './assets/aistudio/image__12__22f35091.jpg',
  bg_corredor_torre_nebulosa:
    './assets/aistudio/3712d9cfe57823381326d622eaa5fe12504ac939e988561f13c7f324457cded7_2cdf10b0.png',
  bg_coracao_torre_nebulosa:
    './assets/aistudio/fb927a754b969b60843bb603cec3d2ffcfd4cc40a4ae7de22f8c76eeab47eb02_1d081151.png',
  bg_laboratorio_torre_nebulosa:
    './assets/aistudio/0dd15f44b2222d5fadf7c4eaf576da6ab47b34f0781bb6a1fb43b9be9cc80872_22c7909b.png',
  bg_templo_hikawa: HIKAWA_TEMPLE_ASSETS.bgUrl,
} as const;

/**
 * Folhas oficiais em fundo verde (#00FF00) de Alfea e Fonte Rubra:
 * - alfeaStaffSheetUrl (2×4): R0 Diretora Faragonda, R1 Inspetora Griselda
 * - specialistsSheetUrl (4×3): R0 Sky, R1 Brandon, R2 Timmy, R3 Riven (NPC/retratos)
 * - specialistsCombat4x4Url (4×4): Ciclos de caminhada, corrida/dash, conjuração com arma e ataque/disparo
 */
export const ALFEA_SPECIALISTS_ASSETS = {
  alfeaStaffSheetUrl: './assets/aistudio/image_1b10e603.png',
  specialistsSheetUrl: './assets/aistudio/image_2070cd07.png',
  specialistsCombat4x4Url: './assets/aistudio/image_a00477d6-309c-4508-8b8b-87e2614f907e_25db2a48.jpg',
} as const;

/**
 * Folha oficial 2×2 em fundo verde (#00FF00) dos NPCs autênticos de Magix:
 * - Linha 0: Lojista da Boutique/Poções de Magix (Col 0 Idle, Col 1 Fala/Ação)
 * - Linha 1: Cidadã de Magix (Col 0 Idle, Col 1 Fala/Ação)
 */
export const MAGIX_NPC_ASSETS = {
  magixNpcsSheetUrl: './assets/aistudio/image_6e716347.png',
} as const;

/**
 * Folha oficial 4×4 em fundo verde (#00FF00) dos NPCs ambientais vivos:
 * - Linha 0: Estudantes Fadas de Alfea (Col 0-1 A ruiva, Col 2-3 B cabelo azul / vestido verde-menta)
 * - Linha 1: Bruxas Aprendizes da Torre Nebulosa (Col 0-1 A maria-chiquinha, Col 2-3 B capa índigo)
 * - Linha 2: Cadete da Fonte Rubra (Col 0-1) e Cidadão de Magix (Col 2-3)
 * - Linha 3: Estudante de Juuban (Col 0-1) e Visitante/Civil de Tóquio (Col 2-3)
 */
export const AMBIENT_NPC_ASSETS = {
  sheetUrl:
    './assets/aistudio/9d0792fa5694b93af93a4300f94ad66f33e1e5177a65b936e1a7385955e602de_1a0defc7.png',
  rows: 4,
  cols: 4,
} as const;

/**
 * Folha oficial 3×4 em fundo verde (#00FF00) dos 3 monstros da Floresta Negra e Torre Nebulosa:
 * - Linha 0: Troll do Pântano Negro (Idle, Walk, Cast/Rugido, Ataque Sísmico)
 * - Linha 1: Gárgula da Torre Nebulosa (Idle, Voo, Olhar Arcano, Garra)
 * - Linha 2: Guardião Corrompido do Pântano — Chefe (Idle, Walk, Raízes, Chicote Sombrio)
 */
export const MAGIX_MONSTERS_ASSETS = {
  sheetUrl: './assets/aistudio/image_a8a05cc0.png',
} as const;

/**
 * Folha oficial 2×4 em fundo verde (#00FF00) do Capítulo 5 ("O Anel de Solária e a Sombra de Nephrite!"):
 * - Linha 0: Nephrite — General do Reino das Trevas (Semente Implantada) [Idle, Avanço, Conjuração Estelar, Raio Estelar]
 * - Linha 1: Tuxedo Mask [Idle, Corrida, Arremesso de Rosa Carmesim, Golpe com Bengala]
 */
export const CHAPTER5_ASSETS = {
  sheetUrl: './assets/aistudio/image_e3ed4e6f.png',
} as const;

/**
 * Folhas oficiais em fundo verde (#00FF00) do Capítulo 7 ("Invasão à Torre Nebulosa, Zoisite e o Segredo de Mirta!"):
 * - mirtaSheetUrl (3×4): R0 Aprendiz de Bruxa [Idle, Corrida, Alerta, Atingida por Gelo],
 *   R1 Abóbora Amaldiçoada [Parada, Pulando, Brilho de Purificação, Volta ao Normal],
 *   R2 Aliada Jogável [Idle Combate, Corrida, Conjuração de Ilusão, Transmutação de Abóbora]
 * - generalsSheetUrl (2×4): R0 Zoisite [Idle, Avanço, Redemoinho de Pétalas, Rajada de Estilhaços],
 *   R1 Kunzite [Idle, Avanço, Esfera das Trevas, Corte Sombrio]
 */
export const CHAPTER7_ASSETS = {
  mirtaSheetUrl:
    './assets/aistudio/69faabfb8d368c38ff1251d090f3556ee0274c2d4f4f3aa592e788e97fdd2fc8_476f07c3.png',
  generalsSheetUrl:
    './assets/aistudio/c1a4c0b05aac1ad9a5b442b5fad358e1f71197986d7cad9229b86b0671117d77_13694161.png',
} as const;

export const KUNZITE_ASSETS = {
  /** Folha oficial 4×4 em fundo magenta (#FF00FF) do Kunzite ('assets/sprites/kunzite_sheet.png', 1152×864) */
  spriteSheetUrl:
    './assets/aistudio/image_596d9dfb-874d-4bc7-8fa9-bfadbad78c9d_b63c22c0.jpg',
  /** Folha oficial 4×4 em fundo magenta (#FF00FF) de VFX do Kunzite ('assets/vfx/kunzite_vfx.png', 1000×750) */
  vfxSheetUrl: './assets/aistudio/image_6340c1a3.png',
} as const;

/**
 * Flags de disponibilidade para as folhas 3×2 de VFX do Capítulo 4 — Cena 1.
 * Todas as 4 folhas estão presentes em public/assets/aistudio/.
 */
export const CH4_OPTIONAL_VFX_AVAILABLE = {
  sailor_v_vfx: true,
  bloom_winx_vfx: true,
  flora_winx_vfx: true,
  villains_ch4_vfx: true,
} as const;

export const CLASSROOM_3A_SHEET_URL = './assets/aistudio/image_960f43d6.png';
export const TEACHER_BOARD_SHEET_URL =
  './assets/aistudio/image_0fd4aa70-fdc1-4362-889c-921b5ad3a9bb_e257f644.jpg';
export const STELLA_LETTER_BG_URL = './assets/aistudio/image_a9044793.png';

export const CHAPTER2_ASSETS = {
  zenithBgUrl:
    './assets/aistudio/235ed61ef171c69003053ce6caf2ff231a135f314fa872e0eea5a70f6c4c15d8_de265c43.png',
  amiCivilSheetUrl:
    './assets/aistudio/cf4e732b2d082a03a72a0596fdd5957495f65228c80ce4dc7b3aec4cbc09824c_28c3ca9a.png',
  amiTransformSheetUrl:
    './assets/aistudio/5e90e41939c5f62fb68dc9ce4ecc66cbba9dd07b9726a2856af7222cb3ea3c6b_a27648d9.png',
  sailorMercurySheetUrl:
    './assets/aistudio/ea9e4c6e0db8db1b03f2888dce4bf92619da78945812633083172ff82d0b329d_4a89b37b.png',
  tecnaWinxSheetUrl:
    './assets/aistudio/9a64dd3e4ff15edee8278c3990a26b754c71088d5826bbf2434171087a6849a5_d389125a.png',
  zenithEnemiesSheetUrl:
    './assets/aistudio/45d1b673f591242519537a4d363529ddb85cedcf6f8fe71f0520cb9de4afdfc7_25fa981a.png',
} as const;

export const GALAXY_SPHERE_SHEET_URL =
  './assets/aistudio/image_8de77452-ce0c-4f1e-a0b7-0f3bafb00cd7_de11bc16.jpg';

export const GALAXY_SPHERE_GALLERY_SHEET_URL =
  './assets/aistudio/image_3e36e34a-750e-463b-9658-d90ba50007b5_4c6a70f9.jpg';

export const MOON_BROOCH_GALLERY_SHEET_URL =
  './assets/aistudio/image_7806133f-a088-4356-a479-61b29327fa65_18b46f73.jpg';

export const SOLARIA_RING_GALLERY_SHEET_URL =
  './assets/aistudio/image_c6332b5c-634d-436a-9e53-0215732eeee4_93421bb4.jpg';

export const MERCURY_PEN_GALLERY_SHEET_URL =
  './assets/aistudio/image_bf360ef3-1c64-493e-b26b-a279398a3b3b_1e97aa8a.jpg';

export const JUPITER_PEN_GALLERY_SHEET_URL =
  './assets/aistudio/image_343601b3-666c-4645-9963-608dd0ee91a6_8801b67d.jpg';

export const VENUS_PEN_GALLERY_SHEET_URL =
  './assets/aistudio/image_ab68b0f3-eda4-46c3-bbc4-17b6719a7356_6b2057f0.jpg';

export const BERYL_ORB_SHEET_URL =
  './assets/aistudio/1797611684334_0684f01b.jpg';

export const BUNNY_SLEEPING_HEAD_URL =
  './assets/aistudio/file_000000006dd0820e9f35e3afba79cfb5_1a9879e0.png';

export const HANGING_UNIFORM_URL = './assets/aistudio/image_67008550.png';

export const TV_NEWS_IMAGE_URL =
  './assets/aistudio/image_59657376-4fa1-4cbd-88fc-58a818580bdb_82cbf105.jpg';

export const UI_FRAME_DIARY_URL =
  './assets/aistudio/image_9ad4bc55-ebb8-4286-a893-1bb96c81e242_e474f63b.jpg';

export const UI_HUD_MEDALLIONS_2X2_URL =
  './assets/aistudio/image_7fba8b76-0282-4c31-abb9-d4e3e38a8d17_318634c3.jpg';

export const TOKYO_STREET_SIGNS_URL =
  './assets/aistudio/image_16fa6b4c-6508-4660-93ae-63de70461b0d_0786b9b2.jpg';

export const TRANSFORM_ASSETS = {
  sailor_moon_transform: './assets/aistudio/image_511c244a.png',
  sailor_moon_vfx: './assets/aistudio/image_8b677729.png',
  stella_winx_transform: './assets/aistudio/image_609f8418.png',
  stella_winx_vfx: './assets/aistudio/image_6ba5967b.png',
  sailor_mercury_transform:
    './assets/aistudio/5e90e41939c5f62fb68dc9ce4ecc66cbba9dd07b9726a2856af7222cb3ea3c6b_a27648d9.png',
  sailor_jupiter_transform:
    './assets/aistudio/922d9540e6d9cb183e6be5365acea7d01d80811544e2338b19528ed2d05383b6_239a6434.png',
  tecna_winx_transform: './assets/aistudio/image_04ea3cf7.png',
} as const;

export const PORTAL_CRASH_SHEET_URL = './assets/aistudio/image_3f5a23b1.png';

export const FLOATING_WARDROBE_SHEET_URL =
  './assets/aistudio/image_0a3b7f8b-57a1-45b9-8a89-f89e58d6d74b_958e0c11.jpg';

export const TOKYO_NPC_ASSETS = {
  /** Image 1: Row 1 Naru Osaka, Row 2 Vendedor da Banca, Row 3 (Col 1 Naru run, Col 2 Vendor smile, Col 3 Banca de Rua) */
  sheet1Url:
    './assets/aistudio/2ae07ff85251739bdb5dd9581dc0ba87e116d862b6798ec05ae045ecffecf84e_1dbe41cf.png',
  /** Image 2: Row 1 Estudante Apressado, Row 2 Moradora Curiosa, Row 3 (Col 1 Estudante side, Col 2 Estudante back, Col 3 Moradora walk) */
  sheet2Url:
    './assets/aistudio/a05a2127aa522fb1aab1f7e81c0cbc217d7e2eabcee54e5a635f34fb95aa24f3_bfca5c82.png',
} as const;

export const ECONOMY_ICONS_SHEET_URL =
  './assets/aistudio/9b979569a6c44678655c6f68cfba8cc060779a78b4377660010df2543eca3c7d_ea2d840c.png';

export const CHARACTER_ASSETS: Record<string, CharacterAssetSlot> = {
  galaxia: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: './assets/aistudio/file_00000000d870820e9182663336bec89f_fdc8ec0c.png',
    spriteSheetUrl: null,
    spriteBundle: {
      sheet1Url: './assets/aistudio/1797535244853_e52bb9ad.jpg',
      sheet2Url: './assets/aistudio/file_000000000abc820e950eabaac2909697_eb47475a.png',
      sheet3Url: './assets/aistudio/file_00000000d02c820e866e5138ec672d4d_771d8562.png',
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#D97706',
      secondary: '#991B1B',
      hair: '#FACC15',
      skin: '#FDE4D2',
      aura: '#FDE047',
      accent: '#FEF08A',
    },
    archetype: 'guardian',
  },
  mega_trix: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: './assets/aistudio/file_00000000c6c8820e83693e408ae0b802_5a0bea12.png',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'megatrix_2sheet',
      sheet1Url: './assets/aistudio/file_00000000ad80820ebc1027f750cd073c_9ef27984.png',
      sheet2Url: './assets/aistudio/file_0000000060f4820e9aa7ab42144dc694_a2a087e8.png',
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#581C87',
      secondary: '#06B6D4',
      hair: '#312E81',
      skin: '#E2D9F3',
      aura: '#C084FC',
      accent: '#38BDF8',
    },
    archetype: 'boss',
  },
  icy: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: './assets/aistudio/file_0000000002f8820ea10336cf91f32325_2e7414a8.png',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'icy_3x3',
      sheet1Url: './assets/aistudio/file_000000003850820e8e64eda994f2a38f_7dd092f4.png',
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#0284C7',
      secondary: '#0F172A',
      hair: '#E0F2FE',
      skin: '#F1F5F9',
      aura: '#38BDF8',
      accent: '#BAE6FD',
    },
    archetype: 'witch',
  },
  darcy: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: './assets/aistudio/file_0000000038b4820e8b907748460d4e7c_d9feb34d.png',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'darcy_3x3',
      sheet1Url: './assets/aistudio/file_00000000c934820eba8d7d75c6013fa9_8538ee6f.png',
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#6D28D9',
      secondary: '#1E1B4B',
      hair: '#78350F',
      skin: '#EDE9FE',
      aura: '#A855F7',
      accent: '#E879F9',
    },
    archetype: 'witch',
  },
  stormy: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: './assets/aistudio/file_00000000c0e0820e8a8b5b4e11b48989_d07507a6.png',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'stormy_3x3',
      sheet1Url: './assets/aistudio/file_00000000404c820ea3090a1501c2abfe_29daf186.png',
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#9333EA',
      secondary: '#BE185D',
      hair: '#4C1D95',
      skin: '#FCE7F3',
      aura: '#F472B6',
      accent: '#FACC15',
    },
    archetype: 'witch',
  },
  beryl: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: './assets/aistudio/file_000000000464820e8a733a4489bac5a3_8163147d.png',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'beryl_2row',
      sheet1Url: './assets/aistudio/file_000000006144820ea9d68087d4271e96_7f24e49c.png',
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#581C87',
      secondary: '#701A75',
      hair: '#B91C1C',
      skin: '#EDE9FE',
      aura: '#C084FC',
      accent: '#34D399',
    },
    archetype: 'boss',
  },
  bunny_civil: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: './assets/aistudio/file_0000000052e4820e8766e81c014b8a63_2aeec7ff.png',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'bunny_3x3_dir',
      sheet1Url: './assets/aistudio/image_c1a2659e.png',
      sheet2Url:
        './assets/aistudio/image_a6aeb039-ee00-45cd-9c55-3c0bca979e29_6a634746.jpg',
      smooth: true,
      supersample: 2,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#2563EB',
      secondary: '#1E3A8A',
      hair: '#FACC15',
      skin: '#FDE4D2',
      aura: '#F472B6',
      accent: '#FDE047',
    },
    archetype: 'guardian',
  },
  bunny_pajama: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: './assets/aistudio/file_0000000052e4820e8766e81c014b8a63_2aeec7ff.png',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'bunny_3x3_dir',
      sheet1Url:
        './assets/aistudio/image_431632f6-20e1-4717-80f7-a70cb5405224_ac675e0e.jpg',
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#F472B6',
      secondary: '#FBCFE8',
      hair: '#FACC15',
      skin: '#FDE4D2',
      aura: '#F9A8D4',
      accent: '#FDE047',
    },
    archetype: 'guardian',
  },
  luna: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl:
      './assets/aistudio/image_5a53c470-97de-48c5-bef4-7c010b6c619e_962576b2.jpg',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'luna_3x3',
      sheet1Url:
        './assets/aistudio/image_bab29666-3594-4562-b9de-4b2dd9e30515_4d255797.jpg',
      smooth: true,
      supersample: 2,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#312E81',
      secondary: '#1E1B4B',
      hair: '#1E1B4B',
      skin: '#312E81',
      aura: '#A855F7',
      accent: '#FDE047',
    },
    archetype: 'sentinel',
  },
  luna_clean: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl:
      './assets/aistudio/image_5a53c470-97de-48c5-bef4-7c010b6c619e_962576b2.jpg',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'luna_3x3',
      sheet1Url:
        './assets/aistudio/image_bab29666-3594-4562-b9de-4b2dd9e30515_4d255797.jpg',
      smooth: true,
      supersample: 2,
      removeBandAid: true,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#312E81',
      secondary: '#1E1B4B',
      hair: '#1E1B4B',
      skin: '#312E81',
      aura: '#A855F7',
      accent: '#FDE047',
    },
    archetype: 'sentinel',
  },
  stella_civil: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl:
      './assets/aistudio/image_8c760af5-e5b2-4955-9f79-7d45853764d8_325951b8.jpg',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'bunny_3x3_dir',
      sheet1Url:
        './assets/aistudio/image_1abfe39e-06af-4545-ab19-c96c6d2267e0_4ff12b24.jpg',
      smooth: true,
      supersample: 2,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#F59E0B',
      secondary: '#EA580C',
      hair: '#FDE047',
      skin: '#FDE4D2',
      aura: '#FACC15',
      accent: '#C084FC',
    },
    archetype: 'fairy',
  },
  stella_uniform: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl:
      './assets/aistudio/image_8c760af5-e5b2-4955-9f79-7d45853764d8_325951b8.jpg',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'bunny_3x3_dir',
      sheet1Url:
        './assets/aistudio/image_2a4ca310-da75-4437-bc26-307e3342fc3f_d0901371.jpg',
      smooth: true,
      supersample: 2,
      preserveWhiteClothing: true,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#2563EB',
      secondary: '#E11D48',
      hair: '#FDE047',
      skin: '#FDE4D2',
      aura: '#FACC15',
      accent: '#F472B6',
    },
    archetype: 'fairy',
  },
  ikuko: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: './assets/aistudio/image_96be27b5.png',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'ikuko_2x3',
      sheet1Url: './assets/aistudio/file_00000000dcac820eb3303a22177297d7_8fb6f71c.png',
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#F472B6',
      secondary: '#1E3A8A',
      hair: '#3730A3',
      skin: '#FDE4D2',
      aura: '#FEF08A',
      accent: '#FB7185',
    },
    archetype: 'guardian',
  },
  sailor_moon: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: './assets/aistudio/image_5f0598cb.png',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'hero_3x3',
      sheet1Url: './assets/aistudio/image_4206a66a.png',
      smooth: true,
      supersample: 2,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#2563EB',
      secondary: '#BE185D',
      hair: '#FACC15',
      skin: '#FDE4D2',
      aura: '#F472B6',
      accent: '#FEF08A',
    },
    archetype: 'guardian',
  },
  stella_winx: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: './assets/aistudio/image_ce5bf12c.png',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'hero_3x3',
      sheet1Url: './assets/aistudio/image_8c9fad52.png',
      smooth: true,
      supersample: 2,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#F97316',
      secondary: '#D97706',
      hair: '#FDE047',
      skin: '#FDE4D2',
      aura: '#FACC15',
      accent: '#67E8F9',
    },
    archetype: 'fairy',
  },
  shadow_fiend: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: null,
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'hero_3x3',
      sheet1Url: './assets/aistudio/image_4633ffb6.png',
      smooth: true,
      supersample: 2,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#3B0764',
      secondary: '#1E1B4B',
      hair: '#0F172A',
      skin: '#312E81',
      aura: '#C084FC',
      accent: '#F0ABFC',
    },
    archetype: 'sentinel',
  },
  ami_civil: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl:
      './assets/aistudio/531ce69497923fb50a6b032a97f7b8c527d9355a3711aedc43f56abde31d28b2_62879be1.png',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'ami_3x3',
      sheet1Url:
        './assets/aistudio/cf4e732b2d082a03a72a0596fdd5957495f65228c80ce4dc7b3aec4cbc09824c_28c3ca9a.png',
      smooth: true,
      supersample: 2,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#1D4ED8',
      secondary: '#0EA5E9',
      hair: '#1E40AF',
      skin: '#FDE4D2',
      aura: '#38BDF8',
      accent: '#BAE6FD',
    },
    archetype: 'guardian',
  },
  sailor_mercury: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl:
      './assets/aistudio/image_c2a15674-ac92-407a-b42e-4f90f489b62a_a4b6cf55.jpg',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'hero_3x3',
      sheet1Url:
        './assets/aistudio/ea9e4c6e0db8db1b03f2888dce4bf92619da78945812633083172ff82d0b329d_4a89b37b.png',
      smooth: true,
      supersample: 2,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#0284C7',
      secondary: '#1E3A8A',
      hair: '#1D4ED8',
      skin: '#FDE4D2',
      aura: '#38BDF8',
      accent: '#7DD3FC',
    },
    archetype: 'guardian',
  },
  tecna_winx: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl:
      './assets/aistudio/image_e20c659c-7bda-4a95-8269-e3c5de5a0f29_f98bf770.jpg',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'hero_3x3',
      sheet1Url:
        './assets/aistudio/9a64dd3e4ff15edee8278c3990a26b754c71088d5826bbf2434171087a6849a5_d389125a.png',
      smooth: true,
      supersample: 2,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#7C3AED',
      secondary: '#4C1D95',
      hair: '#DB2777',
      skin: '#FDE4D2',
      aura: '#4ADE80',
      accent: '#A7F3D0',
    },
    archetype: 'fairy',
  },
  tecna_civil: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: './assets/aistudio/tecna_civil_portraits_2x2.jpg',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'tecna_3x2_magenta',
      sheet1Url: './assets/aistudio/tecna_civil_walk_3x2.jpg',
      smooth: true,
      supersample: 2,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#8B5CF6',
      secondary: '#4C1D95',
      hair: '#DB2777',
      skin: '#FDE4D2',
      aura: '#4ADE80',
      accent: '#86EFAC',
    },
    archetype: 'fairy',
  },
  makoto_civil: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: './assets/aistudio/image__5__33df37ec.jpg',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'makoto_3x2_magenta',
      sheet1Url: './assets/aistudio/image__4__d3c5324a.jpg',
      smooth: true,
      supersample: 2,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#16A34A',
      secondary: '#14532D',
      hair: '#7C3F23',
      skin: '#FDE4D2',
      aura: '#4ADE80',
      accent: '#F9A8D4',
    },
    archetype: 'guardian',
  },
  sailor_v: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: CH4_SCENE1_ASSETS.sailorVPortraitsUrl,
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'ch4_battle_3x3',
      sheet1Url: CH4_SCENE1_ASSETS.sailorVBattleUrl,
      smooth: true,
      supersample: 2,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#F59E0B',
      secondary: '#1E3A8A',
      hair: '#FACC15',
      skin: '#FDE4D2',
      aura: '#FDE047',
      accent: '#EF4444',
    },
    archetype: 'guardian',
  },
  sailor_v_explore: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: CH4_SCENE1_ASSETS.sailorVPortraitsUrl,
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'ch4_explore_3x3',
      sheet1Url: CH4_SCENE1_ASSETS.sailorVExploreUrl,
      smooth: true,
      supersample: 2,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#F59E0B',
      secondary: '#1E3A8A',
      hair: '#FACC15',
      skin: '#FDE4D2',
      aura: '#FDE047',
      accent: '#EF4444',
    },
    archetype: 'guardian',
  },
  minako_civil: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: CH4_SCENE2_ASSETS.minakoCivilPortraitsUrl,
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'explore_4x4_green',
      sheet1Url: EXPLORE_4X4_GREEN_ASSETS.minakoCivilUrl,
      smooth: false,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#1E3A8A',
      secondary: '#FFFFFF',
      hair: '#FACC15',
      skin: '#FDE4D2',
      aura: '#FDE047',
      accent: '#EF4444',
    },
    archetype: 'guardian',
  },
  sailor_venus: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: CH4_SCENE2_ASSETS.sailorVenusPortraitsUrl,
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'ch4_battle_3x3',
      sheet1Url: CH4_SCENE2_ASSETS.sailorVenusBattleUrl,
      smooth: true,
      supersample: 2,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#F59E0B',
      secondary: '#1E3A8A',
      hair: '#FACC15',
      skin: '#FDE4D2',
      aura: '#FDE047',
      accent: '#F97316',
    },
    archetype: 'guardian',
  },
  artemis: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: CH4_SCENE1_ASSETS.artemisPortraitsUrl,
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'ch4_artemis_2x2_flood',
      sheet1Url: CH4_SCENE1_ASSETS.artemisExploreUrl,
      smooth: true,
      supersample: 2,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#F8FAFC',
      secondary: '#CBD5E1',
      hair: '#F8FAFC',
      skin: '#F8FAFC',
      aura: '#FDE047',
      accent: '#38BDF8',
    },
    archetype: 'guardian',
  },
  bloom_civil: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: CH4_SCENE1_ASSETS.bloomCivilPortraitsUrl,
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'explore_4x4_green',
      sheet1Url: EXPLORE_4X4_GREEN_ASSETS.bloomCivilUrl,
      smooth: false,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#0EA5E9',
      secondary: '#0369A1',
      hair: '#F97316',
      skin: '#FDE4D2',
      aura: '#FB923C',
      accent: '#FACC15',
    },
    archetype: 'fairy',
  },
  bloom_winx: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: CH4_SCENE1_ASSETS.bloomWinxPortraitsUrl,
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'ch4_battle_3x3',
      sheet1Url: CH4_SCENE1_ASSETS.bloomWinxBattleUrl,
      smooth: true,
      supersample: 2,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#0EA5E9',
      secondary: '#F97316',
      hair: '#EA580C',
      skin: '#FDE4D2',
      aura: '#FB923C',
      accent: '#FDE047',
    },
    archetype: 'fairy',
  },
  flora_civil: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: CH4_SCENE1_ASSETS.floraCivilPortraitsUrl,
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'explore_4x4_green',
      sheet1Url: EXPLORE_4X4_GREEN_ASSETS.floraCivilUrl,
      smooth: false,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#EC4899',
      secondary: '#84CC16',
      hair: '#B45309',
      skin: '#F5CFA8',
      aura: '#4ADE80',
      accent: '#F9A8D4',
    },
    archetype: 'fairy',
  },
  flora_winx: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: CH4_SCENE1_ASSETS.floraWinxPortraitsUrl,
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'ch4_battle_3x3',
      sheet1Url: CH4_SCENE1_ASSETS.floraWinxBattleUrl,
      smooth: true,
      supersample: 2,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#EC4899',
      secondary: '#16A34A',
      hair: '#B45309',
      skin: '#F5CFA8',
      aura: '#86EFAC',
      accent: '#F472B6',
    },
    archetype: 'fairy',
  },
  morga: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: CH4_SCENE1_ASSETS.morgaPortraitsUrl,
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'ch4_battle_3x3',
      sheet1Url: CH4_SCENE1_ASSETS.morgaBattleUrl,
      smooth: true,
      supersample: 2,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#64748B',
      secondary: '#334155',
      hair: '#4C1D95',
      skin: '#CBD5E1',
      aura: '#A855F7',
      accent: '#FACC15',
    },
    archetype: 'witch',
  },
  knut: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: CH4_SCENE1_ASSETS.knutPortraitsUrl,
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'ch4_battle_3x3',
      sheet1Url: CH4_SCENE1_ASSETS.knutBattleUrl,
      smooth: true,
      supersample: 2,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#EAB308',
      secondary: '#57534E',
      hair: '#A16207',
      skin: '#FDE047',
      aura: '#A855F7',
      accent: '#78350F',
    },
    archetype: 'boss',
  },
  dark_specter: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: null,
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'ch4_specter_2x2',
      sheet1Url: CH4_SCENE1_ASSETS.darkSpecterBattleUrl,
      smooth: true,
      supersample: 2,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#4C1D95',
      secondary: '#1E1B4B',
      hair: '#312E81',
      skin: '#4C1D95',
      aura: '#F97316',
      accent: '#C084FC',
    },
    archetype: 'sentinel',
  },
  tuxedo_mask: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: CH4_SCENE1_ASSETS.tuxedoMaskPortraitsUrl,
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'ch4_cutscene_2x2',
      sheet1Url: CH4_SCENE1_ASSETS.tuxedoMaskCutsceneUrl,
      smooth: true,
      supersample: 2,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#1E293B',
      secondary: '#0F172A',
      hair: '#0F172A',
      skin: '#FDE4D2',
      aura: '#EF4444',
      accent: '#F8FAFC',
    },
    archetype: 'guardian',
  },
  mayumi_osaka: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: null,
    spriteSheetUrl: null,
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#C4B5FD',
      secondary: '#7C3AED',
      hair: '#5C4033',
      skin: '#FDE4D2',
      aura: '#A855F7',
      accent: '#E9D5FF',
    },
    archetype: 'guardian',
  },
  rei_civil: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: null,
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'explore_4x4_green',
      sheet1Url: EXPLORE_4X4_GREEN_ASSETS.reiCivilUrl,
      smooth: false,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#DC2626',
      secondary: '#FFFFFF',
      hair: '#1E1B4B',
      skin: '#FDE4D2',
      aura: '#F87171',
      accent: '#FACC15',
    },
    archetype: 'guardian',
  },
  sailor_mars: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: null,
    spriteSheetUrl: null,
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#DC2626',
      secondary: '#7E22CE',
      hair: '#1E1B4B',
      skin: '#FDE4D2',
      aura: '#FB923C',
      accent: '#FACC15',
    },
    archetype: 'guardian',
  },
  musa_civil: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: null,
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'explore_4x4_green',
      sheet1Url: EXPLORE_4X4_GREEN_ASSETS.musaCivilUrl,
      smooth: false,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#E11D48',
      secondary: '#2563EB',
      hair: '#1E3A8A',
      skin: '#FDE4D2',
      aura: '#F472B6',
      accent: '#A855F7',
    },
    archetype: 'fairy',
  },
  musa_winx: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: null,
    spriteSheetUrl: null,
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#DC2626',
      secondary: '#4C1D95',
      hair: '#1E3A8A',
      skin: '#FDE4D2',
      aura: '#F472B6',
      accent: '#67E8F9',
    },
    archetype: 'fairy',
  },
  jadeite: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: null,
    spriteSheetUrl: null,
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#64748B',
      secondary: '#1E293B',
      hair: '#FACC15',
      skin: '#F5D6BA',
      aura: '#A855F7',
      accent: '#C084FC',
    },
    archetype: 'boss',
  },
  minotauro_magix: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: null,
    spriteSheetUrl: null,
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#78350F',
      secondary: '#334155',
      hair: '#451A03',
      skin: '#92400E',
      aura: '#9333EA',
      accent: '#E879F9',
    },
    archetype: 'boss',
  },
  troll_pantano: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: null,
    spriteSheetUrl: null,
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#4D6B3B',
      secondary: '#3B2F2F',
      hair: '#5A7E3C',
      skin: '#6B7E52',
      aura: '#A855F7',
      accent: '#84CC16',
    },
    archetype: 'sentinel',
  },
  gargula_torre: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: null,
    spriteSheetUrl: null,
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#475569',
      secondary: '#1E293B',
      hair: '#64748B',
      skin: '#64748B',
      aura: '#C084FC',
      accent: '#E879F9',
    },
    archetype: 'sentinel',
  },
  guardiao_pantano: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: null,
    spriteSheetUrl: null,
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#5C4033',
      secondary: '#3F6212',
      hair: '#65A30D',
      skin: '#785A3D',
      aura: '#9333EA',
      accent: '#D946EF',
    },
    archetype: 'boss',
  },
  nephrite: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: null,
    spriteSheetUrl: null,
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#4C1D95',
      secondary: '#E2E8F0',
      hair: '#78350F',
      skin: '#F5D6BA',
      aura: '#A855F7',
      accent: '#E879F9',
    },
    archetype: 'boss',
  },
  mirta: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: null,
    spriteSheetUrl: null,
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#4C1D95',
      secondary: '#1E1B4B',
      hair: '#DC2626',
      skin: '#FDE4D2',
      aura: '#F97316',
      accent: '#C084FC',
    },
    archetype: 'witch',
  },
  zoisite: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: null,
    spriteSheetUrl: null,
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#14532D',
      secondary: '#E2E8F0',
      hair: '#FACC15',
      skin: '#FDE4D2',
      aura: '#A855F7',
      accent: '#E879F9',
    },
    archetype: 'boss',
  },
  kunzite: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: KUNZITE_ASSETS.spriteSheetUrl,
    spriteSheetUrl: KUNZITE_ASSETS.spriteSheetUrl,
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#E2E8F0',
      secondary: '#312E81',
      hair: '#CBD5E1',
      skin: '#FDE4D2',
      aura: '#9333EA',
      accent: '#FACC15',
    },
    archetype: 'boss',
  },
  faragonda: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: null,
    spriteSheetUrl: null,
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#4F46E5',
      secondary: '#C4B5FD',
      hair: '#BAE6FD',
      skin: '#FDE4D2',
      aura: '#FDE047',
      accent: '#A78BFA',
    },
    archetype: 'fairy',
  },
  griselda: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: null,
    spriteSheetUrl: null,
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#0F766E',
      secondary: '#115E59',
      hair: '#5C4033',
      skin: '#FDE4D2',
      aura: '#2DD4BF',
      accent: '#5EEAD4',
    },
    archetype: 'guardian',
  },
  sky: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: null,
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'explore_4x4_green',
      sheet1Url: EXPLORE_4X4_SPECIALISTS_ASSETS.skyUrl,
      smooth: false,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#2563EB',
      secondary: '#38BDF8',
      hair: '#FACC15',
      skin: '#FDE4D2',
      aura: '#7DD3FC',
      accent: '#E0F2FE',
    },
    archetype: 'guardian',
  },
  brandon: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: null,
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'explore_4x4_green',
      sheet1Url: EXPLORE_4X4_SPECIALISTS_ASSETS.brandonUrl,
      smooth: false,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#0F766E',
      secondary: '#1E3A8A',
      hair: '#78350F',
      skin: '#F5CBA7',
      aura: '#34D399',
      accent: '#6EE7B7',
    },
    archetype: 'guardian',
  },
  timmy: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: null,
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'explore_4x4_green',
      sheet1Url: EXPLORE_4X4_SPECIALISTS_ASSETS.timmyUrl,
      smooth: false,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#0284C7',
      secondary: '#1E293B',
      hair: '#EA580C',
      skin: '#FDE4D2',
      aura: '#38BDF8',
      accent: '#FACC15',
    },
    archetype: 'sentinel',
  },
  riven: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: null,
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'explore_4x4_green',
      sheet1Url: EXPLORE_4X4_SPECIALISTS_ASSETS.rivenUrl,
      smooth: false,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#9333EA',
      secondary: '#3B0764',
      hair: '#86198F',
      skin: '#FDE4D2',
      aura: '#E879F9',
      accent: '#C084FC',
    },
    archetype: 'guardian',
  },
  mamoru_civil: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl:
      './assets/aistudio/01a904f4fca65993303ebd6743da0206c6d47fc463eea98ff91c0eb51e25cc57_75456cf3.png',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'mamoru_3x2_magenta',
      sheet1Url:
        './assets/aistudio/30a820296e97026e245441c2b2ab7cb7c5a6aff2e3761d39b65305bc9a05b972_d6935566.png',
      smooth: true,
      supersample: 2,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#166534',
      secondary: '#0F172A',
      hair: '#0B1120',
      skin: '#F5CBA7',
      aura: '#38BDF8',
      accent: '#E2E8F0',
    },
    archetype: 'guardian',
  },
  zenith_drone: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: null,
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'zenith_drone_3x3',
      sheet1Url:
        './assets/aistudio/45d1b673f591242519537a4d363529ddb85cedcf6f8fe71f0520cb9de4afdfc7_25fa981a.png',
      smooth: true,
      supersample: 2,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#4338CA',
      secondary: '#1E1B4B',
      hair: '#312E81',
      skin: '#6366F1',
      aura: '#FB7185',
      accent: '#F43F5E',
    },
    archetype: 'sentinel',
  },
  zenith_robot: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: null,
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'zenith_robot_3x3',
      sheet1Url:
        './assets/aistudio/45d1b673f591242519537a4d363529ddb85cedcf6f8fe71f0520cb9de4afdfc7_25fa981a.png',
      smooth: true,
      supersample: 2,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#3730A3',
      secondary: '#0F172A',
      hair: '#312E81',
      skin: '#6366F1',
      aura: '#F43F5E',
      accent: '#FDA4AF',
    },
    archetype: 'sentinel',
  },
  classroom_haruna: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl:
      './assets/aistudio/image_0a87586a-7147-48bb-a349-c928e6904707_84671ab1.jpg',
    spriteSheetUrl: null,
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#F472B6',
      secondary: '#1E293B',
      hair: '#5C3D2E',
      skin: '#FDE4D2',
      aura: '#F9A8D4',
      accent: '#FDE68A',
    },
    archetype: 'guardian',
  },
  sailor_jupiter: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl:
      './assets/aistudio/a3fd82bbf94b1422a0dc17c880fcb7d56438e9dffa400e51ef4aa1023908177b_dcfed954.png',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'hero_3x3',
      sheet1Url:
        './assets/aistudio/a8c5fbe36e7ddc5952f8fa3aa061bbc1f74d465e77961d848277a5be0b36b1db_4f748e3b.png',
      smooth: true,
      supersample: 2,
    },
    spriteConfig: STANDARD_SPRITE_CONFIG,
    palette: {
      primary: '#15803D',
      secondary: '#14532D',
      hair: '#78350F',
      skin: '#FDE4D2',
      aura: '#4ADE80',
      accent: '#F472B6',
    },
    archetype: 'guardian',
  },
};

export const PROJECTILE_ASSETS: Record<string, ProjectileAssetSlot> = {
  jupiter_ciclone_petalas: {
    id: 'jupiter_ciclone_petalas',
    sheetUrl: null,
    processedEffectUrl:
      './assets/aistudio/image_583692eb-74c9-45b9-a64b-123d9114a912_f799ee75.jpg',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_selective',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#F472B6',
    glowColor: '#4ADE80',
    style: 'wave',
  },
  jupiter_carga_estatica: {
    id: 'jupiter_carga_estatica',
    sheetUrl: null,
    processedEffectUrl:
      './assets/aistudio/image_373742b8-c817-484e-9ad9-bca74b074707_addc3691.jpg',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#4ADE80',
    glowColor: '#FDE047',
    style: 'orb',
  },
  jupiter_punho_relampago: {
    id: 'jupiter_punho_relampago',
    sheetUrl: null,
    processedEffectUrl:
      './assets/aistudio/image_1d2cc490-994d-4fe7-8e09-aa8865a8ad3b_7fe08a32.jpg',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#22C55E',
    glowColor: '#FACC15',
    style: 'lance',
  },
  jupiter_trovao_supremo: {
    id: 'jupiter_trovao_supremo',
    sheetUrl: null,
    processedEffectUrl:
      './assets/aistudio/image_5533ca6a-2d73-46ba-8e41-839a3571f11a_7e9167ea.jpg',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#FACC15',
    glowColor: '#4ADE80',
    style: 'bolt',
  },
  // === Galática (4 × 3x2 VFX Cósmicos) ===
  galatica_orbe_estelar: {
    id: 'galatica_orbe_estelar',
    sheetUrl: null,
    processedEffectUrl:
      './assets/aistudio/image_9ef0eb88-4751-491a-9213-cbf053ae393b_441ed27c.jpg',
    renderMode: 'beam',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_cosmic',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#F59E0B',
    glowColor: '#60A5FA',
    style: 'orb',
  },
  galatica_corrente_nebulas: {
    id: 'galatica_corrente_nebulas',
    sheetUrl: null,
    processedEffectUrl:
      './assets/aistudio/image_f17f8649-6322-407a-b2e3-069efc74924d_22fe4a30.jpg',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_cosmic',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#4F46E5',
    glowColor: '#FDE047',
    style: 'wave',
  },
  galatica_egide_galaxia: {
    id: 'galatica_egide_galaxia',
    sheetUrl: null,
    processedEffectUrl:
      './assets/aistudio/image_ee991353-b10a-45f0-a576-ce9ce699770d_15b05f8a.jpg',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_cosmic',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#38BDF8',
    glowColor: '#FFD700',
    style: 'star',
  },
  galatica_suprema_esfera: {
    id: 'galatica_suprema_esfera',
    sheetUrl: null,
    processedEffectUrl:
      './assets/aistudio/image_0b97f57c-438b-44f0-8882-c974e4d66bc9_d2bf7feb.jpg',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_cosmic',
    smooth: true,
    frameWidth: 72,
    frameHeight: 72,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#FACC15',
    glowColor: '#4F46E5',
    style: 'star',
  },
  // === Sailor Moon Clássica (4 × 3x2 VFX Pastel) ===
  sailormoon_tiara: {
    id: 'sailormoon_tiara',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/image_11dcd828.png',
    renderMode: 'beam',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_pastel',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#FDE047',
    glowColor: '#FBCFE8',
    style: 'crescent',
  },
  sailormoon_supersonic: {
    id: 'sailormoon_supersonic',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/image_06f9c9d5.png',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_pastel',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#F472B6',
    glowColor: '#FEF08A',
    style: 'wave',
  },
  sailormoon_cura_lunar: {
    id: 'sailormoon_cura_lunar',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/image_29040907.png',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_pastel',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#FBCFE8',
    glowColor: '#FEF08A',
    style: 'star',
  },
  sailormoon_suprema_prisma: {
    id: 'sailormoon_suprema_prisma',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/image_1d816714.png',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_pastel',
    smooth: true,
    frameWidth: 72,
    frameHeight: 72,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#F5D0FE',
    glowColor: '#FACC15',
    style: 'crescent',
  },
  // === Stella Magic Winx (4 × 3x2 VFX Solares) ===
  stella_flash_solar: {
    id: 'stella_flash_solar',
    sheetUrl: null,
    processedEffectUrl:
      './assets/aistudio/image_52e105ac-6425-4109-a03a-e2a1a434af66_1108c3ac.jpg',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_solar',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#FFD700',
    glowColor: '#FEF08A',
    style: 'star',
  },
  stella_raio_solaria: {
    id: 'stella_raio_solaria',
    sheetUrl: null,
    processedEffectUrl:
      './assets/aistudio/image_806b915e-4fa0-4e5a-931c-006f75b57731_b9f49811.jpg',
    renderMode: 'beam',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_solar',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#F59E0B',
    glowColor: '#FEF08A',
    style: 'lance',
  },
  stella_chuva_estrelas: {
    id: 'stella_chuva_estrelas',
    sheetUrl: null,
    processedEffectUrl:
      './assets/aistudio/image_850ae48f-5aa5-4afb-a052-1172386f6b59_c5bf77a4.jpg',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_solar',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#FACC15',
    glowColor: '#FB923C',
    style: 'star',
  },
  stella_explosao_solar: {
    id: 'stella_explosao_solar',
    sheetUrl: null,
    processedEffectUrl:
      './assets/aistudio/image_e40895ba-83a6-4720-8afc-c3ebc8837255_2b098723.jpg',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_solar',
    insetPx: 4,
    smooth: true,
    frameWidth: 72,
    frameHeight: 72,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#FB923C',
    glowColor: '#FFD700',
    style: 'star',
  },
  // === As Trix: Darcy, Icy & Stormy (12 × 3x2 VFX) ===
  darcy_olhar_hipnotico: {
    id: 'darcy_olhar_hipnotico',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/image_9d4e0622.png',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_trix',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#7E22CE',
    glowColor: '#E879F9',
    style: 'orb',
  },
  darcy_estilhacos_escuridao: {
    id: 'darcy_estilhacos_escuridao',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/image_bd701ae4.png',
    renderMode: 'beam',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_trix',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#6D28D9',
    glowColor: '#C084FC',
    style: 'crescent',
  },
  darcy_espelhos_ilusorios: {
    id: 'darcy_espelhos_ilusorios',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/image_7f992d6e.png',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_trix',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#9333EA',
    glowColor: '#FDE047',
    style: 'orb',
  },
  icy_lanca_gelo: {
    id: 'icy_lanca_gelo',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/image_e411ab2d.png',
    renderMode: 'beam',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_trix',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#38BDF8',
    glowColor: '#E0F2FE',
    style: 'lance',
  },
  icy_prisao_glacial: {
    id: 'icy_prisao_glacial',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/image_c6333feb.png',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_trix',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#0EA5E9',
    glowColor: '#BAE6FD',
    style: 'lance',
  },
  icy_armadura_cristal: {
    id: 'icy_armadura_cristal',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/image_c151592a.png',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_trix',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#0284C7',
    glowColor: '#E0F2FE',
    style: 'star',
  },
  icy_nevasca_absoluta: {
    id: 'icy_nevasca_absoluta',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/image_8d2acea3.png',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_trix',
    smooth: true,
    frameWidth: 72,
    frameHeight: 72,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#38BDF8',
    glowColor: '#F0F9FF',
    style: 'wave',
  },
  stormy_raio_tempestuoso: {
    id: 'stormy_raio_tempestuoso',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/image_78538db3.png',
    renderMode: 'beam',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_trix',
    insetPx: 4,
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#6366F1',
    glowColor: '#FDE047',
    style: 'bolt',
  },
  stormy_ciclone_eletrico: {
    id: 'stormy_ciclone_eletrico',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/image_caa0d655.png',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_trix',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#8B5CF6',
    glowColor: '#38BDF8',
    style: 'wave',
  },
  stormy_carga_tempestade: {
    id: 'stormy_carga_tempestade',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/image_3b3a8cac.png',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_trix',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#A855F7',
    glowColor: '#FDE047',
    style: 'orb',
  },
  stormy_furia_furacao: {
    id: 'stormy_furia_furacao',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/image_b8329d5d.png',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_trix',
    smooth: true,
    frameWidth: 72,
    frameHeight: 72,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#6366F1',
    glowColor: '#FDE047',
    style: 'bolt',
  },
  mercury_bolhas_sabao: {
    id: 'mercury_bolhas_sabao',
    sheetUrl: null,
    processedEffectUrl:
      './assets/aistudio/58292787248f55b97c091f5db2a6f38eda4c94807791e393a4e15beb659b5aa9_c3b0a514.png',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 12.5,
    color: '#38BDF8',
    glowColor: '#BAE6FD',
    style: 'wave',
  },
  mercury_barreira_agua: {
    id: 'mercury_barreira_agua',
    sheetUrl: null,
    processedEffectUrl:
      './assets/aistudio/282cd0bc87539c04d79762fafde95c422a2cb87a5f4d893f8467b6cb1ed0b38a_27cff9f1.png',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 12.5,
    color: '#0EA5E9',
    glowColor: '#E0F2FE',
    style: 'orb',
  },
  tecna_raio_tecnologico: {
    id: 'tecna_raio_tecnologico',
    sheetUrl: null,
    processedEffectUrl:
      './assets/aistudio/f564ae11e381fde29046645af7ca3656ad4b1b762fce071045ea1f2844f86f38_a2d75280.png',
    renderMode: 'beam',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 12.5,
    color: '#4ADE80',
    glowColor: '#22D3EE',
    style: 'bolt',
  },
  tecna_firewall_digital: {
    id: 'tecna_firewall_digital',
    sheetUrl: null,
    processedEffectUrl:
      './assets/aistudio/c0bc7a97fd2b453ce35893497c5f4590737517d49704c2ed3c0ceebbc97d5d95_694afbf0.png',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 12.5,
    color: '#22C55E',
    glowColor: '#A78BFA',
    style: 'orb',
  },
  mercury_ilusao_aquatica: {
    id: 'mercury_ilusao_aquatica',
    sheetUrl: null,
    processedEffectUrl:
      './assets/aistudio/182de1c29de65c7b911f2f835b813c881098b6af6735d8547d5ba97551727f0c_4cfc8d46.png',
    renderMode: 'beam',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 12.5,
    color: '#0EA5E9',
    glowColor: '#7DD3FC',
    style: 'wave',
  },
  mercury_fulgor_aquatico: {
    id: 'mercury_fulgor_aquatico',
    sheetUrl: null,
    processedEffectUrl:
      './assets/aistudio/6270424ef1483c026c26a0ee199fb2fc7539c6cb6280a4cdf56b5498f41994f1_24c60315.png',
    renderMode: 'beam',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 12.5,
    color: '#38BDF8',
    glowColor: '#E0F2FE',
    style: 'lance',
  },
  tecna_sobrecarga_sistema: {
    id: 'tecna_sobrecarga_sistema',
    sheetUrl: null,
    processedEffectUrl:
      './assets/aistudio/7635660433a8ef683f58e8f664c00286fafd560a3500a004742e816e411361d3_b908f916.png',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 12.5,
    color: '#A3E635',
    glowColor: '#38BDF8',
    style: 'bolt',
  },
  tecna_tempestade_dados: {
    id: 'tecna_tempestade_dados',
    sheetUrl: null,
    processedEffectUrl:
      './assets/aistudio/d27a268f51d51979e4dfd708ce4d9a7407f83f53e3edc7178ed8979f4ebb46ca_14379fd4.png',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta',
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 6,
    fps: 12.5,
    color: '#10B981',
    glowColor: '#C084FC',
    style: 'wave',
  },
  drone_laser: {
    id: 'drone_laser',
    sheetUrl: null,
    renderMode: 'beam',
    frameWidth: 48,
    frameHeight: 28,
    spacing: 2,
    frames: 3,
    fps: 14,
    color: '#F43F5E',
    glowColor: '#FDA4AF',
    style: 'bolt',
  },
  robot_plasma_slash: {
    id: 'robot_plasma_slash',
    sheetUrl: null,
    renderMode: 'beam',
    frameWidth: 48,
    frameHeight: 48,
    spacing: 2,
    frames: 3,
    fps: 12,
    color: '#E11D48',
    glowColor: '#F472B6',
    style: 'crescent',
  },
  ice_lance: {
    id: 'ice_lance',
    sheetUrl: null,
    frameWidth: 32,
    frameHeight: 32,
    spacing: 2,
    frames: 3,
    fps: 12,
    color: '#38BDF8',
    glowColor: '#E0F2FE',
    style: 'lance',
  },
  icy_estilhaco_glacial: {
    id: 'icy_estilhaco_glacial',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/file_00000000bea8820e9ae456d4d9eb9170_0bff6371.png',
    renderMode: 'beam',
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 3,
    fps: 12,
    color: '#38BDF8',
    glowColor: '#E0F2FE',
    style: 'lance',
  },
  icy_lancas_gelo: {
    id: 'icy_lancas_gelo',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/file_00000000ef40820e93af5382ffb8e646_f1d8d733.png',
    renderMode: 'area_impact',
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 3,
    fps: 10,
    color: '#0EA5E9',
    glowColor: '#BAE6FD',
    style: 'lance',
  },
  icy_nevasca_cortante: {
    id: 'icy_nevasca_cortante',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/file_000000007de4820ea54147d92e6382bb_50d9912d.png',
    renderMode: 'area_impact',
    frameWidth: 96,
    frameHeight: 96,
    spacing: 0,
    frames: 3,
    fps: 9,
    color: '#38BDF8',
    glowColor: '#F0F9FF',
    style: 'wave',
  },
  icy_zero_absoluto: {
    id: 'icy_zero_absoluto',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/file_000000003e14820ea0675315d3bc3cfa_833139eb.png',
    renderMode: 'beam',
    frameWidth: 96,
    frameHeight: 96,
    spacing: 0,
    frames: 3,
    fps: 10,
    color: '#0284C7',
    glowColor: '#E0F2FE',
    style: 'lance',
  },
  dark_illusion: {
    id: 'dark_illusion',
    sheetUrl: null,
    frameWidth: 32,
    frameHeight: 32,
    spacing: 2,
    frames: 3,
    fps: 12,
    color: '#A855F7',
    glowColor: '#E879F9',
    style: 'wave',
  },
  darcy_vortice_sombrio: {
    id: 'darcy_vortice_sombrio',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/file_0000000098e48212b5ef2f158e2792d8_1d1255d6.png',
    renderMode: 'orb',
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 3,
    fps: 11,
    color: '#9333EA',
    glowColor: '#E879F9',
    style: 'orb',
  },
  darcy_laminas_ilusao: {
    id: 'darcy_laminas_ilusao',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/file_000000006ddc820eb2ff07de5426ecda_bff66a7a.png',
    renderMode: 'beam',
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 3,
    fps: 12,
    color: '#A855F7',
    glowColor: '#F0ABFC',
    style: 'crescent',
  },
  darcy_nevoa_pesadelos: {
    id: 'darcy_nevoa_pesadelos',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/file_000000006c5082128905b7d1f0a55dd5_0da823ab.png',
    renderMode: 'area_impact',
    frameWidth: 96,
    frameHeight: 96,
    spacing: 0,
    frames: 3,
    fps: 9,
    color: '#7E22CE',
    glowColor: '#C084FC',
    style: 'wave',
  },
  darcy_eclipse_trevas: {
    id: 'darcy_eclipse_trevas',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/image_2a0ceb6c.png',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_trix',
    smooth: true,
    frameWidth: 72,
    frameHeight: 72,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#4C1D95',
    glowColor: '#D946EF',
    style: 'orb',
  },
  storm_bolt: {
    id: 'storm_bolt',
    sheetUrl: null,
    frameWidth: 32,
    frameHeight: 32,
    spacing: 2,
    frames: 3,
    fps: 15,
    color: '#EC4899',
    glowColor: '#FDE047',
    style: 'bolt',
  },
  stormy_descarga_eletrica: {
    id: 'stormy_descarga_eletrica',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/file_00000000c294820ea797803750ef2a40_56a856d5.png',
    renderMode: 'beam',
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 3,
    fps: 13,
    color: '#EC4899',
    glowColor: '#F0ABFC',
    style: 'bolt',
  },
  stormy_tornado_raios: {
    id: 'stormy_tornado_raios',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/file_00000000bbac820e97ecaae9cd3238e5_6d13213d.png',
    renderMode: 'area_impact',
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 3,
    fps: 10,
    color: '#A855F7',
    glowColor: '#F5D0FE',
    style: 'wave',
  },
  stormy_nuvem_trovejante: {
    id: 'stormy_nuvem_trovejante',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/file_00000000e098820eaa7cba0d6169037d_a475d2c7.png',
    renderMode: 'area_impact',
    frameWidth: 96,
    frameHeight: 96,
    spacing: 0,
    frames: 3,
    fps: 9,
    color: '#9333EA',
    glowColor: '#F472B6',
    style: 'bolt',
  },
  stormy_furia_tempestade: {
    id: 'stormy_furia_tempestade',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/file_0000000056d8820e9cc4991d9222ebf9_76fb146c.png',
    renderMode: 'beam',
    frameWidth: 96,
    frameHeight: 96,
    spacing: 0,
    frames: 3,
    fps: 10,
    color: '#C026D3',
    glowColor: '#FFFFFF',
    style: 'bolt',
  },
  galaxia_feixe_estelar: {
    id: 'galaxia_feixe_estelar',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/file_00000000165c820e807f0df198cdda68_67825e25.png',
    renderMode: 'beam',
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 3,
    fps: 12,
    color: '#F59E0B',
    glowColor: '#FEF08A',
    style: 'lance',
  },
  galaxia_esfera_cosmica: {
    id: 'galaxia_esfera_cosmica',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/file_000000008fb8820e9530d3169d3faef3_89d6371e.png',
    renderMode: 'orb',
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 3,
    fps: 10,
    color: '#9333EA',
    glowColor: '#FDE047',
    style: 'orb',
  },
  galaxia_chuva_meteoros: {
    id: 'galaxia_chuva_meteoros',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/file_000000004898820e8dc0545a6028fdd7_5221d893.png',
    renderMode: 'area_impact',
    frameWidth: 96,
    frameHeight: 96,
    spacing: 0,
    frames: 3,
    fps: 9,
    color: '#F59E0B',
    glowColor: '#FEF9C3',
    style: 'star',
  },
  galaxia_supernova: {
    id: 'galaxia_supernova',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/file_00000000c20c8212b6363c81bb2a12e0_31f47a21.png',
    renderMode: 'area_impact',
    frameWidth: 96,
    frameHeight: 96,
    spacing: 0,
    frames: 3,
    fps: 9,
    color: '#FACC15',
    glowColor: '#FFFFFF',
    style: 'star',
  },
  moon_brilho_estelar: {
    id: 'moon_brilho_estelar',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/image_05014b1f.png',
    renderMode: 'beam',
    cellAligned: true,
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 3,
    fps: 10,
    color: '#F472B6',
    glowColor: '#FEF08A',
    style: 'star',
  },
  moon_choro_supersonico: {
    id: 'moon_choro_supersonico',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/image_efb73af6.png',
    renderMode: 'area_impact',
    cellAligned: true,
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 3,
    fps: 10,
    color: '#F472B6',
    glowColor: '#FEF08A',
    style: 'wave',
  },
  moon_tempestade_luas: {
    id: 'moon_tempestade_luas',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/image_cbdfeada.png',
    renderMode: 'area_impact',
    cellAligned: true,
    smooth: true,
    frameWidth: 72,
    frameHeight: 72,
    spacing: 0,
    frames: 3,
    fps: 9,
    color: '#FACC15',
    glowColor: '#FBCFE8',
    style: 'crescent',
  },
  moon_tiara_acao: {
    id: 'moon_tiara_acao',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/image_06421a35.png',
    renderMode: 'orb',
    cellAligned: true,
    smooth: true,
    frameWidth: 72,
    frameHeight: 72,
    spacing: 0,
    frames: 3,
    fps: 10,
    color: '#FDE047',
    glowColor: '#FBCFE8',
    style: 'crescent',
  },
  stella_raio_solar: {
    id: 'stella_raio_solar',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/image_9398f7ff.png',
    renderMode: 'beam',
    cellAligned: true,
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 3,
    fps: 10,
    color: '#F59E0B',
    glowColor: '#FEF08A',
    style: 'lance',
  },
  stella_escudo_solaria: {
    id: 'stella_escudo_solaria',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/image_0d7aad74.png',
    renderMode: 'area_impact',
    cellAligned: true,
    smooth: true,
    frameWidth: 64,
    frameHeight: 64,
    spacing: 0,
    frames: 3,
    fps: 9,
    color: '#FACC15',
    glowColor: '#BAE6FD',
    style: 'star',
  },
  stella_explosao_estelar: {
    id: 'stella_explosao_estelar',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/image_d9e7bdab.png',
    renderMode: 'area_impact',
    cellAligned: true,
    smooth: true,
    frameWidth: 72,
    frameHeight: 72,
    spacing: 0,
    frames: 3,
    fps: 9,
    color: '#FB923C',
    glowColor: '#FEF08A',
    style: 'star',
  },
  stella_sol_reluzente: {
    id: 'stella_sol_reluzente',
    sheetUrl: null,
    processedEffectUrl: './assets/aistudio/image_36c0c2da.png',
    renderMode: 'beam',
    cellAligned: true,
    smooth: true,
    frameWidth: 88,
    frameHeight: 88,
    spacing: 0,
    frames: 3,
    fps: 9,
    color: '#FACC15',
    glowColor: '#FFFFFF',
    style: 'star',
  },
  shadow_dark_orb: {
    id: 'shadow_dark_orb',
    sheetUrl: null,
    renderMode: 'orb',
    frameWidth: 48,
    frameHeight: 48,
    spacing: 2,
    frames: 3,
    fps: 12,
    color: '#9333EA',
    glowColor: '#E879F9',
    style: 'orb',
  },
};
