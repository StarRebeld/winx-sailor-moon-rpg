import type { SpriteAnimState } from '../game/types';
import type { CharacterSheetBundleConfig } from '../canvas/spriteProcessor';

/**
 * ============================================================================
 * REGISTRO CENTRAL DE ASSETS CUSTOMIZADOS (CENÁRIOS, SPRITE SHEETS E RETRATOS)
 * ============================================================================
 * Substitua qualquer URL abaixo pelo caminho do seu asset real (ex: '/assets/sprites/galaxia.png').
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
  /** Tipo de fundo para remoção automática ('white', 'magenta', 'magenta_selective', 'magenta_solar', 'magenta_pastel' ou 'magenta_cosmic') */
  chromaKey?: 'white' | 'magenta' | 'magenta_selective' | 'magenta_solar' | 'magenta_pastel' | 'magenta_cosmic';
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
    '/assets/aistudio/image_004b1524-ce56-46e0-8a1c-ef92c267109d_0cdd84c2.jpg',
  logoUrl:
    '/assets/aistudio/image_0f45cbe4-bfc7-4c21-8ca7-6b84c6f7104c_be3e227c.jpg',
  mascotsSheetUrl:
    '/assets/aistudio/image_028e2318-0c57-4546-a589-601518cb539a_ba7912b8.jpg',
};

export const MAP_ASSETS: Record<string, MapAssetSlot> = {
  salao_dourado: {
    id: 'salao_dourado',
    name: 'Salão Dourado da Galática',
    backgroundUrl:
      '/assets/aistudio/image_f0c50559-d4a1-48b3-8dd3-70b464102d0c_c48ae799.jpg',
    gridCols: 19,
    gridRows: 11,
    gridOffsetX: 31,
    gridOffsetY: 40,
    tileSize: 64,
  },
  castelo_beryl: {
    id: 'castelo_beryl',
    name: 'Castelo Sombrio da Rainha Beryl',
    backgroundUrl: '/assets/aistudio/1797611672320_e17361bc.jpg',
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
      '/assets/aistudio/image_ecbf845a-8cf7-4e25-b51b-12be720ca522_f6e8ee64.jpg',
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
      '/assets/aistudio/image_dc2f2740-1943-487d-a558-54f5b554f230_5dd3fc59.jpg',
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
      '/assets/aistudio/image_ab5fd18c-6227-477f-a65c-6f2b0125cfa3_4af6f19a.jpg',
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
      '/assets/aistudio/image_53b830be-4987-4f90-a699-f82a74d62d41_270ff51a.jpg',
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
      '/assets/aistudio/8b1502b1b74b8142529b62a4b302bcd7734fda4b4c625e1e4e76fc9186be2ed9_d9c6092c.png',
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
      '/assets/aistudio/8b1502b1b74b8142529b62a4b302bcd7734fda4b4c625e1e4e76fc9186be2ed9_d9c6092c.png',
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
      '/assets/aistudio/7fcf21d471b9d5097d3a20c1861f86630b5beb6eb28de35055dd6fd42309b6b2_c2c91127.png',
    gridCols: 20,
    gridRows: 11,
    gridOffsetX: 0,
    gridOffsetY: 0,
    tileSize: 64,
  },
  sala_aula_juuban: {
    id: 'sala_aula_juuban',
    name: 'Sala de Aula — Escola Juuban',
    backgroundUrl: '/assets/aistudio/image_fa466926.png',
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
      '/assets/aistudio/235ed61ef171c69003053ce6caf2ff231a135f314fa872e0eea5a70f6c4c15d8_de265c43.png',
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
      '/assets/aistudio/235ed61ef171c69003053ce6caf2ff231a135f314fa872e0eea5a70f6c4c15d8_de265c43.png',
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
    backgroundUrl: '/assets/aistudio/image__3__76ca8e67.jpg',
    gridCols: 20,
    gridRows: 11,
    gridOffsetX: 0,
    gridOffsetY: 0,
    tileSize: 64,
  },
  escola_corredor_superior: {
    id: 'escola_corredor_superior',
    name: 'Corredor Superior — Escola Juuban',
    backgroundUrl: '/assets/aistudio/image_9062c27b.jpg',
    gridCols: 20,
    gridRows: 11,
    gridOffsetX: 0,
    gridOffsetY: 0,
    tileSize: 64,
  },
  escola_patio_interno: {
    id: 'escola_patio_interno',
    name: 'Pátio Interno — Escola Juuban',
    backgroundUrl: '/assets/aistudio/image__1__6c72f26b.jpg',
    gridCols: 20,
    gridRows: 11,
    gridOffsetX: 0,
    gridOffsetY: 0,
    tileSize: 64,
  },
  escola_telhado_battle: {
    id: 'escola_telhado_battle',
    name: 'Telhado da Escola Juuban · Arena Tática',
    backgroundUrl: '/assets/aistudio/image__2__0f17c796.jpg',
    gridCols: 10,
    gridRows: 6,
    gridOffsetX: 110,
    gridOffsetY: 205,
    tileSize: 106,
    tileHeight: 58,
  },
  centro_toquio: {
    id: 'centro_toquio',
    name: 'Centro Comercial de Tóquio',
    backgroundUrl:
      '/assets/aistudio/bbadb63a64149cb2b9eeac1f1a7f22b101ca8a8a96895235ed4080cab183eeee_97d714ce.png',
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
      '/assets/aistudio/519a05e55b82c047647b1aae36d2173576c5cacd3cfa916c4600761558afbeaf_bea46fbf.png',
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
      '/assets/aistudio/373cd31e38d02047358bf2fa41dec41c301919c4670de2939433c0387241384d_3bf27efd.png',
    gridCols: 20,
    gridRows: 11,
    gridOffsetX: 0,
    gridOffsetY: 0,
    tileSize: 64,
  },
};

export const CLASSROOM_3A_SHEET_URL = '/assets/aistudio/image_960f43d6.png';
export const STELLA_LETTER_BG_URL = '/assets/aistudio/image_a9044793.png';

export const GALAXY_SPHERE_SHEET_URL =
  '/assets/aistudio/image_8de77452-ce0c-4f1e-a0b7-0f3bafb00cd7_de11bc16.jpg';

export const BERYL_ORB_SHEET_URL =
  '/assets/aistudio/1797611684334_0684f01b.jpg';

export const BUNNY_SLEEPING_HEAD_URL =
  '/assets/aistudio/file_000000006dd0820e9f35e3afba79cfb5_1a9879e0.png';

export const HANGING_UNIFORM_URL = '/assets/aistudio/image_67008550.png';

export const TV_NEWS_IMAGE_URL =
  '/assets/aistudio/image_59657376-4fa1-4cbd-88fc-58a818580bdb_82cbf105.jpg';

export const TRANSFORM_ASSETS = {
  sailor_moon_transform: '/assets/aistudio/image_511c244a.png',
  sailor_moon_vfx: '/assets/aistudio/image_8b677729.png',
  stella_winx_transform: '/assets/aistudio/image_609f8418.png',
  stella_winx_vfx: '/assets/aistudio/image_6ba5967b.png',
  sailor_mercury_transform:
    '/assets/aistudio/5e90e41939c5f62fb68dc9ce4ecc66cbba9dd07b9726a2856af7222cb3ea3c6b_a27648d9.png',
  sailor_jupiter_transform:
    '/assets/aistudio/922d9540e6d9cb183e6be5365acea7d01d80811544e2338b19528ed2d05383b6_239a6434.png',
} as const;

export const PORTAL_CRASH_SHEET_URL = '/assets/aistudio/image_3f5a23b1.png';

export const FLOATING_WARDROBE_SHEET_URL =
  '/assets/aistudio/image_0a3b7f8b-57a1-45b9-8a89-f89e58d6d74b_958e0c11.jpg';

export const TOKYO_NPC_ASSETS = {
  /** Image 1: Row 1 Naru Osaka, Row 2 Vendedor da Banca, Row 3 (Col 1 Naru run, Col 2 Vendor smile, Col 3 Banca de Rua) */
  sheet1Url:
    '/assets/aistudio/2ae07ff85251739bdb5dd9581dc0ba87e116d862b6798ec05ae045ecffecf84e_1dbe41cf.png',
  /** Image 2: Row 1 Estudante Apressado, Row 2 Moradora Curiosa, Row 3 (Col 1 Estudante side, Col 2 Estudante back, Col 3 Moradora walk) */
  sheet2Url:
    '/assets/aistudio/a05a2127aa522fb1aab1f7e81c0cbc217d7e2eabcee54e5a635f34fb95aa24f3_bfca5c82.png',
} as const;

export const ECONOMY_ICONS_SHEET_URL =
  '/assets/aistudio/9b979569a6c44678655c6f68cfba8cc060779a78b4377660010df2543eca3c7d_ea2d840c.png';

export const CHARACTER_ASSETS: Record<string, CharacterAssetSlot> = {
  galaxia: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl: '/assets/aistudio/file_00000000d870820e9182663336bec89f_fdc8ec0c.png',
    spriteSheetUrl: null,
    spriteBundle: {
      sheet1Url: '/assets/aistudio/1797535244853_e52bb9ad.jpg',
      sheet2Url: '/assets/aistudio/file_000000000abc820e950eabaac2909697_eb47475a.png',
      sheet3Url: '/assets/aistudio/file_00000000d02c820e866e5138ec672d4d_771d8562.png',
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
    portraitGridUrl: '/assets/aistudio/file_00000000c6c8820e83693e408ae0b802_5a0bea12.png',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'megatrix_2sheet',
      sheet1Url: '/assets/aistudio/file_00000000ad80820ebc1027f750cd073c_9ef27984.png',
      sheet2Url: '/assets/aistudio/file_0000000060f4820e9aa7ab42144dc694_a2a087e8.png',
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
    portraitGridUrl: '/assets/aistudio/file_0000000002f8820ea10336cf91f32325_2e7414a8.png',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'icy_3x3',
      sheet1Url: '/assets/aistudio/file_000000003850820e8e64eda994f2a38f_7dd092f4.png',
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
    portraitGridUrl: '/assets/aistudio/file_0000000038b4820e8b907748460d4e7c_d9feb34d.png',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'darcy_3x3',
      sheet1Url: '/assets/aistudio/file_00000000c934820eba8d7d75c6013fa9_8538ee6f.png',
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
    portraitGridUrl: '/assets/aistudio/file_00000000c0e0820e8a8b5b4e11b48989_d07507a6.png',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'stormy_3x3',
      sheet1Url: '/assets/aistudio/file_00000000404c820ea3090a1501c2abfe_29daf186.png',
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
    portraitGridUrl: '/assets/aistudio/file_000000000464820e8a733a4489bac5a3_8163147d.png',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'beryl_2row',
      sheet1Url: '/assets/aistudio/file_000000006144820ea9d68087d4271e96_7f24e49c.png',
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
    portraitGridUrl: '/assets/aistudio/file_0000000052e4820e8766e81c014b8a63_2aeec7ff.png',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'bunny_3x3_dir',
      sheet1Url: '/assets/aistudio/image_c1a2659e.png',
      sheet2Url:
        '/assets/aistudio/image_a6aeb039-ee00-45cd-9c55-3c0bca979e29_6a634746.jpg',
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
    portraitGridUrl: '/assets/aistudio/file_0000000052e4820e8766e81c014b8a63_2aeec7ff.png',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'bunny_3x3_dir',
      sheet1Url:
        '/assets/aistudio/image_431632f6-20e1-4717-80f7-a70cb5405224_ac675e0e.jpg',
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
      '/assets/aistudio/image_5a53c470-97de-48c5-bef4-7c010b6c619e_962576b2.jpg',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'luna_3x3',
      sheet1Url:
        '/assets/aistudio/image_bab29666-3594-4562-b9de-4b2dd9e30515_4d255797.jpg',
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
      '/assets/aistudio/image_5a53c470-97de-48c5-bef4-7c010b6c619e_962576b2.jpg',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'luna_3x3',
      sheet1Url:
        '/assets/aistudio/image_bab29666-3594-4562-b9de-4b2dd9e30515_4d255797.jpg',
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
      '/assets/aistudio/image_8c760af5-e5b2-4955-9f79-7d45853764d8_325951b8.jpg',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'bunny_3x3_dir',
      sheet1Url:
        '/assets/aistudio/image_1abfe39e-06af-4545-ab19-c96c6d2267e0_4ff12b24.jpg',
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
      '/assets/aistudio/image_8c760af5-e5b2-4955-9f79-7d45853764d8_325951b8.jpg',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'bunny_3x3_dir',
      sheet1Url:
        '/assets/aistudio/image_2a4ca310-da75-4437-bc26-307e3342fc3f_d0901371.jpg',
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
    portraitGridUrl: '/assets/aistudio/image_96be27b5.png',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'ikuko_2x3',
      sheet1Url: '/assets/aistudio/file_00000000dcac820eb3303a22177297d7_8fb6f71c.png',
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
    portraitGridUrl: '/assets/aistudio/image_5f0598cb.png',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'hero_3x3',
      sheet1Url: '/assets/aistudio/image_4206a66a.png',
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
    portraitGridUrl: '/assets/aistudio/image_ce5bf12c.png',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'hero_3x3',
      sheet1Url: '/assets/aistudio/image_8c9fad52.png',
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
      sheet1Url: '/assets/aistudio/image_4633ffb6.png',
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
      '/assets/aistudio/531ce69497923fb50a6b032a97f7b8c527d9355a3711aedc43f56abde31d28b2_62879be1.png',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'ami_3x3',
      sheet1Url:
        '/assets/aistudio/cf4e732b2d082a03a72a0596fdd5957495f65228c80ce4dc7b3aec4cbc09824c_28c3ca9a.png',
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
      '/assets/aistudio/image_c2a15674-ac92-407a-b42e-4f90f489b62a_a4b6cf55.jpg',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'hero_3x3',
      sheet1Url:
        '/assets/aistudio/ea9e4c6e0db8db1b03f2888dce4bf92619da78945812633083172ff82d0b329d_4a89b37b.png',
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
      '/assets/aistudio/image_e20c659c-7bda-4a95-8269-e3c5de5a0f29_f98bf770.jpg',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'hero_3x3',
      sheet1Url:
        '/assets/aistudio/9a64dd3e4ff15edee8278c3990a26b754c71088d5826bbf2434171087a6849a5_d389125a.png',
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
    portraitGridUrl: '/assets/aistudio/tecna_civil_portraits_2x2.jpg',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'tecna_3x2_magenta',
      sheet1Url: '/assets/aistudio/tecna_civil_walk_3x2.jpg',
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
    portraitGridUrl: '/assets/aistudio/image__5__33df37ec.jpg',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'makoto_3x2_magenta',
      sheet1Url: '/assets/aistudio/image__4__d3c5324a.jpg',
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
  mamoru_civil: {
    portraitUrl: null,
    cutInUrl: null,
    portraitGridUrl:
      '/assets/aistudio/01a904f4fca65993303ebd6743da0206c6d47fc463eea98ff91c0eb51e25cc57_75456cf3.png',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'mamoru_3x2_magenta',
      sheet1Url:
        '/assets/aistudio/30a820296e97026e245441c2b2ab7cb7c5a6aff2e3761d39b65305bc9a05b972_d6935566.png',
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
        '/assets/aistudio/45d1b673f591242519537a4d363529ddb85cedcf6f8fe71f0520cb9de4afdfc7_25fa981a.png',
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
        '/assets/aistudio/45d1b673f591242519537a4d363529ddb85cedcf6f8fe71f0520cb9de4afdfc7_25fa981a.png',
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
      '/assets/aistudio/image_0a87586a-7147-48bb-a349-c928e6904707_84671ab1.jpg',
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
      '/assets/aistudio/a3fd82bbf94b1422a0dc17c880fcb7d56438e9dffa400e51ef4aa1023908177b_dcfed954.png',
    spriteSheetUrl: null,
    spriteBundle: {
      layout: 'hero_3x3',
      sheet1Url:
        '/assets/aistudio/a8c5fbe36e7ddc5952f8fa3aa061bbc1f74d465e77961d848277a5be0b36b1db_4f748e3b.png',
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
      '/assets/aistudio/image_583692eb-74c9-45b9-a64b-123d9114a912_f799ee75.jpg',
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
      '/assets/aistudio/image_373742b8-c817-484e-9ad9-bca74b074707_addc3691.jpg',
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
      '/assets/aistudio/image_1d2cc490-994d-4fe7-8e09-aa8865a8ad3b_7fe08a32.jpg',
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
      '/assets/aistudio/image_5533ca6a-2d73-46ba-8e41-839a3571f11a_7e9167ea.jpg',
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
  mercury_bolhas_sabao: {
    id: 'mercury_bolhas_sabao',
    sheetUrl: null,
    processedEffectUrl:
      '/assets/aistudio/58292787248f55b97c091f5db2a6f38eda4c94807791e393a4e15beb659b5aa9_c3b0a514.png',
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
      '/assets/aistudio/282cd0bc87539c04d79762fafde95c422a2cb87a5f4d893f8467b6cb1ed0b38a_27cff9f1.png',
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
      '/assets/aistudio/f564ae11e381fde29046645af7ca3656ad4b1b762fce071045ea1f2844f86f38_a2d75280.png',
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
      '/assets/aistudio/c0bc7a97fd2b453ce35893497c5f4590737517d49704c2ed3c0ceebbc97d5d95_694afbf0.png',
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
      '/assets/aistudio/182de1c29de65c7b911f2f835b813c881098b6af6735d8547d5ba97551727f0c_4cfc8d46.png',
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
      '/assets/aistudio/6270424ef1483c026c26a0ee199fb2fc7539c6cb6280a4cdf56b5498f41994f1_24c60315.png',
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
      '/assets/aistudio/7635660433a8ef683f58e8f664c00286fafd560a3500a004742e816e411361d3_b908f916.png',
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
      '/assets/aistudio/d27a268f51d51979e4dfd708ce4d9a7407f83f53e3edc7178ed8979f4ebb46ca_14379fd4.png',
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
    processedEffectUrl: '/assets/aistudio/file_00000000bea8820e9ae456d4d9eb9170_0bff6371.png',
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
    processedEffectUrl: '/assets/aistudio/file_00000000ef40820e93af5382ffb8e646_f1d8d733.png',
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
    processedEffectUrl: '/assets/aistudio/file_000000007de4820ea54147d92e6382bb_50d9912d.png',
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
    processedEffectUrl: '/assets/aistudio/file_000000003e14820ea0675315d3bc3cfa_833139eb.png',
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
    processedEffectUrl: '/assets/aistudio/file_0000000098e48212b5ef2f158e2792d8_1d1255d6.png',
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
    processedEffectUrl: '/assets/aistudio/file_000000006ddc820eb2ff07de5426ecda_bff66a7a.png',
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
    processedEffectUrl: '/assets/aistudio/file_000000006c5082128905b7d1f0a55dd5_0da823ab.png',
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
    processedEffectUrl: '/assets/aistudio/file_00000000c6ac820ea0d5e4da110d4b50_7e958c41.png',
    renderMode: 'area_impact',
    frameWidth: 96,
    frameHeight: 96,
    spacing: 0,
    frames: 3,
    fps: 9,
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
    processedEffectUrl: '/assets/aistudio/file_00000000c294820ea797803750ef2a40_56a856d5.png',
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
    processedEffectUrl: '/assets/aistudio/file_00000000bbac820e97ecaae9cd3238e5_6d13213d.png',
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
    processedEffectUrl: '/assets/aistudio/file_00000000e098820eaa7cba0d6169037d_a475d2c7.png',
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
    processedEffectUrl: '/assets/aistudio/file_0000000056d8820e9cc4991d9222ebf9_76fb146c.png',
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
  galatica_orbe_estelar: {
    id: 'galatica_orbe_estelar',
    sheetUrl: null,
    processedEffectUrl: '/assets/aistudio/image_9ef0eb88-4751-491a-9213-cbf053ae393b_441ed27c.jpg',
    renderMode: 'beam',
    frameWidth: 96,
    frameHeight: 96,
    spacing: 0,
    frames: 6,
    cols: 3,
    rows: 2,
    fps: 13.33,
    chromaKey: 'magenta_cosmic',
    smooth: true,
    color: '#60A5FA',
    glowColor: '#FFD700',
    style: 'orb',
  },
  galatica_corrente_nebulas: {
    id: 'galatica_corrente_nebulas',
    sheetUrl: null,
    processedEffectUrl: '/assets/aistudio/image_f17f8649-6322-407a-b2e3-069efc74924d_22fe4a30.jpg',
    renderMode: 'area_impact',
    frameWidth: 96,
    frameHeight: 96,
    spacing: 0,
    frames: 6,
    cols: 3,
    rows: 2,
    fps: 13.33,
    chromaKey: 'magenta_cosmic',
    smooth: true,
    color: '#4F46E5',
    glowColor: '#FFD700',
    style: 'bolt',
  },
  galatica_egide_galaxia: {
    id: 'galatica_egide_galaxia',
    sheetUrl: null,
    processedEffectUrl: '/assets/aistudio/image_ee991353-b10a-45f0-a576-ce9ce699770d_15b05f8a.jpg',
    renderMode: 'area_impact',
    frameWidth: 96,
    frameHeight: 96,
    spacing: 0,
    frames: 6,
    cols: 3,
    rows: 2,
    fps: 13.33,
    chromaKey: 'magenta_cosmic',
    smooth: true,
    color: '#FFD700',
    glowColor: '#60A5FA',
    style: 'star',
  },
  galatica_suprema_esfera: {
    id: 'galatica_suprema_esfera',
    sheetUrl: null,
    processedEffectUrl: '/assets/aistudio/image_0b97f57c-438b-44f0-8882-c974e4d66bc9_d2bf7feb.jpg',
    renderMode: 'area_impact',
    frameWidth: 96,
    frameHeight: 96,
    spacing: 0,
    frames: 6,
    cols: 3,
    rows: 2,
    fps: 13.33,
    chromaKey: 'magenta_cosmic',
    smooth: true,
    color: '#FFD700',
    glowColor: '#4F46E5',
    style: 'star',
  },
  sailormoon_tiara: {
    id: 'sailormoon_tiara',
    sheetUrl: null,
    processedEffectUrl: '/assets/aistudio/image_11dcd828.png',
    renderMode: 'beam',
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
    color: '#FDE047',
    glowColor: '#FFB6C1',
    style: 'crescent',
  },
  sailormoon_supersonic: {
    id: 'sailormoon_supersonic',
    sheetUrl: null,
    processedEffectUrl: '/assets/aistudio/image_06f9c9d5.png',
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
    color: '#FFB6C1',
    glowColor: '#FEF08A',
    style: 'wave',
  },
  sailormoon_cura_lunar: {
    id: 'sailormoon_cura_lunar',
    sheetUrl: null,
    processedEffectUrl: '/assets/aistudio/image_29040907.png',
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
    color: '#FEF08A',
    glowColor: '#E2E8F0',
    style: 'star',
  },
  sailormoon_suprema_prisma: {
    id: 'sailormoon_suprema_prisma',
    sheetUrl: null,
    processedEffectUrl: '/assets/aistudio/image_1d816714.png',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_pastel',
    smooth: true,
    frameWidth: 88,
    frameHeight: 88,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#FFB6C1',
    glowColor: '#BAE6FD',
    style: 'star',
  },
  stella_flash_solar: {
    id: 'stella_flash_solar',
    sheetUrl: null,
    processedEffectUrl:
      '/assets/aistudio/image_52e105ac-6425-4109-a03a-e2a1a434af66_1108c3ac.jpg',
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
    glowColor: '#FFF8DC',
    style: 'star',
  },
  stella_raio_solaria: {
    id: 'stella_raio_solaria',
    sheetUrl: null,
    processedEffectUrl:
      '/assets/aistudio/image_806b915e-4fa0-4e5a-931c-006f75b57731_b9f49811.jpg',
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
      '/assets/aistudio/image_850ae48f-5aa5-4afb-a052-1172386f6b59_c5bf77a4.jpg',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_solar',
    smooth: true,
    frameWidth: 72,
    frameHeight: 72,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#FB923C',
    glowColor: '#FDE047',
    style: 'star',
  },
  stella_explosao_solar: {
    id: 'stella_explosao_solar',
    sheetUrl: null,
    processedEffectUrl:
      '/assets/aistudio/image_e40895ba-83a6-4720-8afc-c3ebc8837255_2b098723.jpg',
    renderMode: 'area_impact',
    cellAligned: true,
    cols: 3,
    rows: 2,
    chromaKey: 'magenta_solar',
    smooth: true,
    frameWidth: 88,
    frameHeight: 88,
    spacing: 0,
    frames: 6,
    fps: 13.33,
    color: '#FFD700',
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
