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
  window.careFor = (species) => { const e = find(species); return e ? { llum: e.llum, reg: e.reg, compte: e.compte } : {}; };
  window.nameFor = (species) => find(species)?.nom || '';
})();
