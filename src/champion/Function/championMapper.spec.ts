import { RiotChampionData } from '../Service/RiotApiService';
import { skinsFromRiot } from './championMapper';

const data = {
  id: 'Ahri',
  key: '103',
  skins: [
    { id: '103000', num: 0, name: 'default' },
    { id: '103001', num: 1, name: 'Ahri Dynastie' },
    { id: '103086', num: 86, name: 'Ahri Dynastie (Rubis)', parentSkin: 1 },
    { id: '103087', num: 87, name: 'Ahri Dynastie (Saphir)', parentSkin: 1 },
  ],
} as unknown as RiotChampionData;

describe('skinsFromRiot', () => {
  it('range les chromas sous le skin dont ils sont la couleur', () => {
    const skins = skinsFromRiot(data);

    expect(skins.map((skin) => skin.num)).toEqual([0, 1]);
    expect(skins[0].chromas).toEqual([]);
    expect(skins[1].chromas).toEqual([
      { key: 103086, name: 'Ahri Dynastie (Rubis)', num: 86 },
      { key: 103087, name: 'Ahri Dynastie (Saphir)', num: 87 },
    ]);
  });
});
