import type {
  GridPoint,
  MapConfig,
  PrologueBeat,
  TerrainType,
  Unit,
} from './types';

export const GALAXY_SPHERE_TILE: GridPoint = { x: 9, y: 3 };
export const GALAXIA_SPAWN_TILE: GridPoint = { x: 9, y: 4 };
export const MEGA_TRIX_ENTRY_TILE: GridPoint = { x: 9, y: 9 };
export const MAGIC_ORB_TILE: GridPoint = { x: 9, y: 3 };
export const BERYL_SPAWN_TILE: GridPoint = { x: 9, y: 3 };
export const OPPORTUNITY_PORTAL_TILE: GridPoint = { x: 9, y: 7 };

/**
 * Grade 19x11 alinhada pixel a pixel ao novo Salão Dourado da Galática (1344x756 -> 1280x720, tileSize 64).
 * - Trono no topo central (x=8..10, y=1..2): bloqueado ('throne')
 * - Altar superior (y=3, x=7..11): caminhável, com a Esfera Galáxia animada no centro (9,3) e Galática ao lado (8,3)
 * - Balaustradas e pilares alados laterais com braseiros: bloqueados ('pillar')
 * - Salão central de azulejos quadrados (y=5..7, x=6..12) e corredor horizontal (y=7, x=3..15): caminháveis
 * - Escadaria inferior central (x=8..10, y=8..10): caminhável
 * - Bordas externas, galerias superiores e arcos inferiores: bloqueados ('wall' / 'void_rift')
 */
function createGoldenHallTerrain(): TerrainType[][] {
  const cols = 19;
  const rows = 11;
  const grid: TerrainType[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => 'floor' as TerrainType)
  );

  // Bordas externas esquerda/direita e topo
  for (let x = 0; x < cols; x++) {
    grid[0][x] = 'void_rift';
    grid[1][x] = 'wall';
  }
  for (let y = 0; y < rows; y++) {
    grid[y][0] = 'wall';
    grid[y][cols - 1] = 'wall';
  }

  // Parede superior traseira e cristais (y=2)
  for (let x = 1; x < cols - 1; x++) {
    grid[2][x] = 'wall';
  }

  // Trono no topo central (bloqueado) — área central tática expandida para 10x6 (x=5..14, y=3..8)
  for (let x = 8; x <= 10; x++) {
    grid[1][x] = 'throne';
    grid[2][x] = 'throne';
  }
  for (const x of [1, 2, 3, 4, 15, 16, 17]) {
    grid[3][x] = x === 4 || x === 15 ? 'pillar' : 'wall';
  }

  // Esfera Galáxia no centro do altar superior à frente do trono
  grid[GALAXY_SPHERE_TILE.y][GALAXY_SPHERE_TILE.x] = 'galaxy_sphere';

  // Balaustradas externas (y=4) e pilares alados dourados (y=5..6) mantendo 10x6 central livre
  for (const x of [1, 2, 3, 4, 15, 16, 17]) {
    grid[4][x] = x >= 3 && x <= 15 ? 'pillar' : 'wall';
  }
  for (const x of [3, 4, 15]) {
    grid[5][x] = 'pillar';
    grid[6][x] = 'pillar';
  }
  grid[7][1] = 'wall';
  grid[7][2] = 'wall';
  grid[7][16] = 'wall';
  grid[7][17] = 'wall';

  // Runas estelares no medalhão central do piso
  grid[5][9] = 'star_rune';
  grid[6][8] = 'star_rune';
  grid[6][9] = 'star_rune';
  grid[6][10] = 'star_rune';

  // Abismos e arcos inferiores laterais (y=8 mantém x=5..14 livre; y>=9 mantém escadaria central x=8..10)
  for (let y = 8; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (y === 8) {
        if (x < 5 || x > 14) {
          grid[y][x] = 'wall';
        }
      } else if (x < 8 || x > 10) {
        grid[y][x] = 'void_rift';
      }
    }
  }

  return grid;
}

export const GOLDEN_HALL_MAP: MapConfig = {
  id: 'salao_dourado',
  name: 'Salão Dourado da Galática',
  subtitle: 'Prólogo — Cena 1 · Palácio de Galática',
  cols: 19,
  rows: 11,
  terrain: createGoldenHallTerrain(),
};

function createBerylCastleTerrain(): TerrainType[][] {
  const cols = 19;
  const rows = 11;
  const grid: TerrainType[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => 'floor' as TerrainType)
  );

  // Paredes superiores da caverna, abismos e arcos (y=0..2)
  for (let x = 0; x < cols; x++) {
    grid[0][x] = 'void_rift';
    grid[1][x] = 'wall';
    grid[2][x] = 'wall';
  }
  for (let y = 0; y < rows; y++) {
    grid[y][0] = 'wall';
    grid[y][cols - 1] = 'wall';
  }

  // Trono sombrio no topo central (bloqueado) + degraus da frente (y=3, x=8..10 caminháveis)
  for (let x = 8; x <= 10; x++) {
    grid[1][x] = 'throne';
    grid[2][x] = 'throne';
  }
  for (const x of [1, 4, 5, 6, 7, 11, 12, 13, 14, 17]) {
    grid[3][x] = x === 1 || x === 4 || x === 14 || x === 17 ? 'pillar' : 'wall';
  }
  grid[3][2] = 'void_rift';
  grid[3][3] = 'void_rift';
  grid[3][15] = 'void_rift';
  grid[3][16] = 'void_rift';
  grid[MAGIC_ORB_TILE.y][MAGIC_ORB_TILE.x] = 'magic_orb';

  // Caverna lateral (x=1, x=17), abismos com água sombria (x=2..3 e x=15..16) e pilares (x=4 e x=14)
  for (let y = 4; y <= 7; y++) {
    grid[y][1] = 'wall';
    grid[y][2] = 'void_rift';
    grid[y][3] = 'void_rift';
    grid[y][15] = 'void_rift';
    grid[y][16] = 'void_rift';
    grid[y][17] = 'wall';
  }
  grid[4][4] = 'pillar';
  grid[4][14] = 'pillar';
  grid[5][4] = 'void_rift';
  grid[5][14] = 'void_rift';
  grid[6][4] = 'pillar';
  grid[6][14] = 'pillar';
  grid[7][4] = 'pillar';
  grid[7][14] = 'pillar';

  // Círculo rúnico central no piso de pedra onde Icy, Darcy e Stormy se posicionam
  grid[5][9] = 'star_rune';
  grid[6][8] = 'star_rune';
  grid[6][9] = 'star_rune';
  grid[6][10] = 'star_rune';
  grid[7][9] = 'star_rune';

  // Abismos inferiores, estalagmites e bordas externas (mantendo escadaria sul x=8..10 caminhável)
  for (let y = 8; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (x < 8 || x > 10) {
        grid[y][x] = x <= 5 || x >= 13 || y >= 9 ? 'void_rift' : 'wall';
      }
    }
  }

  return grid;
}

export const BERYL_CASTLE_MAP: MapConfig = {
  id: 'castelo_beryl',
  name: 'Castelo Sombrio da Rainha Beryl',
  subtitle: 'Prólogo — Cena 2 · Reino Sombrio',
  cols: 19,
  rows: 11,
  terrain: createBerylCastleTerrain(),
};

// === CAPÍTULO 1, PARTE 1: CASA DA BUNNY TSUKINO (NOVOS MAPAS PIXEL ART) ===
export const BUNNY_BED_TILE: GridPoint = { x: 1, y: 4 };
export const BUNNY_WAKE_LAND_TILE: GridPoint = { x: 4, y: 5 };
export const LUNA_QUARTO_TILE: GridPoint = { x: 7, y: 7 };
export const QUARTO_BED_TILES: GridPoint[] = [
  { x: 2, y: 5 },
  { x: 3, y: 5 },
  { x: 2, y: 6 },
  { x: 3, y: 6 },
  { x: 2, y: 7 },
  { x: 3, y: 7 },
];
export const QUARTO_DESK_TILES: GridPoint[] = [
  { x: 7, y: 4 },
  { x: 8, y: 4 },
];
export const QUARTO_WARDROBE_TILES: GridPoint[] = [
  { x: 14, y: 4 },
  { x: 15, y: 4 },
];
export const QUARTO_STAIR_TILES: GridPoint[] = [
  { x: 17, y: 8 },
  { x: 18, y: 8 },
  { x: 17, y: 9 },
  { x: 18, y: 9 },
];

export const TERREO_STAIR_LAND_TILE: GridPoint = { x: 3, y: 6 };
export const IKUKO_STOVE_TILE: GridPoint = { x: 11, y: 2 };
export const TERREO_TABLE_TILES: GridPoint[] = [
  { x: 13, y: 3 },
  { x: 14, y: 3 },
];
export const TERREO_TV_TILES: GridPoint[] = [
  { x: 15, y: 5 },
  { x: 15, y: 6 },
];
export const TERREO_EXIT_TILES: GridPoint[] = [
  { x: 8, y: 9 },
  { x: 9, y: 9 },
];

function createQuartoBunnyTerrain(): TerrainType[][] {
  const cols = 19;
  const rows = 11;
  const grid: TerrainType[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => 'wall' as TerrainType)
  );

  // Área caminhável principal do quarto (piso de madeira + tapete redondo rosa livres)
  for (let y = 5; y <= 9; y++) {
    for (let x = 4; x <= 15; x++) {
      grid[y][x] = 'floor';
    }
  }
  // Espaço livre à esquerda abaixo da cama (acima dos brinquedos no canto inferior esquerdo)
  for (let x = 0; x <= 3; x++) {
    grid[8][x] = 'floor';
  }
  // Cama rosa à esquerda (bloqueada para colisão, interagível após acordar)
  for (let y = 4; y <= 7; y++) {
    for (let x = 0; x <= 3; x++) {
      grid[y][x] = 'pillar';
    }
  }
  // Baú, coelhinho e cesto de roupa no canto inferior esquerdo
  for (let x = 0; x <= 3; x++) {
    grid[9][x] = 'pillar';
  }
  // Escrivaninha e guarda-roupa na parede superior
  for (const t of QUARTO_DESK_TILES) {
    grid[t.y][t.x] = 'pillar';
  }
  for (const t of QUARTO_WARDROBE_TILES) {
    grid[t.y][t.x] = 'pillar';
  }

  // Passagem aberta entre o quarto e a escada à direita (x=16, y=8..9)
  grid[8][16] = 'floor';
  grid[9][16] = 'floor';

  // Escada / saída do quarto à direita
  for (const t of QUARTO_STAIR_TILES) {
    grid[t.y][t.x] = 'stair_exit';
  }

  return grid;
}

export const QUARTO_BUNNY_MAP: MapConfig = {
  id: 'quarto_bunny',
  name: 'Quarto da Bunny',
  subtitle: 'Capítulo 1 · Cena 1A · Manhã de Escola',
  cols: 19,
  rows: 11,
  terrain: createQuartoBunnyTerrain(),
};

function createTerreoTsukinoTerrain(): TerrainType[][] {
  const cols = 19;
  const rows = 11;
  const grid: TerrainType[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => 'wall' as TerrainType)
  );

  // Corredor principal de madeira (do pé da escada até a porta da cozinha e entrada do tatame)
  for (let y = 5; y <= 7; y++) {
    for (let x = 2; x <= 9; x++) {
      grid[y][x] = 'floor';
    }
  }
  // Parte inferior esquerda do corredor livre acima das paredes da entrada
  grid[8][6] = 'floor';
  grid[8][7] = 'floor';

  // Cozinha: abertura exata na passagem x=9 (y=4..5)
  grid[4][9] = 'floor';
  // Piso de azulejos claro caminhável na cozinha
  for (let x = 10; x <= 14; x++) {
    grid[4][x] = 'floor';
  }
  for (let x = 9; x <= 12; x++) {
    grid[3][x] = 'floor';
  }
  // Fogão/balcão acima (Ikuko fica em (11,2), alcançável por baixo em (11,3))
  grid[IKUKO_STOVE_TILE.y][IKUKO_STOVE_TILE.x] = 'floor';

  // Mesa de jantar da cozinha com Pão Torrado (bloqueada)
  for (const t of TERREO_TABLE_TILES) {
    grid[t.y][t.x] = 'pillar';
  }

  // Passagem aberta do corredor para a sala de tatame (x=10, y=7)
  grid[7][10] = 'floor';

  // Sala de tatame caminhável em volta da mesa baixa
  for (let y = 6; y <= 9; y++) {
    for (let x = 11; x <= 15; x++) {
      grid[y][x] = 'floor';
    }
  }
  // Mesa baixa central no tatame (bloqueada)
  grid[8][12] = 'pillar';
  grid[8][13] = 'pillar';
  // TV no canto superior direito da sala de tatame (bloqueada e interagível)
  for (const t of TERREO_TV_TILES) {
    grid[t.y][t.x] = 'pillar';
  }

  // Genkan (hall de pedra da entrada) e porta de saída
  grid[8][8] = 'floor';
  grid[8][9] = 'floor';
  grid[9][7] = 'floor';
  for (const t of TERREO_EXIT_TILES) {
    grid[t.y][t.x] = 'house_exit';
  }

  return grid;
}

export const TERREO_TSUKINO_MAP: MapConfig = {
  id: 'terreo_tsukino',
  name: 'Térreo da Casa Tsukino',
  subtitle: 'Capítulo 1 · Cena 1B · Casa da Família Tsukino',
  cols: 19,
  rows: 11,
  terrain: createTerreoTsukinoTerrain(),
};

export const TOKYO_STREET_MAP: MapConfig = {
  id: 'rua_toquio',
  name: 'Rua das Cerejeiras · Tóquio',
  subtitle: 'Capítulo 1 · Cena 2A · Encontro na Ponte',
  cols: 19,
  rows: 11,
  terrain: Array.from({ length: 11 }, () =>
    Array.from({ length: 19 }, () => 'floor' as TerrainType)
  ),
};

export const TOKYO_BATTLE_MAP: MapConfig = {
  id: 'rua_toquio_battle',
  name: 'Rua das Cerejeiras · Emboscada',
  subtitle: 'Capítulo 1 · Cena 2B · Primeira Batalha',
  cols: 10,
  rows: 6,
  terrain: Array.from({ length: 6 }, () =>
    Array.from({ length: 10 }, () => 'floor' as TerrainType)
  ),
};

export function createGalaxiaCosmicSkills(): Unit['skills'] {
  return [
    {
      id: 'galatica_orbe_estelar',
      name: 'Orbe Estelar',
      iconKey: 'star',
      mpCost: 15,
      minRange: 1,
      maxRange: 5,
      power: 14,
      type: 'damage',
      isSupreme: false,
      castPose: 'cast',
      projectileId: 'galatica_orbe_estelar',
      description: 'Projeta um orbe estelar anelado em alta velocidade causando dano mágico cósmico.',
      quote: 'Brilhe além das estrelas, Orbe Estelar!',
    },
    {
      id: 'galatica_corrente_nebulas',
      name: 'Corrente de Nébulas',
      iconKey: 'shadow',
      mpCost: 20,
      minRange: 1,
      maxRange: 5,
      power: 17,
      type: 'damage',
      isSupreme: false,
      castPose: 'cast',
      projectileId: 'galatica_corrente_nebulas',
      description: 'Envolve o alvo em fitas de nébula dourada e safira, aplicando Lentidão Cósmica por 2 turnos.',
      quote: 'Aprisionem o destino, Correntes de Nébulas!',
      statusEffect: {
        id: 'cosmic_slow',
        label: 'Lentidão Cósmica',
        kind: 'debuff',
        chance: 1,
        turns: 2,
        target: 'target',
      },
    },
    {
      id: 'galatica_egide_galaxia',
      name: 'Égide da Galáxia',
      iconKey: 'shield',
      mpCost: 25,
      minRange: 0,
      maxRange: 0,
      aoeRadius: 1,
      aoeTargetAllies: true,
      power: 0,
      barrierAmount: 22,
      type: 'heal',
      isSupreme: false,
      isSelfBuff: true,
      castPose: 'shield',
      projectileId: 'galatica_egide_galaxia',
      description: 'Ergue um domo constelar sobre Galática e aliadas adjacentes, concedendo Barreira Mágica e +RES por 2 turnos.',
      quote: 'Proteja-nos, Égide da Galáxia!',
      statusEffect: {
        id: 'cosmic_aegis',
        label: 'Égide Estelar',
        kind: 'buff',
        chance: 1,
        turns: 2,
        target: 'target',
      },
    },
    {
      id: 'galatica_suprema_esfera',
      name: 'Colapso da Esfera Galáctica',
      iconKey: 'sun',
      mpCost: 35,
      minRange: 1,
      maxRange: 5,
      aoeShape: 'square',
      aoeRadius: 1,
      power: 28,
      type: 'aoe',
      isSupreme: true,
      castPose: 'cast',
      projectileId: 'galatica_suprema_esfera',
      description: 'Técnica suprema em área 3×3: colapsa uma galáxia espiral sobre os inimigos com impacto cósmico massivo.',
      quote: 'Contemplem o colapso absoluto... Esfera Galáctica!',
    },
  ];
}

export function createGalaxiaUnit(): Unit {
  return {
    id: 'ally_galaxia',
    templateId: 'galaxia',
    name: 'Galática',
    title: 'Guardiã do Salão Dourado',
    series: 'Sailor Moon',
    faction: 'ally',
    x: GALAXIA_SPAWN_TILE.x,
    y: GALAXIA_SPAWN_TILE.y,
    renderX: GALAXIA_SPAWN_TILE.x,
    renderY: GALAXIA_SPAWN_TILE.y,
    hp: 95,
    maxHp: 95,
    mp: 65,
    maxMp: 80,
    atk: 20,
    mag: 25,
    def: 12,
    res: 13,
    mov: 4,
    spd: 16,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'right',
    hitFlashTimer: 0,
    lore: 'Soberana do Salão Dourado e guardiã da Esfera Galáxia contra invasões dimensionais.',
    skills: createGalaxiaCosmicSkills(),
  };
}

export function createMegaTrixBoss(): Unit {
  return {
    id: 'boss_mega_trix',
    templateId: 'mega_trix',
    name: 'Mega Trix',
    title: 'Imperatriz da Fusão Sombria',
    series: 'Trix',
    faction: 'enemy',
    x: MEGA_TRIX_ENTRY_TILE.x,
    y: MEGA_TRIX_ENTRY_TILE.y,
    renderX: MEGA_TRIX_ENTRY_TILE.x,
    renderY: MEGA_TRIX_ENTRY_TILE.y,
    hp: 120,
    maxHp: 120,
    mp: 80,
    maxMp: 80,
    atk: 20,
    mag: 22,
    def: 12,
    res: 12,
    mov: 3,
    spd: 14,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'up',
    hitFlashTimer: 0,
    isBoss: true,
    lore: 'Fusão instável de Icy, Darcy e Stormy amplificada por fendas dimensionais.',
    skills: [
      {
        id: 'trix_cataclysm',
        name: 'Vórtice das Três',
        iconKey: 'storm',
        mpCost: 20,
        minRange: 1,
        maxRange: 4,
        power: 18,
        type: 'damage',
        isSupreme: false,
        projectileId: 'storm_bolt',
        description: 'Gelo, ilusão e tempestade fundidos em um único golpe.',
        quote: 'Este salão dourado cairá diante da nossa fusão!',
      },
    ],
  };
}

export function createPrologueBattleEnemies(): Unit[] {
  return [
    {
      id: 'enemy_icy',
      templateId: 'icy',
      name: 'Icy',
      title: 'Bruxa do Gelo Glacial',
      series: 'Trix',
      faction: 'enemy',
      x: 9,
      y: 8,
      renderX: 9,
      renderY: 8,
      hp: 36,
      maxHp: 36,
      mp: 40,
      maxMp: 80,
      atk: 12,
      mag: 16,
      def: 7,
      res: 10,
      mov: 3,
      spd: 12,
      hasMoved: false,
      hasActed: false,
      animState: 'idle',
      animTimer: 0,
      direction: 'left',
      hitFlashTimer: 0,
      isBoss: true,
      lore: 'Líder implacável das Trix e bruxa do gelo absoluto. Domina estilhaços glaciais, lanças de gelo, nevascas e o Zero Absoluto.',
      skills: [
        {
          id: 'icy_estilhaco_glacial',
          name: 'Estilhaço Glacial',
          iconKey: 'ice',
          mpCost: 15,
          minRange: 1,
          maxRange: 3,
          power: 11,
          type: 'damage',
          isSupreme: false,
          projectileId: 'icy_estilhaco_glacial',
          description: 'Dispara estilhaços de gelo cortantes com chance de Lentidão.',
          quote: 'Perfurem o alvo, Estilhaços Glaciais!',
          statusEffect: {
            id: 'frozen_slow',
            label: 'Congelado',
            kind: 'debuff',
            chance: 0.45,
            turns: 2,
            target: 'target',
          },
        },
        {
          id: 'icy_lancas_gelo',
          name: 'Lanças de Gelo',
          iconKey: 'ice',
          mpCost: 25,
          minRange: 1,
          maxRange: 2,
          power: 15,
          type: 'damage',
          isSupreme: false,
          projectileId: 'icy_lancas_gelo',
          description: 'Faz emergir grandes espinhos de gelo cristalino com chance de Congelar.',
          quote: 'Ergam-se do subsolo, Lanças de Gelo!',
          statusEffect: {
            id: 'frozen_slow',
            label: 'Congelado',
            kind: 'debuff',
            chance: 0.65,
            turns: 2,
            target: 'target',
          },
        },
        {
          id: 'icy_nevasca_cortante',
          name: 'Nevasca Cortante',
          iconKey: 'storm',
          mpCost: 35,
          minRange: 1,
          maxRange: 3,
          aoeRadius: 1,
          power: 17,
          type: 'aoe',
          isSupreme: false,
          projectileId: 'icy_nevasca_cortante',
          description: 'Invoca um redemoinho de nevasca com flocos cortantes em área 3x3.',
          quote: 'Engulam tudo, ventos da Nevasca Cortante!',
          statusEffect: {
            id: 'frozen_slow',
            label: 'Congelado',
            kind: 'debuff',
            chance: 0.55,
            turns: 2,
            target: 'target',
          },
        },
        {
          id: 'icy_zero_absoluto',
          name: 'Zero Absoluto',
          iconKey: 'ice',
          mpCost: 50,
          minRange: 1,
          maxRange: 4,
          power: 24,
          type: 'damage',
          isSupreme: true,
          projectileId: 'icy_zero_absoluto',
          description: 'Magia suprema que dispara um feixe glacial explosivo devastador.',
          quote: 'Congelem para sempre... Zero Absoluto!',
        },
      ],
    },
    {
      id: 'enemy_darcy',
      templateId: 'darcy',
      name: 'Darcy',
      title: 'Bruxa das Ilusões Sombrias',
      series: 'Trix',
      faction: 'enemy',
      x: 7,
      y: 7,
      renderX: 7,
      renderY: 7,
      hp: 34,
      maxHp: 34,
      mp: 40,
      maxMp: 80,
      atk: 10,
      mag: 15,
      def: 6,
      res: 10,
      mov: 3,
      spd: 13,
      hasMoved: false,
      hasActed: false,
      animState: 'idle',
      animTimer: 0,
      direction: 'left',
      hitFlashTimer: 0,
      lore: 'Mestre da escuridão e miragens psíquicas. Domina vórtices, lâminas ilusórias, névoa de pesadelos e o Eclipse das Trevas.',
      skills: [
        {
          id: 'darcy_vortice_sombrio',
          name: 'Vórtice Sombrio',
          iconKey: 'shadow',
          mpCost: 15,
          minRange: 1,
          maxRange: 3,
          power: 11,
          type: 'damage',
          isSupreme: false,
          projectileId: 'darcy_vortice_sombrio',
          description: 'Lança um vórtice roxo em espiral que pode reduzir a defesa.',
          quote: 'Renda-se ao meu Vórtice Sombrio!',
          statusEffect: {
            id: 'armor_break',
            label: 'Defesa Reduzida',
            kind: 'debuff',
            chance: 0.45,
            turns: 2,
            target: 'target',
          },
        },
        {
          id: 'darcy_laminas_ilusao',
          name: 'Lâminas de Ilusão',
          iconKey: 'slash',
          mpCost: 25,
          minRange: 1,
          maxRange: 2,
          power: 15,
          type: 'damage',
          isSupreme: false,
          projectileId: 'darcy_laminas_ilusao',
          description: 'Dispara lâminas cortantes roxas capazes de quebrar a defesa.',
          quote: 'Minhas Lâminas de Ilusão vão retalhar você!',
          statusEffect: {
            id: 'armor_break',
            label: 'Defesa Reduzida',
            kind: 'debuff',
            chance: 0.6,
            turns: 2,
            target: 'target',
          },
        },
        {
          id: 'darcy_nevoa_pesadelos',
          name: 'Névoa de Pesadelos',
          iconKey: 'shadow',
          mpCost: 35,
          minRange: 1,
          maxRange: 3,
          aoeRadius: 1,
          power: 17,
          type: 'aoe',
          isSupreme: false,
          projectileId: 'darcy_nevoa_pesadelos',
          description: 'Invoca fumaça roxa com olhos brilhantes em área 3x3.',
          quote: 'Afundem na Névoa de Pesadelos!',
        },
        {
          id: 'darcy_eclipse_trevas',
          name: 'Eclipse das Trevas',
          iconKey: 'moon',
          mpCost: 50,
          minRange: 1,
          maxRange: 4,
          power: 24,
          type: 'damage',
          isSupreme: true,
          projectileId: 'darcy_eclipse_trevas',
          description: 'Magia suprema que conjura uma esfera negra explosiva absoluta.',
          quote: 'Desapareça no vazio... Eclipse das Trevas!',
        },
      ],
    },
    {
      id: 'enemy_stormy',
      templateId: 'stormy',
      name: 'Stormy',
      title: 'Bruxa da Tempestade Elétrica',
      series: 'Trix',
      faction: 'enemy',
      x: 11,
      y: 7,
      renderX: 11,
      renderY: 7,
      hp: 36,
      maxHp: 36,
      mp: 40,
      maxMp: 80,
      atk: 13,
      mag: 15,
      def: 7,
      res: 8,
      mov: 3,
      spd: 14,
      hasMoved: false,
      hasActed: false,
      animState: 'idle',
      animTimer: 0,
      direction: 'left',
      hitFlashTimer: 0,
      lore: 'Tempestuosa e agressiva, avança rapidamente disparando relâmpagos de alta voltagem.',
      skills: [
        {
          id: 'stormy_descarga_eletrica',
          name: 'Descarga Elétrica',
          iconKey: 'storm',
          mpCost: 15,
          minRange: 1,
          maxRange: 3,
          power: 12,
          type: 'damage',
          isSupreme: false,
          projectileId: 'stormy_descarga_eletrica',
          description: 'Feixe elétrico magenta-roxo com chance de reduzir a defesa.',
          quote: 'Toma essa descarga elétrica!',
          statusEffect: {
            id: 'armor_break',
            label: 'Defesa Reduzida',
            kind: 'debuff',
            chance: 0.4,
            turns: 2,
            target: 'target',
          },
        },
        {
          id: 'stormy_tornado_raios',
          name: 'Tornado de Raios',
          iconKey: 'storm',
          mpCost: 25,
          minRange: 1,
          maxRange: 2,
          power: 16,
          type: 'damage',
          isSupreme: false,
          projectileId: 'stormy_tornado_raios',
          description: 'Tornado roxo tempestuoso que pode quebrar a defesa.',
          quote: 'Gire no meu Tornado de Raios!',
          statusEffect: {
            id: 'armor_break',
            label: 'Defesa Reduzida',
            kind: 'debuff',
            chance: 0.6,
            turns: 2,
            target: 'target',
          },
        },
        {
          id: 'stormy_nuvem_trovejante',
          name: 'Nuvem Trovejante',
          iconKey: 'storm',
          mpCost: 35,
          minRange: 1,
          maxRange: 3,
          power: 15,
          type: 'aoe',
          aoeRadius: 1,
          isSupreme: false,
          projectileId: 'stormy_nuvem_trovejante',
          description: 'Nuvem escura que descarrega raios no solo em área 3x3.',
          quote: 'Nuvem Trovejante, caia sobre elas!',
        },
        {
          id: 'stormy_furia_tempestade',
          name: 'Fúria da Tempestade',
          iconKey: 'storm',
          mpCost: 50,
          minRange: 1,
          maxRange: 4,
          power: 24,
          type: 'damage',
          isSupreme: true,
          projectileId: 'stormy_furia_tempestade',
          description: 'Magia suprema que libera um feixe tempestuoso gigante e explosivo.',
          quote: 'Sinta todo o poder... Fúria da Tempestade!',
        },
      ],
    },
  ];
}

export function createBerylUnit(): Unit {
  return {
    id: 'npc_beryl',
    templateId: 'beryl',
    name: 'Rainha Beryl',
    title: 'Soberana do Reino Sombrio',
    series: 'Sailor Moon',
    faction: 'enemy',
    x: BERYL_SPAWN_TILE.x,
    y: BERYL_SPAWN_TILE.y,
    renderX: BERYL_SPAWN_TILE.x,
    renderY: BERYL_SPAWN_TILE.y,
    hp: 90,
    maxHp: 90,
    mp: 80,
    maxMp: 80,
    atk: 15,
    mag: 22,
    def: 11,
    res: 15,
    mov: 3,
    spd: 14,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'down',
      hitFlashTimer: 0,
      isBoss: true,
      lore: 'Rainha das trevas derrotada pelas Sailor Senshi que forja uma aliança dimensional com as Trix.',
      skills: [
        {
          id: 'beryl_negaverse',
          name: 'Domínio Sombrio',
          iconKey: 'shadow',
          mpCost: 25,
          minRange: 1,
          maxRange: 4,
          power: 20,
          type: 'damage',
          isSupreme: false,
          projectileId: 'dark_illusion',
          description: 'Energia sombria concentrada do Reino Sombrio.',
          quote: 'Unamos nossas forças rumo à vitória!',
        },
      ],
  };
}

export const PROLOGUE_SCRIPT: PrologueBeat[] = [
  // === CENA 1: SALÃO DOURADO DA GALÁTICA ===
  {
    id: 't1_megatrix_1',
    triggerNumber: 1,
    sceneId: 'salao_dourado',
    speakerId: 'mega_trix',
    speakerName: 'Mega Trix',
    speakerTitle: 'Fusão Sombria',
    faction: 'enemy',
    portraitMood: 'neutral',
    text: 'Que fantástico, nunca ouvi falar de algo assim! O que será?',
    focusTile: { x: 9, y: 5 },
    zoom: 1.24,
    effect: 't1_megatrix_enter',
  },
  {
    id: 't1_galaxia_1',
    triggerNumber: 1,
    sceneId: 'salao_dourado',
    speakerId: 'galaxia',
    speakerName: 'Galática',
    speakerTitle: 'Guardiã do Salão Dourado',
    faction: 'ally',
    portraitMood: 'battle',
    reactionPortrait: {
      templateId: 'mega_trix',
      name: 'Mega Trix',
      mood: 'damage',
    },
    text: 'Quem são vocês?',
    focusTile: GALAXIA_SPAWN_TILE,
    zoom: 1.32,
    effect: 't1_galaxia_combat',
  },
  {
    id: 't1_megatrix_2',
    triggerNumber: 1,
    sceneId: 'salao_dourado',
    speakerId: 'mega_trix',
    speakerName: 'Mega Trix',
    speakerTitle: 'Fusão Sombria',
    faction: 'enemy',
    portraitMood: 'battle',
    text: 'Não queremos problemas, só ficamos curiosas!',
    focusTile: { x: 9, y: 5 },
    zoom: 1.26,
    effect: 'none',
  },
  {
    id: 't1_galaxia_2',
    triggerNumber: 1,
    sceneId: 'salao_dourado',
    speakerId: 'galaxia',
    speakerName: 'Galática',
    speakerTitle: 'Guardiã do Salão Dourado',
    faction: 'ally',
    portraitMood: 'battle',
    reactionPortrait: {
      templateId: 'mega_trix',
      name: 'Mega Trix',
      mood: 'damage',
    },
    text: 'Nunca vi um ser como vocês na minha galáxia. Mais uma vez: quem são vocês? À terceira eu destruo vocês!',
    focusTile: GALAXIA_SPAWN_TILE,
    zoom: 1.34,
    effect: 't1_galaxia_combat',
  },

  // === TRIGGER 2: AURA INTENSA + DESFUSÃO ===
  {
    id: 't2_unfusion_charge',
    triggerNumber: 2,
    sceneId: 'salao_dourado',
    speakerId: 'mega_trix',
    speakerName: 'Mega Trix',
    speakerTitle: 'Desfusão Sombria',
    faction: 'enemy',
    portraitMood: 'cutin',
    text: '',
    focusTile: { x: 9, y: 5 },
    zoom: 1.32,
    effect: 't2_unfusion_charge',
    autoAdvanceMs: 1150,
  },
  {
    id: 't2_icy_1',
    triggerNumber: 2,
    sceneId: 'salao_dourado',
    speakerId: 'icy',
    speakerName: 'Icy',
    speakerTitle: 'Irmãs Trix',
    faction: 'enemy',
    portraitMood: 'neutral',
    text: 'Eu sou a Icy e estas duas são as minhas irmãs, Darcy e Stormy.',
    focusTile: { x: 9, y: 5 },
    zoom: 1.26,
    effect: 't2_unfusion',
  },
  {
    id: 't2_galaxia_lore',
    triggerNumber: 2,
    sceneId: 'salao_dourado',
    speakerId: 'galaxia',
    speakerName: 'Galática',
    speakerTitle: 'Guardiã do Salão Dourado',
    faction: 'ally',
    portraitMood: 'neutral',
    text: 'Vocês querem saber da minha Esfera Galáxia? Certo! Eu fui designada a proteger e fazer com que o universo cante em sintonia com as estrelas, os planetas e os mundos que coexistem entre si. Nada existiria se não fosse o meu árduo trabalho! Depois que fui derrotada pelas Sailor Senshi, elas me fizeram ver que todas nós somos o equilíbrio deste universo!',
    focusTile: GALAXIA_SPAWN_TILE,
    zoom: 1.28,
    effect: 't2_galaxia_lower_guard',
  },
  {
    id: 't2_icy_bored',
    triggerNumber: 2,
    sceneId: 'salao_dourado',
    speakerId: 'icy',
    speakerName: 'Icy',
    speakerTitle: 'Irmãs Trix',
    faction: 'enemy',
    portraitMood: 'neutral',
    text: 'Chaaato! Me mostra o que essa coisa faz!',
    focusTile: { x: 9, y: 5 },
    zoom: 1.24,
    effect: 'none',
  },

  // === TRIGGER 3: FEITIÇO DA STORMY CONTRA A ESFERA GALÁXIA ===
  {
    id: 't3_stormy_cast',
    triggerNumber: 3,
    sceneId: 'salao_dourado',
    speakerId: 'stormy',
    speakerName: 'Stormy',
    speakerTitle: 'Feitiço',
    faction: 'enemy',
    portraitMood: 'battle',
    text: '',
    focusTile: { x: 9, y: 5 },
    zoom: 1.18,
    effect: 't3_stormy_spell',
    autoAdvanceMs: 1350,
  },

  // === PARTE B: BATALHA-TUTORIAL JOGÁVEL (GALÁTICA VS ICY, DARCY & STORMY) ===
  {
    id: 'tb_galaxia_fight',
    triggerNumber: 3,
    sceneId: 'salao_dourado',
    speakerId: 'galaxia',
    speakerName: 'Galática',
    speakerTitle: 'Guardiã do Salão Dourado',
    faction: 'ally',
    portraitMood: 'battle',
    text: 'Vocês não vão escapar depois de destruir o equilíbrio das dimensões!',
    focusTile: GALAXIA_SPAWN_TILE,
    zoom: 1.32,
    effect: 't1_galaxia_combat',
  },
  {
    id: 'tb_icy_fight',
    triggerNumber: 3,
    sceneId: 'salao_dourado',
    speakerId: 'icy',
    speakerName: 'Icy',
    speakerTitle: 'Irmãs Trix',
    faction: 'enemy',
    portraitMood: 'battle',
    text: 'Somos três contra uma! Vamos acabar com ela rápido!',
    focusTile: { x: 9, y: 5 },
    zoom: 1.24,
    effect: 'none',
    startTutorialBattleAfter: true,
  },

  // === PARTE C: TRIGGER 4 — EXPLOSÃO DIMENSIONAL ===
  {
    id: 't4_galaxia_hurt',
    triggerNumber: 4,
    sceneId: 'salao_dourado',
    speakerId: 'galaxia',
    speakerName: 'Galática',
    speakerTitle: 'Guardiã do Salão Dourado',
    faction: 'ally',
    portraitMood: 'damage',
    text: 'Não! O que você fez, garota? Não, o universo vai desabar!',
    focusTile: GALAXIA_SPAWN_TILE,
    zoom: 1.28,
    effect: 't4_sphere_explosion',
  },
  {
    id: 't4_icy_shock',
    triggerNumber: 4,
    sceneId: 'salao_dourado',
    speakerId: 'icy',
    speakerName: 'Icy',
    speakerTitle: 'Irmãs Trix',
    faction: 'enemy',
    portraitMood: 'damage',
    text: 'Stormy, o que você fez?!',
    focusTile: { x: 9, y: 5 },
    zoom: 1.24,
    effect: 'none',
  },
  {
    id: 't4_stormy_reply',
    triggerNumber: 4,
    sceneId: 'salao_dourado',
    speakerId: 'stormy',
    speakerName: 'Stormy',
    speakerTitle: 'Irmãs Trix',
    faction: 'enemy',
    portraitMood: 'neutral',
    text: 'Estava aborrecida de tanta fala!',
    focusTile: { x: 10, y: 6 },
    zoom: 1.24,
    effect: 'none',
  },
  {
    id: 't4_darcy_reply',
    triggerNumber: 4,
    sceneId: 'salao_dourado',
    speakerId: 'darcy',
    speakerName: 'Darcy',
    speakerTitle: 'Irmãs Trix',
    faction: 'enemy',
    portraitMood: 'neutral',
    text: 'Até que é divertido ver tanto caos!',
    focusTile: { x: 8, y: 6 },
    zoom: 1.24,
    effect: 'none',
  },

  // === TRIGGER 5: FUGA PARA O CASTELO DA RAINHA BERYL ===
  {
    id: 't5_escape',
    triggerNumber: 5,
    sceneId: 'salao_dourado',
    speakerId: 'icy',
    speakerName: 'Icy',
    speakerTitle: 'Fuga Dimensional',
    faction: 'enemy',
    text: '',
    focusTile: { x: 9, y: 8 },
    zoom: 1.15,
    effect: 't5_trix_flee',
    autoAdvanceMs: 1450,
  },

  // === CENA 2: CASTELO SOMBRIO DA RAINHA BERYL ===
  {
    id: 't6_beryl_welcome',
    triggerNumber: 6,
    sceneId: 'castelo_beryl',
    speakerId: 'beryl',
    speakerName: 'Mulher Misteriosa',
    speakerTitle: 'Castelo Sombrio',
    faction: 'enemy',
    portraitMood: 'neutral',
    text: 'Venham! Sejam bem-vindas ao meu castelo. Vocês acabaram de me dar uma oportunidade de derrotar aquelas Sailor Senshi.',
    focusTile: BERYL_SPAWN_TILE,
    zoom: 1.28,
    effect: 't6_beryl_arrive',
  },
  {
    id: 't7_beryl_plan',
    triggerNumber: 7,
    sceneId: 'castelo_beryl',
    speakerId: 'beryl',
    speakerName: 'Rainha Beryl',
    speakerTitle: 'Rainha do Reino Sombrio',
    faction: 'enemy',
    portraitMood: 'battle',
    text: 'Vejo que vocês foram derrotadas por umas tais de Winx? Eu fui derrotada pelas Sailor Senshi, mas agora vocês me deram a oportunidade de recomeçar. Mas para isso, vamos ter de colaborar nossas forças. Vamos para uma dimensão na qual nada disso aconteceu antes; com a sabedoria que temos hoje, vamos derrotar todas num instante!',
    focusTile: MAGIC_ORB_TILE,
    zoom: 1.32,
    effect: 't7_orb_vision',
  },
  {
    id: 't8_icy_agree',
    triggerNumber: 8,
    sceneId: 'castelo_beryl',
    speakerId: 'icy',
    speakerName: 'Icy',
    speakerTitle: 'Irmãs Trix',
    faction: 'enemy',
    portraitMood: 'neutral',
    reactionPortrait: {
      templateId: 'beryl',
      name: 'Rainha Beryl',
      mood: 'damage',
    },
    text: 'Achei uma boa ideia!',
    focusTile: OPPORTUNITY_PORTAL_TILE,
    zoom: 1.24,
    effect: 't8_opportunity_portal',
  },
  {
    id: 't8_beryl_portal',
    triggerNumber: 8,
    sceneId: 'castelo_beryl',
    speakerId: 'beryl',
    speakerName: 'Rainha Beryl',
    speakerTitle: 'Rainha do Reino Sombrio',
    faction: 'enemy',
    portraitMood: 'cutin',
    text: 'Então vamos entrar nesse portal, que é a nossa saída da derrota para a vitória!',
    focusTile: BERYL_SPAWN_TILE,
    zoom: 1.26,
    effect: 't8_beryl_triumphant',
  },

  // === TRIGGER 9: TRANSIÇÃO FINAL DO PRÓLOGO ===
  {
    id: 't9_final',
    triggerNumber: 9,
    sceneId: 'castelo_beryl',
    speakerId: 'beryl',
    speakerName: 'Beryl',
    speakerTitle: 'Transição Final',
    faction: 'enemy',
    text: '',
    focusTile: OPPORTUNITY_PORTAL_TILE,
    zoom: 1.18,
    effect: 't9_final_flash',
    autoAdvanceMs: 2100,
  },
];

export function createBunnyCivilUnit(x = BUNNY_BED_TILE.x, y = BUNNY_BED_TILE.y): Unit {
  return {
    id: 'ally_bunny_civil',
    templateId: 'bunny_civil',
    name: 'Bunny Tsukino',
    title: 'Estudante Atrasada',
    series: 'Sailor Moon',
    faction: 'ally',
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 60,
    maxHp: 60,
    mp: 30,
    maxMp: 30,
    atk: 8,
    mag: 10,
    def: 6,
    res: 6,
    mov: 5,
    spd: 14,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'down',
    hitFlashTimer: 0,
    lore: 'Usagi "Bunny" Tsukino em sua rotina matinal agitada antes de encontrar seu destino estelar.',
    skills: [],
  };
}

export function createLunaUnit(x = LUNA_QUARTO_TILE.x, y = LUNA_QUARTO_TILE.y): Unit {
  return {
    id: 'npc_luna',
    templateId: 'luna',
    name: 'Luna',
    title: 'Gata Conselheira',
    series: 'Sailor Moon',
    faction: 'ally',
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 40,
    maxHp: 40,
    mp: 20,
    maxMp: 20,
    atk: 5,
    mag: 12,
    def: 5,
    res: 8,
    mov: 5,
    spd: 16,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'left',
    hitFlashTimer: 0,
    lore: 'Gata negra misteriosa com dois curativos na testa tentando manter Bunny nos horários.',
    skills: [],
  };
}

export function createIkukoUnit(x = IKUKO_STOVE_TILE.x, y = IKUKO_STOVE_TILE.y): Unit {
  return {
    id: 'npc_ikuko',
    templateId: 'ikuko',
    name: 'Ikuko Tsukino',
    title: 'Mãe da Bunny',
    series: 'Sailor Moon',
    faction: 'ally',
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 50,
    maxHp: 50,
    mp: 10,
    maxMp: 10,
    atk: 9,
    mag: 6,
    def: 7,
    res: 7,
    mov: 3,
    spd: 10,
    hasMoved: false,
    hasActed: false,
    animState: 'cook',
    animTimer: 0,
    direction: 'right',
    hitFlashTimer: 0,
    lore: 'Mãe carinhosa e enérgica da Bunny que prepara o café da manhã todos os dias na cozinha.',
    skills: [],
  };
}

export function createStellaCivilUnit(x = 5, y = 8): Unit {
  return {
    id: 'ally_stella_civil',
    templateId: 'stella_civil',
    name: 'Stella',
    title: 'Princesa de Solária',
    series: 'Winx',
    faction: 'ally',
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 65,
    maxHp: 65,
    mp: 40,
    maxMp: 40,
    atk: 9,
    mag: 14,
    def: 6,
    res: 8,
    mov: 5,
    spd: 13,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'left',
    hitFlashTimer: 0,
    lore: 'Princesa de Solária que caiu de um portal dimensional dourado diretamente sobre a Bunny em Tóquio.',
    skills: [],
  };
}

export function createSailorMoonClassicSkills(): Unit['skills'] {
  return [
    {
      id: 'sailormoon_tiara',
      name: 'Tiara Lunar: Ação!',
      iconKey: 'moon',
      mpCost: 15,
      minRange: 1,
      maxRange: 4,
      power: 24,
      hybridScale: true,
      knockbackTiles: 1,
      stunChance: 0.4,
      type: 'damage',
      isSupreme: false,
      projectileId: 'sailormoon_tiara',
      castPose: 'cast',
      description: 'Projétil lunar cortante: empurra 1 casa com 40% de chance de Atordoamento.',
      quote: 'Tiara Lunar, Ação!',
    },
    {
      id: 'sailormoon_supersonic',
      name: 'Onda Sônica de Choro',
      iconKey: 'moon',
      mpCost: 20,
      minRange: 0,
      maxRange: 0,
      aoeShape: 'square',
      aoeRadius: 1,
      power: 18,
      type: 'aoe',
      isSupreme: false,
      projectileId: 'sailormoon_supersonic',
      castPose: 'cast',
      description: 'Onda sonora concêntrica 3x3 ao redor da Sailor Moon com 65% de chance de Atordoamento.',
      quote: 'UAAAAAH! Parem com isso!',
      stunChance: 0.65,
    },
    {
      id: 'sailormoon_cura_lunar',
      name: 'Luz Restauradora da Lua',
      iconKey: 'heal',
      mpCost: 25,
      minRange: 0,
      maxRange: 3,
      power: 30,
      type: 'heal',
      isSupreme: false,
      cleanseDebuffs: true,
      projectileId: 'sailormoon_cura_lunar',
      castPose: 'shield',
      description: 'Cura HP de uma aliada e purifica todos os status negativos (Cegueira, Paralisia e Atordoamento).',
      quote: 'Luz da Lua, cure e purifique!',
    },
    {
      id: 'sailormoon_suprema_prisma',
      name: 'Pelo Poder do Prisma Lunar!',
      iconKey: 'star',
      mpCost: 35,
      minRange: 1,
      maxRange: 3,
      aoeShape: 'square',
      aoeRadius: 1,
      power: 44,
      type: 'aoe',
      isSupreme: true,
      projectileId: 'sailormoon_suprema_prisma',
      castPose: 'cast',
      description: 'Suprema em área 3x3: explosão prismática massiva de luz lunar.',
      quote: 'Pelo Poder do Prisma Lunar! Em nome da Lua, vou castigar-te!',
    },
  ];
}

export function createSailorMoonUnit(x = 2, y = 3): Unit {
  return {
    id: 'ally_sailor_moon',
    templateId: 'sailor_moon',
    name: 'Sailor Moon',
    title: 'Guerreira da Lua',
    series: 'Sailor Moon',
    faction: 'ally',
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 95,
    maxHp: 95,
    mp: 60,
    maxMp: 80,
    atk: 15,
    mag: 22,
    def: 10,
    res: 12,
    mov: 4,
    spd: 14,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'right',
    hitFlashTimer: 0,
    lore: 'Bunny Tsukino transformada pelo Poder do Prisma Lunar para proteger Tóquio das sombras dimensionais.',
    skills: createSailorMoonClassicSkills(),
  };
}

export function createStellaSolarSkills(): Unit['skills'] {
  return [
    {
      id: 'stella_flash_solar',
      name: 'Flash Solar',
      iconKey: 'sun',
      mpCost: 15,
      minRange: 1,
      maxRange: 3,
      power: 20,
      type: 'damage',
      isSupreme: false,
      projectileId: 'stella_flash_solar',
      castPose: 'cast',
      description: 'Clarão dourado intenso que causa dano de Luz e aplica Cegueira (-30% Acerto, 2t).',
      quote: 'Flash Solar!',
      statusEffect: {
        id: 'blind',
        label: 'Cegueira (-30% Acerto)',
        kind: 'debuff',
        chance: 1,
        turns: 2,
        target: 'target',
      },
    },
    {
      id: 'stella_raio_solaria',
      name: 'Raio de Solária',
      iconKey: 'sun',
      mpCost: 20,
      minRange: 1,
      maxRange: 4,
      power: 28,
      type: 'damage',
      isSupreme: false,
      projectileId: 'stella_raio_solaria',
      castPose: 'cast',
      description: 'Feixe solar dourado direcional concentrado de Luz de Solária.',
      quote: 'Raio de Solária!',
    },
    {
      id: 'stella_chuva_estrelas',
      name: 'Chuva de Estrelas',
      iconKey: 'star',
      mpCost: 25,
      minRange: 1,
      maxRange: 3,
      aoeShape: 'square',
      aoeRadius: 1,
      power: 26,
      type: 'aoe',
      isSupreme: false,
      projectileId: 'stella_chuva_estrelas',
      castPose: 'cast',
      description: 'Chuva descendente de estrelas solares em área 3x3.',
      quote: 'Chuva de Estrelas!',
    },
    {
      id: 'stella_explosao_solar',
      name: 'Explosão Solar',
      iconKey: 'flame',
      mpCost: 35,
      minRange: 1,
      maxRange: 3,
      aoeShape: 'square',
      aoeRadius: 1,
      power: 42,
      type: 'aoe',
      isSupreme: true,
      projectileId: 'stella_explosao_solar',
      castPose: 'cast',
      description: 'Suprema em área 3x3: explosão massiva de energia solar pura de Solária.',
      quote: 'Explosão Solar! Sinta todo o brilho do Sol!',
    },
  ];
}

export function createFairyStellaUnit(x = 2, y = 1): Unit {
  return {
    id: 'ally_stella_winx',
    templateId: 'stella_winx',
    name: 'Stella',
    title: 'Fada de Solária',
    series: 'Winx',
    faction: 'ally',
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 88,
    maxHp: 88,
    mp: 65,
    maxMp: 85,
    atk: 14,
    mag: 23,
    def: 9,
    res: 13,
    mov: 4,
    spd: 15,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'right',
    hitFlashTimer: 0,
    lore: 'Princesa de Solária empunhando o Cetro do Sol após sua transformação Magic Winx.',
    skills: createStellaSolarSkills(),
  };
}

export function createShadowFiendUnit(idx: number, x: number, y: number): Unit {
  return {
    id: `enemy_shadow_${idx}`,
    templateId: 'shadow_fiend',
    name: `Demônio das Sombras ${idx}`,
    title: 'Criatura Dimensional',
    series: 'Sombra',
    faction: 'enemy',
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 62,
    maxHp: 62,
    mp: 30,
    maxMp: 40,
    atk: 14,
    mag: 15,
    def: 7,
    res: 7,
    mov: 3,
    spd: 11,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'left',
    hitFlashTimer: 0,
    lore: 'Criatura nascida da fenda dimensional que persegue o poder do portal de Solária.',
    skills: [
      {
        id: 'shadow_dark_orb',
        name: 'Orbe Sombrio',
        iconKey: 'shadow',
        mpCost: 15,
        minRange: 1,
        maxRange: 3,
        power: 18,
        type: 'damage',
        isSupreme: false,
        projectileId: 'shadow_dark_orb',
        description: 'Esfera de energia roxa sombria.',
        quote: 'Grrr… entregue a luz!',
      },
    ],
  };
}

export const PLAZA_BATTLE_MAP: MapConfig = {
  id: 'praca_comercial_battle',
  name: 'Praça Comercial Lateral',
  subtitle: 'Arena de Treino',
  cols: 10,
  rows: 6,
  terrain: Array.from({ length: 6 }, () =>
    Array.from({ length: 10 }, () => 'floor' as const)
  ),
};

export const PLAZA_EXPLORE_MAP: MapConfig = {
  id: 'praca_comercial',
  name: 'Praça Comercial Lateral',
  subtitle: 'Capítulo 1 · Cena 2D · Treino Opcional',
  cols: 19,
  rows: 11,
  terrain: Array.from({ length: 11 }, () =>
    Array.from({ length: 19 }, () => 'floor' as TerrainType)
  ),
};

export const SCHOOL_GATE_MAP: MapConfig = {
  id: 'portao_escola_juuban',
  name: 'Portão da Escola Juuban',
  subtitle: 'Capítulo 1 · Cena 2E · Chegada à Escola',
  cols: 19,
  rows: 11,
  terrain: Array.from({ length: 11 }, () =>
    Array.from({ length: 19 }, () => 'floor' as TerrainType)
  ),
};

export const CLASSROOM_3A_MAP: MapConfig = {
  id: 'sala_aula_juuban',
  name: 'Sala de Aula — Escola Juuban',
  subtitle: 'Capítulo 1 · Cena 3A · Aula da Professora Haruna',
  cols: 19,
  rows: 11,
  terrain: Array.from({ length: 11 }, () =>
    Array.from({ length: 19 }, () => 'floor' as TerrainType)
  ),
};

// ============================================================================
// CAPÍTULO 2 — Cena 4A: Plataforma Tecnológica de Zênite
// ============================================================================

export const ZENITH_PLATFORM_MAP: MapConfig = {
  id: 'plataforma_zenite',
  name: 'Plataforma Tecnológica de Zênite',
  subtitle: 'Capítulo 2 · Cena 4A · Lógica e Cristal',
  cols: 19,
  rows: 11,
  terrain: Array.from({ length: 11 }, () =>
    Array.from({ length: 19 }, () => 'floor' as TerrainType)
  ),
};

export const ZENITH_BATTLE_MAP: MapConfig = {
  id: 'plataforma_zenite_battle',
  name: 'Plataforma Tecnológica de Zênite',
  subtitle: 'Capítulo 2 · Batalha Tática 2.5D',
  cols: 10,
  rows: 6,
  terrain: Array.from({ length: 6 }, (_, y) =>
    Array.from({ length: 10 }, (_, x) =>
      (x === 4 || x === 5) && (y === 2 || y === 3)
        ? ('star_rune' as const)
        : ('floor' as const)
    )
  ),
};

// ============================================================================
// CAPÍTULO 3 — Parte 1: Escola Juuban (Hall, Corredor, Pátio e Telhado 10x6)
// ============================================================================

export const HALL_TERREO_MAP: MapConfig = {
  id: 'escola_hall_terreo',
  name: 'Hall Térreo — Escola Juuban',
  subtitle: 'Capítulo 3 · Almoço Interdimensional',
  cols: 19,
  rows: 11,
  terrain: Array.from({ length: 11 }, () =>
    Array.from({ length: 19 }, () => 'floor' as TerrainType)
  ),
};

export const CORREDOR_SUPERIOR_MAP: MapConfig = {
  id: 'escola_corredor_superior',
  name: 'Corredor Superior — Escola Juuban',
  subtitle: 'Capítulo 3 · Escola Juuban',
  cols: 19,
  rows: 11,
  terrain: Array.from({ length: 11 }, () =>
    Array.from({ length: 19 }, () => 'floor' as TerrainType)
  ),
};

export const PATIO_INTERNO_MAP: MapConfig = {
  id: 'escola_patio_interno',
  name: 'Pátio Interno — Escola Juuban',
  subtitle: 'Capítulo 3 · Jardim da Escola',
  cols: 19,
  rows: 11,
  terrain: Array.from({ length: 11 }, () =>
    Array.from({ length: 19 }, () => 'floor' as TerrainType)
  ),
};

export const JUUBAN_TELHADO_MAP: MapConfig = {
  id: 'escola_telhado_battle',
  name: 'Telhado da Escola Juuban',
  subtitle: 'Capítulo 3 · Arena Tática 10×6',
  cols: 10,
  rows: 6,
  terrain: Array.from({ length: 6 }, (_, y) =>
    Array.from({ length: 10 }, (_, x) =>
      (x === 4 || x === 5) && (y === 2 || y === 3)
        ? ('void_rift' as const)
        : ('floor' as const)
    )
  ),
};

export function createAmiCivilUnit(x = 3, y = 4): Unit {
  return {
    id: 'ally_ami_civil',
    templateId: 'ami_civil',
    name: 'Ami Mizuno',
    title: 'Estudante Genial · Tóquio',
    series: 'Sailor Moon',
    faction: 'ally',
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 90,
    maxHp: 90,
    mp: 70,
    maxMp: 85,
    atk: 12,
    mag: 22,
    def: 10,
    res: 14,
    mov: 4,
    spd: 14,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'right',
    hitFlashTimer: 0,
    level: 1,
    xp: 0,
    lore: 'Brilhante estudante puxada por uma fenda luminosa azul enquanto ia ao curso preparatório em Tóquio.',
    skills: [],
  };
}

export function createSailorMercuryUnit(x = 2, y = 3): Unit {
  return {
    id: 'ally_sailor_mercury',
    templateId: 'sailor_mercury',
    name: 'Sailor Mercury',
    title: 'Guerreira da Água e Lógica',
    series: 'Sailor Moon',
    faction: 'ally',
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 90,
    maxHp: 90,
    mp: 70,
    maxMp: 70,
    atk: 10,
    mag: 18,
    def: 9,
    res: 16,
    mov: 4,
    spd: 16,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'right',
    hitFlashTimer: 0,
    level: 1,
    xp: 0,
    lore: 'Ami Mizuno desperta pelo símbolo de Mercúrio para proteger aliados com neblina tática, empurrões aquáticos e fulgores congelantes.',
    skills: [
      {
        id: 'mercury_bolhas_sabao',
        name: 'Bolhas de Sabão',
        iconKey: 'ice',
        mpCost: 15,
        minRange: 1,
        maxRange: 3,
        aoeRadius: 1,
        aoeShape: 'square',
        power: 12,
        type: 'aoe',
        isSupreme: false,
        projectileId: 'mercury_bolhas_sabao',
        castPose: 'cast',
        description: 'Área 3x3: dano mágico leve e reduz ataque/precisão dos inimigos por 2 turnos.',
        quote: 'Bolhas de Sabão… congelar os sensores!',
        statusEffect: {
          id: 'bubble_mist',
          label: 'Neblina (ATQ/Prec↓)',
          kind: 'debuff',
          chance: 1,
          turns: 2,
          target: 'target',
        },
      },
      {
        id: 'mercury_ilusao_aquatica',
        name: 'Ilusão Aquática',
        iconKey: 'ice',
        mpCost: 20,
        minRange: 1,
        maxRange: 3,
        power: 22,
        type: 'damage',
        isSupreme: false,
        projectileId: 'mercury_ilusao_aquatica',
        knockbackTiles: 1,
        castPose: 'cast',
        description: 'Alvo único: bom dano mágico e empurra o inimigo 1 casa para trás se estiver livre.',
        quote: 'Ilusão Aquática, afaste o alvo!',
      },
      {
        id: 'mercury_barreira_agua',
        name: 'Barreira de Água',
        iconKey: 'shield',
        mpCost: 20,
        minRange: 0,
        maxRange: 2,
        power: 0,
        flatHeal: 20,
        type: 'heal',
        isSupreme: false,
        projectileId: 'mercury_barreira_agua',
        castPose: 'shield',
        description: 'Si mesma ou aliada (0-2 casas): restaura +20 HP e aumenta DEF/RES por 2 turnos.',
        quote: 'Água cristalina, forme um escudo!',
        statusEffect: {
          id: 'water_barrier',
          label: 'Barreira de Água (DEF/RES↑)',
          kind: 'buff',
          chance: 1,
          turns: 2,
          target: 'target',
        },
      },
      {
        id: 'mercury_fulgor_aquatico',
        name: 'Fulgor Aquático',
        iconKey: 'ice',
        mpCost: 35,
        minRange: 1,
        maxRange: 3,
        aoeShape: 'line',
        aoeLength: 3,
        power: 32,
        type: 'aoe',
        isSupreme: false,
        projectileId: 'mercury_fulgor_aquatico',
        castPose: 'dash',
        description: 'Linha reta de 3 casas: alto dano mágico congelante nos inimigos alinhados.',
        quote: 'Fulgor Aquático de Mercúrio!',
        statusEffect: {
          id: 'frozen_slow',
          label: 'Congelado (VEL↓)',
          kind: 'debuff',
          chance: 1,
          turns: 2,
          target: 'target',
        },
      },
    ],
  };
}

export function createTecnaCivilUnit(x = 0, y = 0): Unit {
  return {
    id: 'ally_tecna_civil',
    templateId: 'tecna_civil',
    name: 'Tecna (Civil)',
    title: 'Fada da Tecnologia · Zênite',
    series: 'Winx',
    faction: 'ally',
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 95,
    maxHp: 95,
    mp: 65,
    maxMp: 65,
    atk: 10,
    mag: 18,
    def: 10,
    res: 14,
    mov: 5,
    spd: 15,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'left',
    hitFlashTimer: 0,
    level: 1,
    xp: 0,
    lore: 'Estudante brilhante e fada da tecnologia de Zênite. Em sua forma civil carrega seu PDA holográfico para rastrear anomalias e decodificar fendas dimensionais.',
    skills: [],
  };
}

export function createMakotoCivilUnit(x = 0, y = 0): Unit {
  return {
    id: 'ally_makoto_civil',
    templateId: 'makoto_civil',
    name: 'Makoto Kino (Civil)',
    title: 'Estudante Transferida · Escola Juuban',
    series: 'Sailor Moon',
    faction: 'ally',
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 112,
    maxHp: 112,
    mp: 48,
    maxMp: 48,
    atk: 17,
    mag: 14,
    def: 14,
    res: 11,
    mov: 5,
    spd: 12,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'down',
    hitFlashTimer: 0,
    level: 1,
    xp: 0,
    lore: 'Estudante recém-chegada à Escola Juuban conhecida pela força impressionante, gentil coração e bentôs caseiros irresistíveis. Carrega sua Caneta de Transformação de Júpiter.',
    skills: [],
  };
}

export const CENTRO_TOQUIO_MAP: MapConfig = {
  id: 'centro_toquio',
  name: 'Centro Comercial de Tóquio',
  subtitle: 'Cap. 3 · Caminho para o Salão Crown',
  cols: 19,
  rows: 11,
  terrain: Array.from({ length: 11 }, () =>
    Array.from({ length: 19 }, () => 'floor' as TerrainType)
  ),
};

export const SALAO_CROWN_MAP: MapConfig = {
  id: 'salao_crown',
  name: 'Salão de Jogos Crown',
  subtitle: 'Cap. 3 · Ponto de Encontro em Tóquio',
  cols: 19,
  rows: 11,
  terrain: Array.from({ length: 11 }, () =>
    Array.from({ length: 19 }, () => 'floor' as TerrainType)
  ),
};

export const BASE_SECRETA_MAP: MapConfig = {
  id: 'base_secreta',
  name: 'Base Secreta Subterrânea',
  subtitle: 'Cap. 3 · Central de Comando das Senshi',
  cols: 19,
  rows: 11,
  terrain: Array.from({ length: 11 }, () =>
    Array.from({ length: 19 }, () => 'floor' as TerrainType)
  ),
};

export function createMamoruCivilUnit(x = 0, y = 0): Unit {
  return {
    id: 'npc_mamoru_civil',
    templateId: 'mamoru_civil',
    name: 'Mamoru Chiba',
    title: 'Atendente · Salão de Jogos Crown',
    series: 'Sailor Moon',
    faction: 'ally',
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 110,
    maxHp: 110,
    mp: 40,
    maxMp: 40,
    atk: 16,
    mag: 10,
    def: 12,
    res: 10,
    mov: 4,
    spd: 14,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'left',
    hitFlashTimer: 0,
    level: 1,
    xp: 0,
    lore: 'Estudante universitário reservado e gentil que ajuda no balcão dourado do Salão de Jogos Crown. Adora provocar Bunny sobre as notas da escola, mas guarda um olhar misterioso.',
    skills: [],
  };
}

export function createSailorJupiterUnit(x = 2, y = 4): Unit {
  return {
    id: 'ally_sailor_jupiter',
    templateId: 'sailor_jupiter',
    name: 'Sailor Júpiter',
    title: 'Guerreira do Trovão e Coragem',
    series: 'Sailor Moon',
    faction: 'ally',
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 120,
    maxHp: 120,
    mp: 60,
    maxMp: 60,
    atk: 20,
    mag: 18,
    def: 14,
    res: 11,
    mov: 4,
    spd: 14,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'right',
    hitFlashTimer: 0,
    level: 1,
    xp: 0,
    basicAttackName: 'Golpe de Judô',
    basicAttackCritBonusPct: 15,
    lore: 'A poderosa guerreira do trovão que combina força física de artes marciais com descargas elétricas fulminantes e pétalas de rosa.',
    skills: [
      {
        id: 'jupiter_ciclone_petalas',
        name: 'Ciclone de Pétalas de Rosa',
        iconKey: 'storm',
        mpCost: 15,
        minRange: 1,
        maxRange: 1,
        aoeShape: 'cone',
        aoeRadius: 1,
        power: 12,
        type: 'aoe',
        isSupreme: false,
        projectileId: 'jupiter_ciclone_petalas',
        castPose: 'cast',
        description: 'Cone frontal (3 casas): dano mágico leve e aplica Cegueira (-30% Acerto, 2t).',
        quote: 'Ciclone de Pétalas de Rosa!',
        statusEffect: {
          id: 'blind',
          label: 'Cegueira (-30% Acerto)',
          kind: 'debuff',
          chance: 1,
          turns: 2,
          target: 'target',
        },
      },
      {
        id: 'jupiter_carga_estatica',
        name: 'Carga Estática',
        iconKey: 'storm',
        mpCost: 20,
        minRange: 0,
        maxRange: 0,
        power: 0,
        flatHeal: 0,
        isSelfBuff: true,
        type: 'heal',
        isSupreme: false,
        projectileId: 'jupiter_carga_estatica',
        castPose: 'shield',
        description: 'Buff próprio (sem barreira): Sobrecarregada (+35% ATQ/MAG no próximo golpe e +1 MOV, 2t).',
        quote: 'Energia ao máximo! Carga Estática!',
        statusEffect: {
          id: 'overcharged',
          label: 'Sobrecarregada (+35% / +1 MOV)',
          kind: 'buff',
          chance: 1,
          turns: 2,
          target: 'self',
        },
      },
      {
        id: 'jupiter_punho_relampago',
        name: 'Punho Relâmpago',
        iconKey: 'slash',
        mpCost: 25,
        minRange: 1,
        maxRange: 1,
        power: 14,
        hybridScale: true,
        knockbackTiles: 2,
        type: 'damage',
        isSupreme: false,
        projectileId: 'jupiter_punho_relampago',
        castPose: 'melee',
        description: 'Corpo a corpo híbrido (ATQ+MAG): empurra 2 casas e 70% de chance de Paralisia.',
        quote: 'Sinta meu Punho Relâmpago!',
        statusEffect: {
          id: 'paralyzed',
          label: 'Paralisia (Perde Turno)',
          kind: 'debuff',
          chance: 0.7,
          turns: 1,
          target: 'target',
        },
      },
      {
        id: 'jupiter_trovao_supremo',
        name: 'Trovão de Júpiter (Supreme Thunder)',
        iconKey: 'storm',
        mpCost: 35,
        minRange: 1,
        maxRange: 3,
        aoeShape: 'cross',
        aoeRadius: 1,
        power: 32,
        type: 'aoe',
        isSupreme: true,
        projectileId: 'jupiter_trovao_supremo',
        castPose: 'cast',
        description: 'Suprema em cruz (+, 5 casas): dano elétrico massivo com 50% de chance de Paralisia.',
        quote: 'Trovão de Júpiter... Supreme Thunder!',
        statusEffect: {
          id: 'paralyzed',
          label: 'Paralisia (Perde Turno)',
          kind: 'debuff',
          chance: 0.5,
          turns: 1,
          target: 'target',
        },
      },
    ],
  };
}

export function createTecnaWinxUnit(x = 2, y = 1): Unit {
  return {
    id: 'ally_tecna_winx',
    templateId: 'tecna_winx',
    name: 'Tecna',
    title: 'Fada da Tecnologia · Zênite',
    series: 'Winx',
    faction: 'ally',
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 95,
    maxHp: 95,
    mp: 65,
    maxMp: 65,
    atk: 12,
    mag: 20,
    def: 11,
    res: 15,
    mov: 5,
    spd: 15,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'right',
    hitFlashTimer: 0,
    level: 1,
    xp: 0,
    lore: 'Fada de Zênite especialista em lógica, feixes de precisão absoluta, firewalls hexagonais e tempestades de dados.',
    skills: [
      {
        id: 'tecna_raio_tecnologico',
        name: 'Raio Tecnológico',
        iconKey: 'storm',
        mpCost: 15,
        minRange: 2,
        maxRange: 4,
        power: 18,
        type: 'damage',
        isSupreme: false,
        projectileId: 'tecna_raio_tecnologico',
        guaranteedHit: true,
        castPose: 'cast',
        description: 'Alvo único (2-4 casas): feixe laser verde preciso com 100% de acerto.',
        quote: 'Alvo travado. Raio Tecnológico!',
      },
      {
        id: 'tecna_firewall_digital',
        name: 'Firewall Hexagonal',
        iconKey: 'shield',
        mpCost: 20,
        minRange: 0,
        maxRange: 0,
        aoeRadius: 1,
        aoeTargetAllies: true,
        power: 0,
        flatHeal: 0,
        type: 'heal',
        isSupreme: false,
        projectileId: 'tecna_firewall_digital',
        castPose: 'shield',
        description: 'Si mesma e aliadas adjacentes: reduz o dano recebido em 30% por 2 turnos.',
        quote: 'Ativando Firewall Hexagonal!',
        statusEffect: {
          id: 'firewall_hex',
          label: 'Firewall (-30% Dano)',
          kind: 'buff',
          chance: 1,
          turns: 2,
          target: 'target',
        },
      },
      {
        id: 'tecna_sobrecarga_sistema',
        name: 'Sobrecarga de Sistema',
        iconKey: 'storm',
        mpCost: 25,
        minRange: 1,
        maxRange: 3,
        power: 26,
        type: 'damage',
        isSupreme: false,
        projectileId: 'tecna_sobrecarga_sistema',
        castPose: 'cast',
        description: 'Alvo único (1-3 casas): dano elétrico alto e reduz DEF/VEL por 2 turnos.',
        quote: 'Injetando Sobrecarga de Sistema!',
        statusEffect: {
          id: 'system_overload',
          label: 'Sobrecarga (DEF/VEL↓)',
          kind: 'debuff',
          chance: 1,
          turns: 2,
          target: 'target',
        },
      },
      {
        id: 'tecna_tempestade_dados',
        name: 'Tempestade de Dados',
        iconKey: 'storm',
        mpCost: 35,
        minRange: 2,
        maxRange: 3,
        aoeShape: 'cross',
        aoeRadius: 1,
        power: 34,
        ignoreResPct: 0.5,
        type: 'aoe',
        isSupreme: false,
        projectileId: 'tecna_tempestade_dados',
        castPose: 'dash',
        description: 'Cruz de 5 casas (+) (2-3 casas): dano massivo que ignora 50% da RES do alvo.',
        quote: 'Executando Tempestade de Dados!',
      },
    ],
  };
}

export function createZenithDroneUnit(idx: number, x: number, y: number): Unit {
  return {
    id: `enemy_zenith_drone_${idx}`,
    templateId: 'zenith_drone',
    name: `Drone Voador ${idx}`,
    title: 'Drone Corrompido',
    series: 'Sombra',
    faction: 'enemy',
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 58,
    maxHp: 58,
    mp: 40,
    maxMp: 40,
    atk: 14,
    mag: 15,
    def: 7,
    res: 7,
    mov: 4,
    spd: 13,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'left',
    hitFlashTimer: 0,
    lore: 'Drone de patrulha de Zênite cujos circuitos foram corrompidos por uma anomalia mágica.',
    skills: [
      {
        id: 'drone_laser',
        name: 'Disparo Laser',
        iconKey: 'slash',
        mpCost: 12,
        minRange: 1,
        maxRange: 3,
        power: 16,
        type: 'damage',
        isSupreme: false,
        projectileId: 'drone_laser',
        description: 'Feixe laser vermelho de alta precisão.',
        quote: 'Alvo detectado. Disparando laser!',
      },
    ],
  };
}

export function createZenithRobotUnit(idx: number, x: number, y: number): Unit {
  return {
    id: `enemy_zenith_robot_${idx}`,
    templateId: 'zenith_robot',
    name: 'Robô Guarda Pesado',
    title: 'Unidade de Elite Corrompida',
    series: 'Sombra',
    faction: 'enemy',
    x,
    y,
    renderX: x,
    renderY: y,
    hp: 88,
    maxHp: 88,
    mp: 45,
    maxMp: 45,
    atk: 19,
    mag: 16,
    def: 11,
    res: 9,
    mov: 3,
    spd: 10,
    hasMoved: false,
    hasActed: false,
    animState: 'idle',
    animTimer: 0,
    direction: 'left',
    hitFlashTimer: 0,
    isBoss: true,
    lore: 'Unidade pesada blindada de Zênite armada com garras de plasma vermelhas após ser hackeada.',
    skills: [
      {
        id: 'robot_plasma_slash',
        name: 'Corte de Plasma',
        iconKey: 'flame',
        mpCost: 16,
        minRange: 1,
        maxRange: 2,
        power: 20,
        type: 'damage',
        isSupreme: false,
        projectileId: 'robot_plasma_slash',
        description: 'Arco cortante de plasma energético.',
        quote: 'PROTOCOLO HOSTIL: CORTE DE PLASMA!',
      },
    ],
  };
}
