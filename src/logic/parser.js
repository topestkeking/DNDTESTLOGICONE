import {
    processCast,
    levelStat,
    updateEnergy,
    updateInventory,
    updateRank,
    rollDice,
    MAGIC_TYPES,
    calculateMaxEnergy
} from './engine.js';

export function parseCommand(state, input) {
    const parts = input.trim().toLowerCase().split(/\s+/);
    const action = parts[0];

    if (!action) return { error: "Empty command" };

    switch (action) {
        case 'cast': {
            // cast [magic] [level] [target?] [intent=...]
            const magic = parts[1];
            const level = parseInt(parts[2]) || 1;
            const intentPart = parts.find(p => p.startsWith('intent='));
            const intent = intentPart ? intentPart.split('=')[1] : 'neutral';

            return processCast(state, magic, level, intent);
        }

        case 'level': {
            // level [target?] [stat] [amount]
            let statIdx = 1;
            if (parts.length > 3) statIdx = 2; // skip target if present

            const stat = parts[statIdx];
            const amountStr = parts[statIdx + 1] || '+1';
            const amount = parseFloat(amountStr.replace('+', '')) || 1;

            let category = null;
            if (['strength', 'speed', 'durability'].includes(stat)) category = 'physical';
            else if (MAGIC_TYPES.PRIMARY[stat] || MAGIC_TYPES.SECONDARY[stat] || MAGIC_TYPES.TERTIARY[stat]) category = 'magic';
            else if (['archery', 'melee', 'shield', 'handtohand'].includes(stat)) category = 'weapon';

            if (!category) return { error: `Unknown stat: ${stat}` };

            const newState = levelStat(state, category, stat, amount);
            return { state: newState, message: `Leveled ${stat} by ${amount}.` };
        }

        case 'energy': {
            // energy [set] [value] or energy [value]
            if (parts[1] === 'set') {
                const val = parseFloat(parts[2]) || 0;
                const newState = { ...state, currentEnergy: val };
                return { state: newState, message: `Energy set to ${val}.` };
            }
            const valStr = parts[1];
            if (!valStr) return { error: "Energy needs a value (+10, -10, etc)" };
            const amount = parseFloat(valStr.replace('+', '')) || 0;
            const newState = updateEnergy(state, amount);
            return { state: newState, message: `Energy updated by ${amount}.` };
        }

        case 'give': {
            // give [target?] [item] [quantity]
            let itemIdx = 1;
            if (parts.length > 3) itemIdx = 2;

            const item = parts[itemIdx];
            const quantity = parseFloat(parts[itemIdx + 1]) || 1;
            const newState = updateInventory(state, item, quantity);
            return { state: newState, message: `Added ${quantity} ${item} to inventory.` };
        }

        case 'take': {
            let itemIdx = 1;
            if (parts.length > 3) itemIdx = 2;
            const item = parts[itemIdx];
            const quantity = parseFloat(parts[itemIdx + 1]) || 1;
            const newState = updateInventory(state, item, -quantity);
            return { state: newState, message: `Removed ${quantity} ${item} from inventory.` };
        }

        case 'roll': {
            const diceExpr = parts[1] || 'd20';
            const modifier = parts[2] ? parseFloat(parts[2].replace('+', '')) : 0;
            const [count, sides] = diceExpr.includes('d') ? diceExpr.split('d').map(n => parseInt(n) || 1) : [1, 20];
            let total = 0;
            for (let i = 0; i < (count || 1); i++) total += rollDice(sides || 20);
            return { message: `Rolled ${diceExpr}${modifier ? ' +' + modifier : ''}: ${total + modifier}` };
        }

        case 'rank': {
            const subAction = parts[1];
            let delta = 0;
            if (subAction === 'up') delta = 1;
            else if (subAction === 'down') delta = -1;
            else if (!isNaN(parseInt(subAction))) {
                const newState = { ...state, rankIndex: parseInt(subAction) };
                return { state: newState, message: `Rank set to ${subAction}.` };
            }

            const newState = updateRank(state, delta);
            return { state: newState, message: `Rank updated.` };
        }

        case 'endbattle': {
            let newState = { ...state, stats: { ...state.stats } };
            Object.keys(newState.stats).forEach(stat => {
                newState.stats[stat] = Math.min(100, newState.stats[stat] + 1);
            });
            return { state: newState, message: "Battle ended. +1 to all physical stats." };
        }

        default:
            return { error: `Unknown command: ${action}` };
    }
}
