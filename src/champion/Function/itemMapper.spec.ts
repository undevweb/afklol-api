import { LocaleEnum } from '../Enum/LocaleEnum';
import { RiotItemData } from '../Service/RiotApiService';
import { itemFromRiot, itemStatsFromDescription, itemTranslationFromRiot, summonersRiftItems } from './itemMapper';

const stats = (lines: string) => `<mainText><stats>${lines}</stats><br><br><passive>X</passive><br>text</mainText>`;

describe('itemStatsFromDescription', () => {
  it('lit ce que le champ `stats` de Data Dragon oublie (Infinity Edge : dégâts critiques)', () => {
    expect(
      itemStatsFromDescription(
        stats(
          '<attention>75</attention> Attack Damage<br><attention>25%</attention> Critical Strike Chance' +
            '<br><attention>30%</attention> Critical Strike Damage',
        ),
      ),
    ).toEqual({ attackDamage: 75, critChance: 25, critDamage: 30 });
  });

  it('distingue pénétration en % et à plat, et vitesse de déplacement', () => {
    expect(
      itemStatsFromDescription(
        stats('<attention>35</attention> Attack Damage<br><attention>35%</attention> Armor Penetration'),
      ),
    ).toEqual({ attackDamage: 35, armorPenetrationPercent: 35 });
    expect(
      itemStatsFromDescription(
        stats('<attention>95</attention> Ability Power<br><attention>40%</attention> Magic Penetration'),
      ),
    ).toEqual({ abilityPower: 95, magicPenetrationPercent: 40 });
    expect(itemStatsFromDescription(stats('<attention>15</attention> Magic Penetration'))).toEqual({
      magicPenetrationFlat: 15,
    });
    expect(
      itemStatsFromDescription(stats('<attention>45</attention> Move Speed<br><attention>4%</attention> Move Speed')),
    ).toEqual({ moveSpeedFlat: 45, moveSpeedPercent: 4 });
  });

  it('lit hâte, létalité, vampirisme et décimaux', () => {
    expect(
      itemStatsFromDescription(
        stats(
          '<attention>20</attention> Ability Haste<br><attention>10</attention> Lethality' +
            '<br><attention>7%</attention> Life Steal<br><attention>2.5%</attention> Omnivamp',
        ),
      ),
    ).toEqual({ abilityHaste: 20, lethality: 10, lifeSteal: 7, omnivamp: 2.5 });
  });

  it('ignore un libellé inconnu et une description sans bloc stats', () => {
    expect(itemStatsFromDescription(stats('<attention>9</attention> Quelque chose'))).toEqual({});
    expect(itemStatsFromDescription('<mainText>rien</mainText>')).toEqual({});
    expect(itemStatsFromDescription('')).toEqual({});
  });
});

const data = {
  name: 'Infinity Edge',
  description: stats('<attention>75</attention> Attack Damage'),
  plaintext: 'accroche',
  image: { full: '3031.png' },
  gold: { base: 725, total: 3500, sell: 2450, purchasable: true },
  tags: ['Damage'],
  from: ['1038', '1037'],
  into: ['9'],
  maps: { '11': true },
} as RiotItemData;

describe('itemFromRiot', () => {
  it('ne garde que les champs communs aux langues', () => {
    expect(itemFromRiot('3031', data, '16.23.1')).toEqual({
      key: 3031,
      image: 'https://ddragon.leagueoflegends.com/cdn/16.23.1/img/item/3031.png',
      gold: { base: 725, total: 3500, sell: 2450 },
      purchasable: true,
      tags: ['Damage'],
      from: [1038, 1037],
      into: [9],
      stats: { attackDamage: 75 },
      requiredChampion: null,
    });
  });

  it('tolère les listes absentes', () => {
    const { tags, from, into } = itemFromRiot('1', { ...data, tags: undefined, from: undefined, into: undefined }, 'v');

    expect([tags, from, into]).toEqual([[], [], []]);
  });
});

describe('itemTranslationFromRiot', () => {
  it('porte les textes dans la langue donnée', () => {
    expect(itemTranslationFromRiot(data, LocaleEnum.DE)).toEqual({
      locale: 'de',
      name: 'Infinity Edge',
      plaintext: 'accroche',
      description: data.description,
    });
  });
});

describe('summonersRiftItems', () => {
  it('écarte les objets des autres cartes', () => {
    const rift = { ...data, maps: { '11': true } };
    const aram = { ...data, maps: { '11': false, '12': true } };

    expect(summonersRiftItems({ '1': rift, '2': aram, '3': { ...data, maps: undefined } }).map(([id]) => id)).toEqual([
      '1',
    ]);
  });
});
