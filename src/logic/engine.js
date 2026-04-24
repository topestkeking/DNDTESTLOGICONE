export const RANKS = [
  "Soldier",
  "Captain",
  "Sergeant",
  "II Commander",
  "I Commander",
  "Ephraim",
  "Arch Ephraim",
  "Dominus De Luxe"
];

export const MAGIC_TYPES = {
  PRIMARY: {
    fire: { name: "Fire", extremus: "Magma", max: 20 },
    water: { name: "Water", extremus: "Ice", max: 20 },
    wind: { name: "Wind", extremus: "Gravity/Flying", max: 20 },
  },
  SECONDARY: {
    gas: { name: "Gas", types: ["fire", "water"], max: 40 },
    energy: { name: "Energy", types: ["fire", "wind"], max: 40 },
    environmental: { name: "Environmental", types: ["water", "wind"], max: 40 },
  },
  TERTIARY: {
    resplendent: { name: "Resplendent", types: ["fire", "water", "wind"], max: 100 },
  }
};

export const SPELL_STATS = {
  PRIMARY: {
    light: { energy: 30, damage: 30 },
    medium: { energy: 50, damage: 60 },
    heavy: { energy: 70, damage: 100 },
    extremus: { energy: "all", damage: 300 },
  },
  SECONDARY: {
    light: { energy: 200, damage: 100 },
    medium: { energy: 200, damage: 170 },
    heavy: { energy: 400, damage: 250 },
    extremus: { energy: "all", damage: 750 },
  },
  TERTIARY: {
    light: { energy: 500, damage: 500 },
    medium: { energy: 700, damage: 800 },
    heavy: { energy: 1000, damage: 1500 },
    extremus: { energy: "all", damage: 5000 },
  }
};

export const INITIAL_STATE = {
  name: "New Player",
  rankIndex: 0,
  stats: {
    strength: 10,
    speed: 10,
    durability: 10,
  },
  weaponSkills: {
    archery: 0,
    melee: 0,
    shield: 0,
    handToHand: 0,
  },
  magic: {
    fire: 0,
    water: 0,
    wind: 0,
    gas: 0,
    energy: 0,
    environmental: 0,
    resplendent: 0,
  },
  inventory: [],
  currentEnergy: 100,
  maxEnergyBase: 100,
};

export function calculateMaxEnergy(state) {
  const magicLevels = Object.values(state.magic).reduce((a, b) => a + b, 0);
  return state.maxEnergyBase + (magicLevels * 10);
}

export function updateEnergy(state, delta) {
  const newState = { ...state };
  const max = calculateMaxEnergy(newState);
  newState.currentEnergy = Math.min(max, Math.max(0, newState.currentEnergy + delta));
  return newState;
}

export function rollDice(sides = 20) {
  return Math.floor(Math.random() * sides) + 1;
}

export function getMagicTier(magicType) {
  if (MAGIC_TYPES.PRIMARY[magicType]) return "PRIMARY";
  if (MAGIC_TYPES.SECONDARY[magicType]) return "SECONDARY";
  if (MAGIC_TYPES.TERTIARY[magicType]) return "TERTIARY";
  return null;
}

export function levelStat(state, category, stat, amount) {
  const newState = { ...state };
  if (category === "physical") {
    newState.stats[stat] = Math.min(100, (newState.stats[stat] || 0) + amount);
  } else if (category === "magic") {
    const tier = getMagicTier(stat);
    const max = MAGIC_TYPES[tier]?.[stat]?.max || 100;
    newState.magic[stat] = Math.min(max, (newState.magic[stat] || 0) + amount);
  } else if (category === "weapon") {
    newState.weaponSkills[stat] = (newState.weaponSkills[stat] || 0) + amount;
  }
  return newState;
}

export function updateInventory(state, item, amount = 1) {
    const newState = { ...state, inventory: [...state.inventory] };
    const index = newState.inventory.findIndex(i => i.name.toLowerCase() === item.toLowerCase());
    if (index >= 0) {
        newState.inventory[index].quantity += amount;
        if (newState.inventory[index].quantity <= 0) {
            newState.inventory.splice(index, 1);
        }
    } else if (amount > 0) {
        // Basic item property logic
        let properties = {};
        const lowerItem = item.toLowerCase();
        if (lowerItem.includes("helm")) properties = { durability: 2 };
        else if (lowerItem.includes("breastplate")) properties = { durability: 5 };
        else if (lowerItem.includes("greaves")) properties = { durability: 3 };
        else if (lowerItem.includes("boots")) properties = { speed: 2 };
        else if (lowerItem.includes("potion")) properties = { heal: 50 };

        newState.inventory.push({ name: item, quantity: amount, properties });
    }
    return newState;
}

export function updateRank(state, delta) {
    const newState = { ...state };
    newState.rankIndex = Math.min(RANKS.length - 1, Math.max(0, newState.rankIndex + delta));
    return newState;
}

export function processCast(state, magicType, level, intent = "neutral") {
  const tier = getMagicTier(magicType);
  if (!tier) return { error: `Invalid magic type: ${magicType}` };

  const spellLevelName = ["light", "medium", "heavy", "extremus"][level - 1] || "light";

  if (spellLevelName === "extremus") {
      if (state.magic[magicType] < 19) {
          return { error: `Need at least 19 skill in ${magicType} to perform Extremus!` };
      }
  }

  const spellStats = SPELL_STATS[tier][spellLevelName];

  let energyCost = spellStats.energy;
  if (energyCost === "all") energyCost = state.currentEnergy;

  if (intent === "abyss") {
    energyCost = Math.floor(energyCost * 0.7); // Abyss makes spells easier to cast
  }

  if (state.currentEnergy < energyCost) {
    return { error: "Not enough energy!" };
  }

  const roll = rollDice(20);
  let skillGained = 0;
  if (roll >= 10) {
    skillGained = 1;
  }

  // Combinations check (if secondary or tertiary)
  let combinationFailed = false;
  if (tier === "SECONDARY") {
    const deps = MAGIC_TYPES.SECONDARY[magicType].types;
    const canCombine = deps.every(d => state.magic[d] >= 15);
    if (!canCombine || rollDice(100) > 40) { // 40% success chance for simplicity
        combinationFailed = true;
    }
  } else if (tier === "TERTIARY") {
      const deps = MAGIC_TYPES.TERTIARY[magicType].types;
      const canCombine = deps.every(d => state.magic[d] >= 20);
      if (!canCombine || rollDice(100) > 20) { // 20% success chance for tertiary
          combinationFailed = true;
      }
  }

  const newState = { ...state };
  newState.currentEnergy -= energyCost;

  let message = `Casted ${magicType} ${spellLevelName} (Roll: ${roll}).`;
  if (combinationFailed) {
      message += " Combination failed!";
  } else if (skillGained > 0) {
      const max = MAGIC_TYPES[tier][magicType]?.max || 100;
      newState.magic[magicType] = Math.min(max, (newState.magic[magicType] || 0) + skillGained);
      message += ` Gained 1 skill point in ${magicType}.`;
  }

  let damage = spellStats.damage;
  if (intent === "heaven") damage = Math.floor(damage * 1.2); // Heaven can be stronger

  return { state: newState, message, damage, roll };
}
