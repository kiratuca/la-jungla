// Fitxes de cures generals. S'hi afegeixen espècies a mesura que la jungla creix.
(() => {
  const f = (llum, reg, compte) => ({ llum, reg, compte });
  const petsNo = 'Tòxica per a mascotes';
  const petsOk = 'No tòxica per a mascotes';
  window.CARE = {
    'monstera': f('Indirecta i abundant', 'Quan els 2-3 cm de dalt estiguin secs', petsNo),
    'epipremnum': f('Indirecta; tolera poca llum', 'Quan la terra de dalt sigui seca', petsNo),
    'philodendron': f('Indirecta i abundant', 'Quan la terra de dalt sigui seca', petsNo),
    'sansevieria': f('De poca a molta llum', 'Poc: només amb la terra ben seca', petsNo),
    'dracaena trifasciata': f('De poca a molta llum', 'Poc: només amb la terra ben seca', petsNo),
    'zamioculcas': f('Indirecta; tolera poca llum', 'Poc: només amb la terra ben seca', petsNo),
    'spathiphyllum': f('Indirecta', 'Terra lleugerament humida', petsNo),
    'chlorophytum': f('Indirecta i abundant', 'Quan la terra de dalt sigui seca', petsOk),
    'calathea': f('Indirecta, sense sol directe', 'Terra lleugerament humida i ambient humit', petsOk),
    'goeppertia': f('Indirecta, sense sol directe', 'Terra lleugerament humida i ambient humit', petsOk),
    'pilea peperomioides': f('Indirecta i abundant', 'Quan la terra de dalt sigui seca', petsOk),
    'ficus': f('Indirecta i abundant', 'Quan la terra de dalt sigui seca', petsNo),
    'aloe': f('Molta llum, sol suau', 'Poc: amb la terra ben seca', petsNo),
    'crassula': f('Molta llum', 'Poc: amb la terra ben seca', petsNo),
    'echeveria': f('Sol i molta llum', 'Poc: amb la terra ben seca', ''),
    'phalaenopsis': f('Indirecta i abundant', 'Quan el substrat sigui sec; sense entollar', petsOk),
    'lavandula': f('Sol directe', 'Quan la terra estigui seca', 'Pot molestar les mascotes si la mengen'),
    'pelargonium': f('Sol', 'Quan la terra de dalt sigui seca', petsNo),
    'salvia rosmarinus': f('Sol directe', 'Quan la terra estigui seca', ''),
    'ocimum': f('Molta llum i sol suau', 'Terra lleugerament humida', ''),
  };
  window.careFor = (species) => {
    const s = (species || '').toLowerCase();
    const k = Object.keys(window.CARE).find((k) => s === k || s.startsWith(k + ' '));
    return k ? { ...window.CARE[k] } : {};
  };
})();
