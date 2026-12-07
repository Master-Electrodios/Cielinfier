import { FighterDefinition, SaveProgress } from '../types/game';

/**
 * CIELINFIER — Base Modular de Personajes
 * Cada personaje tiene atributos, ataques, apariencia, armas, poderes y reglas únicas.
 * Puedes editar individualmente cualquier ficha para ajustar combos, físicas o estilos.
 */
export const FIGHTERS: FighterDefinition[] = [
  // =========================================================================
  // NIVEL 1 — COMUNES (DESBLOQUEADOS AL INICIAR UNA NUEVA PARTIDA)
  // =========================================================================
  {
    id: 'caserfin',
    name: 'Cáserfin',
    archetype: 'Pirata Errante',
    description: 'Antiguo millonario caído en desgracia que domina el arte marcial del borracho con espada, bastón y reflejos callejeros.',
    faction: 'tierra',
    role: 'comun',
    level: 1,
    unlockAfterBossId: null,
    canJump: true,
    fireImmune: false,
    attackStyle: 'melee',
    weaponType: 'sword',
    weaponLabel: 'Espada y Bastón',
    powers: ['Estocada Pirata', 'Golpe de Bastón'],
    stats: { maxHp: 120, strength: 200, speed: 30, resistance: 80 },
    attacks: {
      paralisis: 2, puno: 2, patada: 3, golpeEspecial: 4, agarre: 5, zancadilla: 5,
      super: 6, especial: 9, espectacular: 14, desesperacion: 21, fatality: 30,
    },
    appearance: {
      primaryColor: '#7c2d12', secondaryColor: '#1e293b', accentColor: '#f59e0b',
      skinTone: '#e2b49a', auraColor: '#34d399', heightScale: 1.0, buildScale: 1.0, hasCape: true,
    },
    aiProfile: { aggression: 0.52, dashRate: 0.25, shieldRate: 0.25, specialRate: 0.25, jumpRate: 0.22 },
  },
  {
    id: 'yorela',
    name: 'Yorela',
    archetype: 'Señora Botánica',
    description: 'Granjera que despertó el dominio de las plantas espinosas y la metamorfosis salvaje.',
    faction: 'infierno',
    role: 'comun',
    level: 1,
    unlockAfterBossId: null,
    canJump: true,
    fireImmune: false,
    attackStyle: 'hybrid',
    weaponType: 'whip',
    weaponLabel: 'Látigo de Espinas',
    powers: ['Control de Plantas', 'Transformación Animal'],
    stats: { maxHp: 100, strength: 500, speed: 50, resistance: 50 },
    attacks: {
      paralisis: 2, puno: 3, patada: 4, golpeEspecial: 5, agarre: 6, zancadilla: 6,
      super: 7, especial: 10, espectacular: 15, desesperacion: 22, fatality: 31,
    },
    appearance: {
      primaryColor: '#166534', secondaryColor: '#450a0a', accentColor: '#84cc16',
      skinTone: '#d9a48a', auraColor: '#a3e635', heightScale: 0.96, buildScale: 0.92,
    },
    aiProfile: { aggression: 0.56, dashRate: 0.28, shieldRate: 0.2, specialRate: 0.3, jumpRate: 0.26 },
  },

  // =========================================================================
  // NIVEL 1 — MAESTRO / JEFE
  // =========================================================================
  {
    id: 'amel',
    name: 'Amel',
    archetype: 'Princesa Prodigio',
    description: 'Estudiante prodigio del Cielo que manipula hielo cristalino, burbujas de presión y telepatía.',
    faction: 'cielo',
    role: 'maestro',
    level: 1,
    unlockAfterBossId: 'amel',
    canJump: true,
    fireImmune: false,
    attackStyle: 'hybrid',
    weaponType: 'orb',
    weaponLabel: 'Esferas Criogénicas',
    powers: ['Burbujas', 'Hielo', 'Telepatía', 'Inteligencia Superior'],
    stats: { maxHp: 300, strength: 500, speed: 50, resistance: 70 },
    attacks: {
      paralisis: 3, puno: 6, patada: 7, golpeEspecial: 8, agarre: 9, zancadilla: 9,
      super: 10, especial: 13, espectacular: 18, desesperacion: 25, fatality: 34,
    },
    appearance: {
      primaryColor: '#38bdf8', secondaryColor: '#f8fafc', accentColor: '#fde047',
      skinTone: '#f3d1be', auraColor: '#7dd3fc', heightScale: 0.88, buildScale: 0.85, hasHalo: true, hasCape: true,
    },
    aiProfile: { aggression: 0.58, dashRate: 0.32, shieldRate: 0.34, specialRate: 0.35, jumpRate: 0.34 },
    signatureStageId: 'heaven-citadel',
  },

  // =========================================================================
  // NIVEL 2 — COMUNES (SE DESBLOQUEAN TRAS DERROTAR A AMEL)
  // =========================================================================
  {
    id: 'lucisan',
    name: 'Lucisán',
    archetype: 'Domadora Infernal',
    description: 'Domadora ágil de fieras y guerreros indómitos. Ataca con látigo elástico e invisibilidad.',
    faction: 'infierno',
    role: 'comun',
    level: 2,
    unlockAfterBossId: 'amel',
    canJump: true,
    fireImmune: false,
    attackStyle: 'hybrid',
    weaponType: 'whip',
    weaponLabel: 'Látigo Carmesí',
    powers: ['Invisibilidad', 'Domar', 'Elasticidad'],
    stats: { maxHp: 150, strength: 400, speed: 80, resistance: 70 },
    attacks: {
      paralisis: 2, puno: 5, patada: 6, golpeEspecial: 7, agarre: 8, zancadilla: 8,
      super: 9, especial: 12, espectacular: 17, desesperacion: 24, fatality: 33,
    },
    appearance: {
      primaryColor: '#991b1b', secondaryColor: '#18181b', accentColor: '#fb7185',
      skinTone: '#e5b89c', auraColor: '#f43f5e', heightScale: 0.98, buildScale: 0.9,
    },
    aiProfile: { aggression: 0.62, dashRate: 0.4, shieldRate: 0.25, specialRate: 0.35, jumpRate: 0.35 },
  },
  {
    id: 'troyrror',
    name: 'Troyrror',
    archetype: 'Payaso Maldito',
    description: 'Bufón siniestro experto en ilusiones de mimo realista y cadenas con pinchos.',
    faction: 'infierno',
    role: 'comun',
    level: 2,
    unlockAfterBossId: 'amel',
    canJump: true,
    fireImmune: false,
    attackStyle: 'hybrid',
    weaponType: 'chains',
    weaponLabel: 'Cadena con Pinchos',
    powers: ['Magia Mimo Realista', 'Miedo Escénico'],
    stats: { maxHp: 120, strength: 500, speed: 60, resistance: 50 },
    attacks: {
      paralisis: 2, puno: 3, patada: 4, golpeEspecial: 5, agarre: 6, zancadilla: 6,
      super: 7, especial: 10, espectacular: 15, desesperacion: 22, fatality: 31,
    },
    appearance: {
      primaryColor: '#7e22ce', secondaryColor: '#dc2626', accentColor: '#facc15',
      skinTone: '#f1f5f9', auraColor: '#c084fc', heightScale: 1.03, buildScale: 0.98, hasHat: 'clown',
    },
    aiProfile: { aggression: 0.65, dashRate: 0.35, shieldRate: 0.22, specialRate: 0.38, jumpRate: 0.32 },
  },
  {
    id: 'zoraida',
    name: 'Zoraida',
    archetype: 'Hechicera Ácida',
    description: 'Anciana implacable que teme a la muerte y combate con venenos corrosivos y bastón.',
    faction: 'infierno',
    role: 'comun',
    level: 2,
    unlockAfterBossId: 'amel',
    canJump: true,
    fireImmune: false,
    attackStyle: 'melee',
    weaponType: 'staff',
    weaponLabel: 'Bastón Tóxico',
    powers: ['Ácido', 'Nube Tóxica', 'Envenenamiento'],
    stats: { maxHp: 100, strength: 200, speed: 10, resistance: 60 },
    attacks: {
      paralisis: 2, puno: 4, patada: 5, golpeEspecial: 6, agarre: 7, zancadilla: 7,
      super: 8, especial: 11, espectacular: 16, desesperacion: 23, fatality: 32,
    },
    appearance: {
      primaryColor: '#3f3f46', secondaryColor: '#14532d', accentColor: '#a3e635',
      skinTone: '#cbd5c0', auraColor: '#84cc16', heightScale: 0.9, buildScale: 0.92, hasHat: 'hood',
    },
    aiProfile: { aggression: 0.55, dashRate: 0.2, shieldRate: 0.4, specialRate: 0.42, jumpRate: 0.15 },
  },

  // =========================================================================
  // NIVEL 2 — MAESTRO / JEFE
  // =========================================================================
  {
    id: 'roger',
    name: 'Roger',
    archetype: 'Monstruo de 4 Brazos',
    description: 'Transformado por magia oscura en un coloso brutal de cuatro brazos con fuerza descomunal.',
    faction: 'infierno',
    role: 'maestro',
    level: 2,
    unlockAfterBossId: 'roger',
    canJump: true,
    fireImmune: true,
    attackStyle: 'melee',
    weaponType: 'fists',
    weaponLabel: 'Cuatro Puños Titánicos',
    powers: ['Fuerza Bruta', 'Impacto Sísmico'],
    stats: { maxHp: 350, strength: 700, speed: 50, resistance: 100 },
    attacks: {
      paralisis: 3, puno: 7, patada: 8, golpeEspecial: 9, agarre: 10, zancadilla: 10,
      super: 11, especial: 14, espectacular: 19, desesperacion: 26, fatality: 35,
    },
    appearance: {
      primaryColor: '#9a3412', secondaryColor: '#292524', accentColor: '#f97316',
      skinTone: '#b45309', auraColor: '#ea580c', heightScale: 1.18, buildScale: 1.32, extraArms: true,
    },
    aiProfile: { aggression: 0.72, dashRate: 0.28, shieldRate: 0.3, specialRate: 0.38, jumpRate: 0.2 },
    signatureStageId: 'hell-crypt',
  },

  // =========================================================================
  // NIVEL 3 — COMUNES (SE DESBLOQUEAN TRAS DERROTAR A ROGER)
  // =========================================================================
  {
    id: 'larfat',
    name: 'LarFat',
    archetype: 'Ninja Enmascarada',
    description: 'Guerrera sigilosa de la Tierra que domina nunchaku, katana y técnicas telúricas a gran velocidad.',
    faction: 'tierra',
    role: 'comun',
    level: 3,
    unlockAfterBossId: 'roger',
    canJump: true,
    fireImmune: false,
    attackStyle: 'hybrid',
    weaponType: 'sword',
    weaponLabel: 'Katana y Nunchaku',
    powers: ['Control Tierra', 'Paso Sombra'],
    stats: { maxHp: 200, strength: 300, speed: 160, resistance: 70 },
    attacks: {
      paralisis: 2, puno: 5, patada: 6, golpeEspecial: 7, agarre: 8, zancadilla: 8,
      super: 9, especial: 12, espectacular: 17, desesperacion: 24, fatality: 33,
    },
    appearance: {
      primaryColor: '#0f172a', secondaryColor: '#065f46', accentColor: '#10b981',
      skinTone: '#e8bfa5', auraColor: '#34d399', heightScale: 0.96, buildScale: 0.88, hasHat: 'hood',
    },
    aiProfile: { aggression: 0.7, dashRate: 0.58, shieldRate: 0.28, specialRate: 0.36, jumpRate: 0.45 },
  },
  {
    id: 'sandy',
    name: 'Sandy',
    archetype: 'Boxeadora Vampira',
    description: 'Campeona de boxeo convertida en vampira del Cielo. Velocidad supersónica y regeneración.',
    faction: 'cielo',
    role: 'comun',
    level: 3,
    unlockAfterBossId: 'roger',
    canJump: true,
    fireImmune: false,
    attackStyle: 'melee',
    weaponType: 'fists',
    weaponLabel: 'Guantes y Colmillos',
    powers: ['Velocidad Extrema', 'Inmortalidad', 'Sanación'],
    stats: { maxHp: 170, strength: 500, speed: 200, resistance: 70 },
    attacks: {
      paralisis: 2, puno: 6, patada: 7, golpeEspecial: 8, agarre: 9, zancadilla: 9,
      super: 10, especial: 13, espectacular: 18, desesperacion: 25, fatality: 34,
    },
    appearance: {
      primaryColor: '#be123c', secondaryColor: '#f8fafc', accentColor: '#38bdf8',
      skinTone: '#f1e4e8', auraColor: '#fb7185', heightScale: 0.99, buildScale: 0.93,
    },
    aiProfile: { aggression: 0.76, dashRate: 0.65, shieldRate: 0.25, specialRate: 0.34, jumpRate: 0.38 },
  },
  {
    id: 'sanisio',
    name: 'Sanisio',
    archetype: 'Predicador Apocalíptico',
    description: 'Fanático implacable que empuña cruz de hierro, escrituras y reliquias sagradas en combate.',
    faction: 'infierno',
    role: 'comun',
    level: 3,
    unlockAfterBossId: 'roger',
    canJump: true,
    fireImmune: false,
    attackStyle: 'hybrid',
    weaponType: 'cross',
    weaponLabel: 'Cruz de Hierro y Agua Bendita',
    powers: ['Oración de Juicio', 'Exorcismo'],
    stats: { maxHp: 150, strength: 300, speed: 60, resistance: 90 },
    attacks: {
      paralisis: 2, puno: 7, patada: 8, golpeEspecial: 9, agarre: 10, zancadilla: 10,
      super: 11, especial: 14, espectacular: 19, desesperacion: 26, fatality: 35,
    },
    appearance: {
      primaryColor: '#1c1917', secondaryColor: '#78350f', accentColor: '#eab308',
      skinTone: '#ddb59b', auraColor: '#f59e0b', heightScale: 1.02, buildScale: 0.96, hasCape: true,
    },
    aiProfile: { aggression: 0.6, dashRate: 0.28, shieldRate: 0.45, specialRate: 0.42, jumpRate: 0.22 },
  },
  {
    id: 'traverika',
    name: 'Travérika',
    archetype: 'Guerrera Medieval',
    description: 'Luchadora resiliente del Cielo armada con hacha medieval, báculo y tiro con arco de precisión.',
    faction: 'cielo',
    role: 'comun',
    level: 3,
    unlockAfterBossId: 'roger',
    canJump: true,
    fireImmune: false,
    attackStyle: 'hybrid',
    weaponType: 'axe',
    weaponLabel: 'Hacha Medieval y Arco',
    powers: ['Tajo Pesado', 'Lluvia de Flechas'],
    stats: { maxHp: 180, strength: 400, speed: 40, resistance: 70 },
    attacks: {
      paralisis: 2, puno: 3, patada: 4, golpeEspecial: 5, agarre: 6, zancadilla: 6,
      super: 7, especial: 10, espectacular: 15, desesperacion: 22, fatality: 31,
    },
    appearance: {
      primaryColor: '#ec4899', secondaryColor: '#1e1b4b', accentColor: '#f472b6',
      skinTone: '#dfa98e', auraColor: '#f472b6', heightScale: 1.04, buildScale: 0.98,
    },
    aiProfile: { aggression: 0.62, dashRate: 0.3, shieldRate: 0.34, specialRate: 0.38, jumpRate: 0.26 },
  },

  // =========================================================================
  // NIVEL 3 — MAESTRO / JEFE
  // =========================================================================
  {
    id: 'martha',
    name: 'Martha',
    archetype: 'Bruja Súcubo',
    description: 'Hechicera milenaria que absorbe vitalidad y domina magia negra, venenos y escoba voladora.',
    faction: 'infierno',
    role: 'maestro',
    level: 3,
    unlockAfterBossId: 'martha',
    canJump: true,
    fireImmune: true,
    attackStyle: 'ranged',
    weaponType: 'wand',
    weaponLabel: 'Varita y Escoba Maldita',
    powers: ['Magia Negra', 'Inmortalidad', 'Drenaje Vital', 'Veneno'],
    stats: { maxHp: 400, strength: 300, speed: 80, resistance: 90 },
    attacks: {
      paralisis: 3, puno: 7, patada: 8, golpeEspecial: 9, agarre: 10, zancadilla: 10,
      super: 11, especial: 14, espectacular: 19, desesperacion: 26, fatality: 35,
    },
    appearance: {
      primaryColor: '#581c87', secondaryColor: '#09090b', accentColor: '#e879f9',
      skinTone: '#e8c4d8', auraColor: '#d946ef', heightScale: 1.0, buildScale: 0.92,
      hasHat: 'wizard', isFloating: true, hasWings: true, wingStyle: 'demon',
    },
    aiProfile: { aggression: 0.66, dashRate: 0.44, shieldRate: 0.38, specialRate: 0.52, jumpRate: 0.4 },
    signatureStageId: 'hell-crypt',
  },

  // =========================================================================
  // NIVEL 4 — COMUNES (SE DESBLOQUEAN TRAS DERROTAR A MARTHA)
  // =========================================================================
  {
    id: 'forgay',
    name: 'ForGay',
    archetype: 'Artista Sónico',
    description: 'Combatiente extrovertido del Cielo cuyos gritos sónicos y estilo impredecible desorientan rivales.',
    faction: 'cielo',
    role: 'comun',
    level: 4,
    unlockAfterBossId: 'martha',
    canJump: true,
    fireImmune: false,
    attackStyle: 'hybrid',
    weaponType: 'whip',
    weaponLabel: 'Pañuelo Acrobático',
    powers: ['Empatía', 'Grito Sónico'],
    stats: { maxHp: 170, strength: 300, speed: 70, resistance: 80 },
    attacks: {
      paralisis: 2, puno: 6, patada: 7, golpeEspecial: 8, agarre: 9, zancadilla: 9,
      super: 10, especial: 13, espectacular: 18, desesperacion: 25, fatality: 34,
    },
    appearance: {
      primaryColor: '#06b6d4', secondaryColor: '#db2777', accentColor: '#fde047',
      skinTone: '#e2b399', auraColor: '#22d3ee', heightScale: 1.0, buildScale: 0.94,
    },
    aiProfile: { aggression: 0.64, dashRate: 0.42, shieldRate: 0.32, specialRate: 0.4, jumpRate: 0.38 },
  },
  {
    id: 'franwill',
    name: 'FranWill',
    archetype: 'Zombie Extraterrestre',
    description: 'Visitante estelar revivido por magia oscura. Inmune a toxinas, resistente y con telepatía caótica.',
    faction: 'infierno',
    role: 'comun',
    level: 4,
    unlockAfterBossId: 'martha',
    canJump: true,
    fireImmune: false,
    attackStyle: 'melee',
    weaponType: 'orb',
    weaponLabel: 'Pulso Alienígena',
    powers: ['Inmortalidad', 'Inmune a Venenos', 'Telepatía'],
    stats: { maxHp: 200, strength: 300, speed: 80, resistance: 90 },
    attacks: {
      paralisis: 2, puno: 7, patada: 8, golpeEspecial: 9, agarre: 10, zancadilla: 10,
      super: 11, especial: 14, espectacular: 19, desesperacion: 26, fatality: 35,
    },
    appearance: {
      primaryColor: '#15803d', secondaryColor: '#1e293b', accentColor: '#4ade80',
      skinTone: '#86efac', auraColor: '#22c55e', heightScale: 1.06, buildScale: 1.05,
    },
    aiProfile: { aggression: 0.68, dashRate: 0.36, shieldRate: 0.38, specialRate: 0.4, jumpRate: 0.28 },
  },
  {
    id: 'marpu',
    name: 'Marpu',
    archetype: 'Superviviente Feroz',
    description: 'Guerrera indoblegable que canaliza su furia protectora con garrote de púas y ráfagas ácidas.',
    faction: 'cielo',
    role: 'comun',
    level: 4,
    unlockAfterBossId: 'martha',
    canJump: true,
    fireImmune: false,
    attackStyle: 'melee',
    weaponType: 'staff',
    weaponLabel: 'Garrote con Púas',
    powers: ['Ráfaga Corrosiva', 'Voluntad Férrea'],
    stats: { maxHp: 250, strength: 400, speed: 60, resistance: 100 },
    attacks: {
      paralisis: 2, puno: 8, patada: 9, golpeEspecial: 10, agarre: 11, zancadilla: 11,
      super: 12, especial: 15, espectacular: 20, desesperacion: 27, fatality: 36,
    },
    appearance: {
      primaryColor: '#2563eb', secondaryColor: '#0f172a', accentColor: '#93c5fd',
      skinTone: '#e5b89e', auraColor: '#60a5fa', heightScale: 0.99, buildScale: 0.98,
    },
    aiProfile: { aggression: 0.68, dashRate: 0.35, shieldRate: 0.42, specialRate: 0.36, jumpRate: 0.26 },
  },
  {
    id: 'violtor',
    name: 'Violtor',
    archetype: 'Jefe Mafioso',
    description: 'Despiadado luchador clandestino armado con cadenas de acero y cuchillos de combate cercano.',
    faction: 'infierno',
    role: 'comun',
    level: 4,
    unlockAfterBossId: 'martha',
    canJump: true,
    fireImmune: false,
    attackStyle: 'melee',
    weaponType: 'chains',
    weaponLabel: 'Cuchillo y Cadenas',
    powers: ['Presión Callejera', 'Golpe Despiadado'],
    stats: { maxHp: 170, strength: 500, speed: 80, resistance: 80 },
    attacks: {
      paralisis: 2, puno: 6, patada: 7, golpeEspecial: 8, agarre: 9, zancadilla: 9,
      super: 10, especial: 13, espectacular: 18, desesperacion: 25, fatality: 34,
    },
    appearance: {
      primaryColor: '#18181b', secondaryColor: '#7f1d1d', accentColor: '#ef4444',
      skinTone: '#d4a386', auraColor: '#dc2626', heightScale: 1.07, buildScale: 1.12,
    },
    aiProfile: { aggression: 0.74, dashRate: 0.42, shieldRate: 0.3, specialRate: 0.38, jumpRate: 0.24 },
  },

  // =========================================================================
  // NIVEL 4 — MAESTRO / JEFE
  // =========================================================================
  {
    id: 'chamuz',
    name: 'Chamuz',
    archetype: 'Mago del Equilibrio',
    description: 'Ser prodigioso capaz de dominar magia blanca y copiar las técnicas de cualquier rival.',
    faction: 'tierra',
    role: 'maestro',
    level: 4,
    unlockAfterBossId: 'chamuz',
    canJump: true,
    fireImmune: false,
    attackStyle: 'hybrid',
    weaponType: 'wand',
    weaponLabel: 'Sombrero, Capa y Varita',
    powers: ['Magia Blanca', 'Copia de Poderes', 'Ilusionismo'],
    stats: { maxHp: 450, strength: 600, speed: 100, resistance: 110 },
    attacks: {
      paralisis: 3, puno: 10, patada: 11, golpeEspecial: 12, agarre: 13, zancadilla: 13,
      super: 14, especial: 17, espectacular: 22, desesperacion: 29, fatality: 38,
    },
    appearance: {
      primaryColor: '#047857', secondaryColor: '#f8fafc', accentColor: '#fbbf24',
      skinTone: '#e8c1a8', auraColor: '#10b981', heightScale: 1.02, buildScale: 0.96,
      hasHat: 'wizard', hasCape: true,
    },
    aiProfile: { aggression: 0.7, dashRate: 0.5, shieldRate: 0.45, specialRate: 0.5, jumpRate: 0.38 },
    signatureStageId: 'earth-dojo',
  },

  // =========================================================================
  // NIVEL 5 — COMUNES (SE DESBLOQUEAN TRAS DERROTAR A CHAMUZ)
  // =========================================================================
  {
    id: 'karvel',
    name: 'Karvel',
    archetype: 'Ilusionista Magnética',
    description: 'Estratega veloz con elasticidad, magnetismo letal, transformación e inmunidad al dolor.',
    faction: 'infierno',
    role: 'comun',
    level: 5,
    unlockAfterBossId: 'chamuz',
    canJump: true,
    fireImmune: false,
    attackStyle: 'hybrid',
    weaponType: 'orb',
    weaponLabel: 'Pulso Magnético',
    powers: ['Transformación', 'Magnetismo', 'Elasticidad', 'Recuperación'],
    stats: { maxHp: 200, strength: 700, speed: 180, resistance: 90 },
    attacks: {
      paralisis: 2, puno: 7, patada: 8, golpeEspecial: 9, agarre: 10, zancadilla: 10,
      super: 11, especial: 14, espectacular: 19, desesperacion: 26, fatality: 35,
    },
    appearance: {
      primaryColor: '#be185d', secondaryColor: '#1e1b4b', accentColor: '#f43f5e',
      skinTone: '#e7bca1', auraColor: '#ec4899', heightScale: 0.98, buildScale: 0.9,
    },
    aiProfile: { aggression: 0.74, dashRate: 0.62, shieldRate: 0.36, specialRate: 0.46, jumpRate: 0.42 },
  },
  {
    id: 'marither',
    name: 'Marither',
    archetype: 'Androide Artillera',
    description: 'Máquina consciente capaz de transformar su armadura en artillería pesada a velocidad extrema.',
    faction: 'cielo',
    role: 'comun',
    level: 5,
    unlockAfterBossId: 'chamuz',
    canJump: true,
    fireImmune: true,
    attackStyle: 'ranged',
    weaponType: 'gun',
    weaponLabel: 'Cañón Táctico y Escopeta',
    powers: ['Transformación en Arma', 'Blindaje Cibernético'],
    stats: { maxHp: 200, strength: 1000, speed: 250, resistance: 130 },
    attacks: {
      paralisis: 2, puno: 9, patada: 10, golpeEspecial: 11, agarre: 12, zancadilla: 12,
      super: 13, especial: 16, espectacular: 21, desesperacion: 28, fatality: 37,
    },
    appearance: {
      primaryColor: '#e2e8f0', secondaryColor: '#0284c7', accentColor: '#38bdf8',
      skinTone: '#cbd5e1', auraColor: '#0ea5e9', heightScale: 1.02, buildScale: 1.0, isMechanical: true,
    },
    aiProfile: { aggression: 0.76, dashRate: 0.66, shieldRate: 0.44, specialRate: 0.5, jumpRate: 0.35 },
  },
  {
    id: 'poliva',
    name: 'Poliva',
    archetype: 'Comandante Incorruptible',
    description: 'Oficial de élite cazadora de criminales armada con cachiporra, pistola táctica y explosivos.',
    faction: 'cielo',
    role: 'comun',
    level: 5,
    unlockAfterBossId: 'chamuz',
    canJump: true,
    fireImmune: false,
    attackStyle: 'hybrid',
    weaponType: 'gun',
    weaponLabel: 'Pistola, Bazuca y Cachiporra',
    powers: ['Despliegue Táctico', 'Fuego de Supresión'],
    stats: { maxHp: 250, strength: 600, speed: 130, resistance: 80 },
    attacks: {
      paralisis: 2, puno: 6, patada: 7, golpeEspecial: 8, agarre: 9, zancadilla: 9,
      super: 10, especial: 13, espectacular: 18, desesperacion: 25, fatality: 34,
    },
    appearance: {
      primaryColor: '#1d4ed8', secondaryColor: '#0f172a', accentColor: '#facc15',
      skinTone: '#e6b89c', auraColor: '#3b82f6', heightScale: 1.0, buildScale: 0.95, hasHat: 'police',
    },
    aiProfile: { aggression: 0.72, dashRate: 0.48, shieldRate: 0.4, specialRate: 0.48, jumpRate: 0.32 },
  },

  // =========================================================================
  // NIVEL 5 — MAESTRO / JEFE
  // =========================================================================
  {
    id: 'suimuer',
    name: 'Suimuer',
    archetype: 'Ángel de la Muerte',
    description: 'Portador de la guadaña inmortal tras pactar con la muerte. Abre portales sombríos en combate.',
    faction: 'infierno',
    role: 'maestro',
    level: 5,
    unlockAfterBossId: 'suimuer',
    canJump: true,
    fireImmune: true,
    attackStyle: 'hybrid',
    weaponType: 'scythe',
    weaponLabel: 'Guadaña de Almas',
    powers: ['Muerte a Voluntad', 'Portales Oscuros'],
    stats: { maxHp: 500, strength: 400, speed: 110, resistance: 50 },
    attacks: {
      paralisis: 3, puno: 8, patada: 9, golpeEspecial: 10, agarre: 11, zancadilla: 11,
      super: 12, especial: 15, espectacular: 20, desesperacion: 27, fatality: 36,
    },
    appearance: {
      primaryColor: '#09090b', secondaryColor: '#991b1b', accentColor: '#e2e8f0',
      skinTone: '#f8fafc', auraColor: '#ef4444', heightScale: 1.1, buildScale: 0.96,
      hasCape: true, hasHat: 'hood', isSkull: true, hasWings: true, wingStyle: 'spectral',
    },
    aiProfile: { aggression: 0.78, dashRate: 0.56, shieldRate: 0.32, specialRate: 0.52, jumpRate: 0.36 },
    signatureStageId: 'hell-crypt',
  },

  // =========================================================================
  // NIVEL 6 — COMUNES (SE DESBLOQUEAN TRAS DERROTAR A SUIMUER)
  // =========================================================================
  {
    id: 'anmay',
    name: 'AnMay',
    archetype: 'Robot del Futuro',
    description: 'Autómata futurista equipado con propulsores, cañones láser y descargas de 1000 voltios.',
    faction: 'cielo',
    role: 'comun',
    level: 6,
    unlockAfterBossId: 'suimuer',
    canJump: true,
    fireImmune: true,
    attackStyle: 'ranged',
    weaponType: 'gun',
    weaponLabel: 'Cañones Láser y Propulsores',
    powers: ['Electrocución 1000V', 'Rayo Plasma'],
    stats: { maxHp: 300, strength: 1000, speed: 130, resistance: 100 },
    attacks: {
      paralisis: 3, puno: 9, patada: 10, golpeEspecial: 11, agarre: 12, zancadilla: 12,
      super: 13, especial: 16, espectacular: 21, desesperacion: 28, fatality: 37,
    },
    appearance: {
      primaryColor: '#0369a1', secondaryColor: '#1e293b', accentColor: '#22d3ee',
      skinTone: '#94a3b8', auraColor: '#38bdf8', heightScale: 1.0, buildScale: 1.04, isMechanical: true,
    },
    aiProfile: { aggression: 0.74, dashRate: 0.54, shieldRate: 0.45, specialRate: 0.54, jumpRate: 0.4 },
  },
  {
    id: 'oliver',
    name: 'Oliver',
    archetype: 'Genio Viajero del Tiempo',
    description: 'Joven estratega traído del pasado al presente. Combina ingenio, resortera y acrobacias.',
    faction: 'cielo',
    role: 'comun',
    level: 6,
    unlockAfterBossId: 'suimuer',
    canJump: true,
    fireImmune: false,
    attackStyle: 'melee',
    weaponType: 'slingshot',
    weaponLabel: 'Resortera y Mochila Táctica',
    powers: ['Táctica Relámpago', 'Contragolpe'],
    stats: { maxHp: 250, strength: 500, speed: 90, resistance: 110 },
    attacks: {
      paralisis: 2, puno: 9, patada: 10, golpeEspecial: 11, agarre: 12, zancadilla: 12,
      super: 13, especial: 16, espectacular: 21, desesperacion: 28, fatality: 37,
    },
    appearance: {
      primaryColor: '#0ea5e9', secondaryColor: '#f59e0b', accentColor: '#fde047',
      skinTone: '#f0c9b1', auraColor: '#38bdf8', heightScale: 0.89, buildScale: 0.88,
    },
    aiProfile: { aggression: 0.7, dashRate: 0.5, shieldRate: 0.48, specialRate: 0.44, jumpRate: 0.44 },
  },

  // =========================================================================
  // NIVEL 6 — MAESTRO / JEFE
  // =========================================================================
  {
    id: 'jomer',
    name: 'Jomer',
    archetype: 'Genio Marcial',
    description: 'Estratega misterioso de perfil bajo. Cuando libera su furia, sus shurikens y kunais son imparables.',
    faction: 'cielo',
    role: 'maestro',
    level: 6,
    unlockAfterBossId: 'jomer',
    canJump: true,
    fireImmune: false,
    attackStyle: 'melee',
    weaponType: 'kunai',
    weaponLabel: 'Shuriken y Kunai',
    powers: ['Fuerza de Furia', 'Combos Relámpago'],
    stats: { maxHp: 600, strength: 700, speed: 100, resistance: 130 },
    attacks: {
      paralisis: 3, puno: 11, patada: 12, golpeEspecial: 13, agarre: 14, zancadilla: 14,
      super: 15, especial: 18, espectacular: 23, desesperacion: 30, fatality: 39,
    },
    appearance: {
      primaryColor: '#1e3a8a', secondaryColor: '#7f1d1d', accentColor: '#38bdf8',
      skinTone: '#e6be9e', auraColor: '#60a5fa', heightScale: 1.03, buildScale: 1.0, hasCape: true,
    },
    aiProfile: { aggression: 0.8, dashRate: 0.62, shieldRate: 0.5, specialRate: 0.52, jumpRate: 0.42 },
    signatureStageId: 'heaven-citadel',
  },

  // =========================================================================
  // NIVEL 7 — COMUNES (SE DESBLOQUEAN TRAS DERROTAR A JOMER)
  // =========================================================================
  {
    id: 'terecrass',
    name: 'Terecráss',
    archetype: 'Maestra de Kung-Fu y Taekwondo',
    description: 'Instructora implacable de artes marciales. Inmune al dolor y capaz de fracturar el suelo.',
    faction: 'infierno',
    role: 'comun',
    level: 7,
    unlockAfterBossId: 'jomer',
    canJump: true,
    fireImmune: false,
    attackStyle: 'hybrid',
    weaponType: 'fists',
    weaponLabel: 'Puño Kung-Fu y Patada Taekwondo',
    powers: ['Control Tierra', 'Inmune al Dolor'],
    stats: { maxHp: 330, strength: 800, speed: 90, resistance: 70 },
    attacks: {
      paralisis: 2, puno: 8, patada: 9, golpeEspecial: 10, agarre: 11, zancadilla: 11,
      super: 12, especial: 15, espectacular: 20, desesperacion: 27, fatality: 36,
    },
    appearance: {
      primaryColor: '#991b1b', secondaryColor: '#f8fafc', accentColor: '#fbbf24',
      skinTone: '#e5b89b', auraColor: '#f97316', heightScale: 1.0, buildScale: 0.96,
    },
    aiProfile: { aggression: 0.82, dashRate: 0.55, shieldRate: 0.4, specialRate: 0.48, jumpRate: 0.45 },
  },
  {
    id: 'virginia',
    name: 'Virginia',
    archetype: 'Guardiana Sagrada',
    description: 'Elegida de protección divina capaz de volar, hipnotizar rivales y purificar el alma con su sombrilla.',
    faction: 'cielo',
    role: 'comun',
    level: 7,
    unlockAfterBossId: 'jomer',
    canJump: true,
    fireImmune: true,
    attackStyle: 'hybrid',
    weaponType: 'umbrella',
    weaponLabel: 'Sombrilla Sagrada',
    powers: ['Protección Divina', 'Hipnosis', 'Sanación', 'Vuelo'],
    stats: { maxHp: 300, strength: 400, speed: 70, resistance: 60 },
    attacks: {
      paralisis: 2, puno: 7, patada: 8, golpeEspecial: 9, agarre: 10, zancadilla: 10,
      super: 11, especial: 14, espectacular: 19, desesperacion: 26, fatality: 35,
    },
    appearance: {
      primaryColor: '#f8fafc', secondaryColor: '#2563eb', accentColor: '#fde047',
      skinTone: '#f3d2be', auraColor: '#fef08a', heightScale: 0.94, buildScale: 0.88,
      hasHalo: true, isFloating: true,
    },
    aiProfile: { aggression: 0.72, dashRate: 0.48, shieldRate: 0.56, specialRate: 0.56, jumpRate: 0.46 },
  },

  // =========================================================================
  // NIVEL 7 — MAESTRO / JEFE
  // =========================================================================
  {
    id: 'sexir',
    name: 'Sexir',
    archetype: 'Hechicera Indomable',
    description: 'Maestra suprema de la telequinesis, las sombras y la electricidad arcana.',
    faction: 'cielo',
    role: 'maestro',
    level: 7,
    unlockAfterBossId: 'sexir',
    canJump: true,
    fireImmune: false,
    attackStyle: 'ranged',
    weaponType: 'orb',
    weaponLabel: 'Orbes de Rayo y Sombra',
    powers: ['Telequinesis', 'Sombras', 'Electricidad', 'Hechizos'],
    stats: { maxHp: 650, strength: 600, speed: 150, resistance: 120 },
    attacks: {
      paralisis: 3, puno: 11, patada: 12, golpeEspecial: 13, agarre: 14, zancadilla: 14,
      super: 15, especial: 18, espectacular: 23, desesperacion: 30, fatality: 39,
    },
    appearance: {
      primaryColor: '#4f46e5', secondaryColor: '#0f172a', accentColor: '#38bdf8',
      skinTone: '#ecc4ad', auraColor: '#818cf8', heightScale: 1.0, buildScale: 0.92,
      hasCape: true, hasWings: true, wingStyle: 'angel',
    },
    aiProfile: { aggression: 0.82, dashRate: 0.64, shieldRate: 0.5, specialRate: 0.62, jumpRate: 0.45 },
    signatureStageId: 'heaven-citadel',
  },

  // =========================================================================
  // NIVEL 8 — MAESTROS SUPREMOS: OMNYR & MALVER (NO PUEDEN SALTAR)
  // =========================================================================
  {
    id: 'omnyr',
    name: 'Omnyr',
    archetype: 'Dios Creador del Universo',
    description: 'Deidad suprema del Cielo. No salta: levita con serenidad absoluta en su santuario de gravedad cero.',
    faction: 'cielo',
    role: 'maestro',
    level: 8,
    unlockAfterBossId: 'omnyr',
    canJump: false, // REGLA ÚNICA: Omnyr & Malver son los únicos que no pueden saltar
    fireImmune: true,
    attackStyle: 'ranged',
    weaponType: 'orb',
    weaponLabel: 'Luz Primordial',
    powers: ['Sanación Divina', 'Control Naturaleza', 'Inmortalidad', 'Purificación'],
    stats: { maxHp: 750, strength: 900, speed: 200, resistance: 140 },
    attacks: {
      paralisis: 3, puno: 13, patada: 14, golpeEspecial: 15, agarre: 16, zancadilla: 16,
      super: 17, especial: 20, espectacular: 25, desesperacion: 32, fatality: 41,
    },
    appearance: {
      primaryColor: '#fef9c3', secondaryColor: '#f59e0b', accentColor: '#38bdf8',
      skinTone: '#f5dcc8', auraColor: '#fde047', heightScale: 1.14, buildScale: 1.06,
      hasWings: true, wingStyle: 'angel', hasHalo: true, hasCape: true, isFloating: true,
    },
    aiProfile: { aggression: 0.84, dashRate: 0.68, shieldRate: 0.58, specialRate: 0.66, jumpRate: 0 },
    signatureStageId: 'omnyr-heaven',
  },
  {
    id: 'malver',
    name: 'Malver',
    archetype: 'Rey del Mal',
    description: 'Soberano absoluto del Infierno. No salta: domina el fuego eterno y su tridente abrasa el suelo.',
    faction: 'infierno',
    role: 'maestro',
    level: 8,
    unlockAfterBossId: 'malver',
    canJump: false, // REGLA ÚNICA: Omnyr & Malver son los únicos que no pueden saltar
    fireImmune: true, // Inmune al suelo en llamas
    attackStyle: 'hybrid',
    weaponType: 'trident',
    weaponLabel: 'Tridente Infernal y Cuernos',
    powers: ['Fuego Eterno', 'Control Tierra', 'Inmortalidad'],
    stats: { maxHp: 750, strength: 900, speed: 200, resistance: 140 },
    attacks: {
      paralisis: 3, puno: 13, patada: 14, golpeEspecial: 15, agarre: 16, zancadilla: 16,
      super: 17, especial: 22, espectacular: 25, desesperacion: 32, fatality: 41,
    },
    appearance: {
      primaryColor: '#7f1d1d', secondaryColor: '#18181b', accentColor: '#f97316',
      skinTone: '#991b1b', auraColor: '#ff4500', heightScale: 1.18, buildScale: 1.18,
      hasWings: true, wingStyle: 'demon', hasHorns: true, hasCape: true,
    },
    aiProfile: { aggression: 0.88, dashRate: 0.68, shieldRate: 0.52, specialRate: 0.68, jumpRate: 0 },
    signatureStageId: 'malver-hell',
  },

  // =========================================================================
  // NIVEL 9 — MAESTRO / JEFE
  // =========================================================================
  {
    id: 'fugui',
    name: 'Fugui',
    archetype: 'Espectro Dimensional',
    description: 'Entidad fantasmal que trasciende los tres bandos con telequinesis y portales dimensionales.',
    faction: 'tierra',
    role: 'maestro',
    level: 9,
    unlockAfterBossId: 'fugui',
    canJump: true,
    fireImmune: true,
    attackStyle: 'ranged',
    weaponType: 'orb',
    weaponLabel: 'Grietas Espectrales',
    powers: ['Fantasmal', 'Telequinesis', 'Portales'],
    stats: { maxHp: 800, strength: 800, speed: 150, resistance: 150 },
    attacks: {
      paralisis: 4, puno: 14, patada: 15, golpeEspecial: 16, agarre: 17, zancadilla: 17,
      super: 18, especial: 21, espectacular: 26, desesperacion: 33, fatality: 42,
    },
    appearance: {
      primaryColor: '#10b981', secondaryColor: '#0f172a', accentColor: '#a7f3d0',
      skinTone: '#d1fae5', auraColor: '#34d399', heightScale: 1.08, buildScale: 0.96,
      hasCape: true, hasHat: 'hood', isFloating: true, hasWings: true, wingStyle: 'spectral',
    },
    aiProfile: { aggression: 0.88, dashRate: 0.72, shieldRate: 0.58, specialRate: 0.7, jumpRate: 0.48 },
    signatureStageId: 'chaos-void',
  },

  // =========================================================================
  // NIVEL 10 — MAESTRO FINAL
  // =========================================================================
  {
    id: 'chamuz-siniestro',
    name: 'Chamuz Siniestro',
    archetype: 'Archimago del Abismo',
    description: 'Corrompido por absorber los poderes de todos los reinos. Jefe definitivo de CielInfier.',
    faction: 'infierno',
    role: 'maestro',
    level: 10,
    unlockAfterBossId: 'chamuz-siniestro',
    canJump: true,
    fireImmune: true,
    attackStyle: 'hybrid',
    weaponType: 'wand',
    weaponLabel: 'Sombrero, Cuervo y Magia Negra',
    powers: ['Magia Blanca', 'Magia Negra', 'Absorción de Poderes', 'Copia Suprema'],
    stats: { maxHp: 1000, strength: 1000, speed: 300, resistance: 150 },
    attacks: {
      paralisis: 3, puno: 15, patada: 16, golpeEspecial: 17, agarre: 18, zancadilla: 18,
      super: 19, especial: 22, espectacular: 27, desesperacion: 34, fatality: 43,
    },
    appearance: {
      primaryColor: '#3b0764', secondaryColor: '#09090b', accentColor: '#ef4444',
      skinTone: '#cbd5e1', auraColor: '#a855f7', heightScale: 1.12, buildScale: 1.04,
      hasHat: 'wizard', hasCape: true, hasWings: true, wingStyle: 'spectral', isFloating: true,
    },
    aiProfile: { aggression: 0.93, dashRate: 0.78, shieldRate: 0.62, specialRate: 0.75, jumpRate: 0.5 },
    signatureStageId: 'chaos-void',
  },
];

export const MASTERS_ORDER: string[] = [
  'amel',             // Nivel 1
  'roger',            // Nivel 2
  'martha',           // Nivel 3
  'chamuz',           // Nivel 4
  'suimuer',          // Nivel 5
  'jomer',            // Nivel 6
  'sexir',            // Nivel 7
  'malver',           // Nivel 8 (Infierno - Suelo Ardiente)
  'omnyr',            // Nivel 8 (Cielo - Gravedad Cero)
  'fugui',            // Nivel 9
  'chamuz-siniestro', // Nivel 10
];

export function getFighterById(id: string): FighterDefinition {
  return FIGHTERS.find((f) => f.id === id) ?? FIGHTERS[0];
}

export function isFighterUnlocked(fighter: FighterDefinition, progress: SaveProgress): boolean {
  if (progress.creatorUnlockAll) return true;
  if (fighter.unlockAfterBossId === null) return true;
  return progress.defeatedBossIds.includes(fighter.unlockAfterBossId);
}

export function getUnlockHint(fighter: FighterDefinition): string {
  if (!fighter.unlockAfterBossId) return 'Disponible desde el Nivel 1';
  if (fighter.role === 'maestro' && fighter.unlockAfterBossId === fighter.id) {
    return `Derrota a ${fighter.name} (Nivel ${fighter.level}) en Aventura`;
  }
  const boss = getFighterById(fighter.unlockAfterBossId);
  return `Derrota al Maestro ${boss.name} (Nivel ${boss.level})`;
}

export interface AdventureEncounter {
  stageNumber: number;
  level: number;
  enemyId: string;
  stageId: string;
  isBoss: boolean;
  label: string;
}

/**
 * Torre de Aventura completa (Niveles 1 a 10):
 * En cada nivel se enfrenta primero a todos los personajes comunes de ese nivel
 * y luego aparece el Jefe / Maestro correspondiente.
 */
export const ADVENTURE_LADDER: AdventureEncounter[] = [
  // NIVEL 1: Cáserfin, Yorela -> Jefe: Amel
  { stageNumber: 1, level: 1, enemyId: 'caserfin', stageId: 'earth-dojo', isBoss: false, label: 'Nivel 1 · Cáserfin' },
  { stageNumber: 2, level: 1, enemyId: 'yorela', stageId: 'earth-dojo', isBoss: false, label: 'Nivel 1 · Yorela' },
  { stageNumber: 3, level: 1, enemyId: 'amel', stageId: 'heaven-citadel', isBoss: true, label: 'JEFE NIVEL 1 · Amel' },

  // NIVEL 2: Lucisán, Troyrror, Zoraida -> Jefe: Roger
  { stageNumber: 4, level: 2, enemyId: 'lucisan', stageId: 'hell-crypt', isBoss: false, label: 'Nivel 2 · Lucisán' },
  { stageNumber: 5, level: 2, enemyId: 'troyrror', stageId: 'hell-crypt', isBoss: false, label: 'Nivel 2 · Troyrror' },
  { stageNumber: 6, level: 2, enemyId: 'zoraida', stageId: 'hell-crypt', isBoss: false, label: 'Nivel 2 · Zoraida' },
  { stageNumber: 7, level: 2, enemyId: 'roger', stageId: 'hell-crypt', isBoss: true, label: 'JEFE NIVEL 2 · Roger' },

  // NIVEL 3: LarFat, Sandy, Sanisio, Travérika -> Jefe: Martha
  { stageNumber: 8, level: 3, enemyId: 'larfat', stageId: 'earth-dojo', isBoss: false, label: 'Nivel 3 · LarFat' },
  { stageNumber: 9, level: 3, enemyId: 'sandy', stageId: 'heaven-citadel', isBoss: false, label: 'Nivel 3 · Sandy' },
  { stageNumber: 10, level: 3, enemyId: 'sanisio', stageId: 'hell-crypt', isBoss: false, label: 'Nivel 3 · Sanisio' },
  { stageNumber: 11, level: 3, enemyId: 'traverika', stageId: 'heaven-citadel', isBoss: false, label: 'Nivel 3 · Travérika' },
  { stageNumber: 12, level: 3, enemyId: 'martha', stageId: 'hell-crypt', isBoss: true, label: 'JEFE NIVEL 3 · Martha' },

  // NIVEL 4: ForGay, FranWill, Marpu, Violtor -> Jefe: Chamuz
  { stageNumber: 13, level: 4, enemyId: 'forgay', stageId: 'heaven-citadel', isBoss: false, label: 'Nivel 4 · ForGay' },
  { stageNumber: 14, level: 4, enemyId: 'franwill', stageId: 'hell-crypt', isBoss: false, label: 'Nivel 4 · FranWill' },
  { stageNumber: 15, level: 4, enemyId: 'marpu', stageId: 'heaven-citadel', isBoss: false, label: 'Nivel 4 · Marpu' },
  { stageNumber: 16, level: 4, enemyId: 'violtor', stageId: 'hell-crypt', isBoss: false, label: 'Nivel 4 · Violtor' },
  { stageNumber: 17, level: 4, enemyId: 'chamuz', stageId: 'earth-dojo', isBoss: true, label: 'JEFE NIVEL 4 · Chamuz' },

  // NIVEL 5: Karvel, Marither, Poliva -> Jefe: Suimuer
  { stageNumber: 18, level: 5, enemyId: 'karvel', stageId: 'hell-crypt', isBoss: false, label: 'Nivel 5 · Karvel' },
  { stageNumber: 19, level: 5, enemyId: 'marither', stageId: 'heaven-citadel', isBoss: false, label: 'Nivel 5 · Marither' },
  { stageNumber: 20, level: 5, enemyId: 'poliva', stageId: 'heaven-citadel', isBoss: false, label: 'Nivel 5 · Poliva' },
  { stageNumber: 21, level: 5, enemyId: 'suimuer', stageId: 'hell-crypt', isBoss: true, label: 'JEFE NIVEL 5 · Suimuer' },

  // NIVEL 6: AnMay, Oliver -> Jefe: Jomer
  { stageNumber: 22, level: 6, enemyId: 'anmay', stageId: 'heaven-citadel', isBoss: false, label: 'Nivel 6 · AnMay' },
  { stageNumber: 23, level: 6, enemyId: 'oliver', stageId: 'heaven-citadel', isBoss: false, label: 'Nivel 6 · Oliver' },
  { stageNumber: 24, level: 6, enemyId: 'jomer', stageId: 'heaven-citadel', isBoss: true, label: 'JEFE NIVEL 6 · Jomer' },

  // NIVEL 7: Terecráss, Virginia -> Jefe: Sexir
  { stageNumber: 25, level: 7, enemyId: 'terecrass', stageId: 'earth-dojo', isBoss: false, label: 'Nivel 7 · Terecráss' },
  { stageNumber: 26, level: 7, enemyId: 'virginia', stageId: 'heaven-citadel', isBoss: false, label: 'Nivel 7 · Virginia' },
  { stageNumber: 27, level: 7, enemyId: 'sexir', stageId: 'heaven-citadel', isBoss: true, label: 'JEFE NIVEL 7 · Sexir' },

  // NIVEL 8: Jefes Malver y Omnyr
  { stageNumber: 28, level: 8, enemyId: 'malver', stageId: 'malver-hell', isBoss: true, label: 'JEFE NIVEL 8 · Malver (Suelo en Llamas)' },
  { stageNumber: 29, level: 8, enemyId: 'omnyr', stageId: 'omnyr-heaven', isBoss: true, label: 'JEFE NIVEL 8 · Omnyr (Gravedad Cero)' },

  // NIVEL 9: Jefe Fugui
  { stageNumber: 30, level: 9, enemyId: 'fugui', stageId: 'chaos-void', isBoss: true, label: 'JEFE NIVEL 9 · Fugui' },

  // NIVEL 10: Jefe Final Chamuz Siniestro
  { stageNumber: 31, level: 10, enemyId: 'chamuz-siniestro', stageId: 'chaos-void', isBoss: true, label: 'JEFE NIVEL 10 · Chamuz Siniestro' },
];
