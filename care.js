// Fitxes de cures generals i nom comú. La clau és el nom científic (gènere o espècie).
(() => {
  const si = 'Tòxica per a mascotes', no = 'No tòxica per a mascotes', fred = 'Protegir de les gelades';
  const indi = 'Indirecta i abundant', sec = 'Quan la terra de dalt sigui seca', poc = 'Poc: només amb la terra ben seca',
    humit = 'Terra lleugerament humida', sol = 'Sol i molta llum';
  const f = (nom, llum, reg, compte = '') => ({ nom, llum, reg, compte });
  const LIB = {
    'monstera': f('Monstera', indi, 'Quan els 2-3 cm de dalt estiguin secs', si),
    'epipremnum': f('Potos', 'Indirecta; tolera poca llum', sec, si),
    'scindapsus': f('Potos platejat', indi, sec, si),
    'philodendron': f('Filodendre', indi, sec, si),
    'syngonium': f('Singoni', indi, sec, si),
    'anthurium': f('Anturi', indi, humit, si),
    'alocasia': f('Alocàsia', indi, humit, si),
    'aglaonema': f('Aglaonema', 'Indirecta; tolera poca llum', sec, si),
    'dieffenbachia': f('Difenbàquia', indi, sec, si),
    'spathiphyllum': f('Espatifil·le', 'Indirecta', humit, si),
    'zamioculcas': f('Zamioculca', 'Indirecta; tolera poca llum', poc, si),
    'sansevieria': f('Sansevièria', 'De poca a molta llum', poc, si),
    'dracaena trifasciata': f('Sansevièria', 'De poca a molta llum', poc, si),
    'dracaena': f('Dracena', 'Indirecta', sec, si),
    'yucca': f('Iuca', sol, poc, si),
    'chlorophytum': f('Cinta', indi, sec, no),
    'calathea': f('Calatea', 'Indirecta, sense sol directe', 'Terra humida i ambient humit', no),
    'goeppertia': f('Calatea', 'Indirecta, sense sol directe', 'Terra humida i ambient humit', no),
    'maranta': f('Maranta', 'Indirecta', humit, no),
    'peperomia': f('Peperòmia', indi, sec, no),
    'pilea peperomioides': f('Pilea', indi, sec, no),
    'ficus': f('Ficus', indi, sec, si),
    'schefflera': f('Cheflera', indi, sec, si),
    'heptapleurum': f('Cheflera', indi, sec, si),
    'tradescantia': f('Tradescàntia', indi, sec, 'Pot irritar la pell de les mascotes'),
    'hedera': f('Heura', 'Indirecta o ombra clara', sec, si),
    'nephrolepis': f('Falguera', 'Indirecta', humit, no),
    'asplenium': f('Falguera niu', 'Indirecta', humit, no),
    'chamaedorea': f('Palmera de saló', 'Indirecta', humit, no),
    'dypsis': f('Areca', indi, humit, no),
    'hoya': f('Flor de cera', indi, sec),
    'aloe': f('Àloe', 'Molta llum, sol suau', poc, si),
    'aeonium': f('Aeoni', sol, 'Poc; a ple estiu, encara menys', fred),
    'crassula': f('Arbre de jade', 'Molta llum', poc, si),
    'echeveria': f('Echevèria', sol, poc, fred),
    'sedum': f('Sedum', sol, poc),
    'haworthia': f('Haworthia', indi, poc, no),
    'haworthiopsis': f('Haworthia', indi, poc, no),
    'kalanchoe': f('Kalanchoe', 'Molta llum', poc, si),
    'curio': f('Planta rosari', 'Molta llum', poc, si),
    'trichocereus': f('Cactus de Sant Pere', sol, poc, 'Punxes: lluny de mascotes'),
    'opuntia': f('Figuera de moro', 'Sol directe', poc, 'Punxes: lluny de mascotes'),
    'agave': f('Atzavara', 'Sol directe', poc, 'Punxes: lluny de mascotes'),
    'aristaloe': f('Aristaloe', 'Molta llum, sol suau', poc),
    'petrosedum': f('Crespinell', sol, poc),
    'mesembryanthemum': f('Aptènia', sol, sec),
    'plectranthus': f('Planta del diner', indi, sec),
    'mammillaria': f('Cactus', 'Sol directe', poc),
    'euphorbia': f('Eufòrbia', sol, poc, si),
    'schlumbergera': f('Cactus de Nadal', indi, sec, no),
    'phalaenopsis': f('Orquídia', indi, 'Quan el substrat sigui sec; sense entollar', no),
    'lavandula': f('Espígol', 'Sol directe', 'Quan la terra estigui seca'),
    'salvia rosmarinus': f('Romaní', 'Sol directe', 'Quan la terra estigui seca'),
    'ocimum': f('Alfàbrega', 'Molta llum i sol suau', humit),
    'mentha': f('Menta', 'Sol suau o mitja ombra', humit),
    'pelargonium': f('Gerani', 'Sol', sec, si),
    'hydrangea': f('Hortènsia', 'Mitja ombra', humit, si),
    'bougainvillea': f('Buguenvíl·lia', 'Sol directe', sec, fred),
    'citrus': f('Cítric', 'Sol directe', sec, fred),
    'olea': f('Olivera', 'Sol directe', 'Quan la terra estigui seca'),
    'rosa': f('Roser', 'Sol', sec),
    'cyclamen': f('Ciclamen', indi, humit, si),
    'euphorbia pulcherrima': f('Ponsètia', indi, sec, si),
  };
  // L'entrada més específica guanya (espècie abans que gènere).
  const find = (species) => {
    const s = (species || '').trim().toLowerCase();
    const k = Object.keys(LIB).filter((k) => s === k || s.startsWith(k + ' ')).sort((a, b) => b.length - a.length)[0];
    return k ? LIB[k] : null;
  };
  // Gats: 'si' tòxica, 'no' apta, '' sense confirmar.
  const TOXIC = ['agave', 'trichocereus', 'tradescantia', 'mentha', 'lavandula'];
  const SAFE = ['plectranthus', 'aeonium', 'hoya', 'echeveria', 'sedum', 'ocimum', 'salvia rosmarinus', 'rosa'];
  window.catFor = (species) => {
    const s = (species || '').trim().toLowerCase();
    const has = (list) => list.some((k) => s === k || s.startsWith(k + ' '));
    const c = find(species)?.compte;
    if (has(TOXIC) || c === si) return 'si';
    return has(SAFE) || c === no ? 'no' : '';
  };
  // Dies entre regs: [abril-setembre, octubre-març]. Orientatiu.
  const DAYS = {
    monstera: [7, 14], epipremnum: [7, 14], scindapsus: [8, 16], philodendron: [7, 14], syngonium: [7, 12], anthurium: [5, 9],
    alocasia: [4, 8], aglaonema: [8, 14], dieffenbachia: [7, 12], spathiphyllum: [4, 8], zamioculcas: [18, 35], sansevieria: [18, 35],
    'dracaena trifasciata': [18, 35], dracaena: [9, 16], yucca: [14, 30], chlorophytum: [6, 10], calathea: [4, 8], goeppertia: [4, 8],
    maranta: [4, 8], peperomia: [9, 16], 'pilea peperomioides': [7, 12], ficus: [7, 14], schefflera: [8, 14], heptapleurum: [8, 14],
    tradescantia: [5, 10], hedera: [5, 10], nephrolepis: [3, 6], asplenium: [4, 7], chamaedorea: [6, 10], dypsis: [6, 10], hoya: [10, 20],
    aloe: [14, 30], aristaloe: [14, 30], aeonium: [18, 14], crassula: [12, 30], echeveria: [10, 30], sedum: [10, 30], petrosedum: [10, 30],
    haworthia: [14, 30], haworthiopsis: [14, 30], kalanchoe: [10, 25], curio: [12, 25], trichocereus: [18, 45], opuntia: [18, 45],
    mammillaria: [18, 45], agave: [18, 45], euphorbia: [14, 30], 'euphorbia pulcherrima': [6, 9], schlumbergera: [7, 12],
    phalaenopsis: [7, 12], lavandula: [7, 18], 'salvia rosmarinus': [6, 14], ocimum: [2, 4], mentha: [2, 5], pelargonium: [4, 10],
    hydrangea: [2, 7], bougainvillea: [6, 18], citrus: [4, 10], olea: [10, 25], rosa: [3, 10], cyclamen: [6, 5],
    mesembryanthemum: [8, 25], plectranthus: [5, 10],
  };
  window.daysFor = (species) => {
    const s = (species || '').trim().toLowerCase();
    const k = Object.keys(DAYS).filter((k) => s === k || s.startsWith(k + ' ')).sort((a, b) => b.length - a.length)[0];
    return k ? DAYS[k] : null;
  };
  window.careFor = (species) => { const e = find(species); return e ? { llum: e.llum, reg: e.reg, compte: e.compte } : {}; };
  window.nameFor = (species) => find(species)?.nom || '';
})();
