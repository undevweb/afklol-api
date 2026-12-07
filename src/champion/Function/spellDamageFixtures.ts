/* eslint-disable max-len -- extraits de fichiers réels, lignes longues voulues */
/** Extraits réduits de vrais fichiers CommunityDragon (patch 16.23) et de Data Dragon, pour tester le mapper. */
export const SPELL_FIXTURES = {
  AatroxQ: {
    apiName: 'aatrox',
    spell: {
      id: 'AatroxQ',
      tooltip:
        'Aatrox slams his greatsword, dealing <physicalDamage>{{ qdamage }} physical damage</physicalDamage>. If they are hit on the edge, they are briefly <status>Knocked Up</status> and they take <physicalDamage>{{ qedgedamage }}</physicalDamage> instead. This Ability can be <recast>Recast</recast> twice, each one changing shape and dealing 25% more damage than the previous one.{{ spellmodifierdescriptionappend }}',
      maxrank: 5,
    },
    file: {
      'Characters/Aatrox/Spells/AatroxQAbility/AatroxQ': {
        mSpell: {
          DataValues: [
            {
              name: 'QBaseDamage',
              values: [-5, 10, 25, 40, 55, 70, 85],
            },
            {
              name: 'QTotalADRatio',
              values: [0.524999976, 0.600000024, 0.675000012, 0.75, 0.824999988, 0.899999976, 0.975000024],
            },
            {
              name: 'QSweetSpotBonus',
              values: [0.75, 0.75, 0.75, 0.75, 0.75, 0.75, 0.75],
            },
            {
              name: 'QKnockupDuration',
              values: [0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25],
            },
            {
              name: 'QRampBonus',
              values: [0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25],
            },
            {
              name: 'QMonsterBonus',
              values: [25, 25, 25, 25, 25, 25, 25],
            },
            {
              name: 'QExtensionTime',
              values: [4, 4, 4, 4, 4, 4, 4],
            },
          ],
          mSpellCalculations: {
            QDamage: {
              mFormulaParts: [
                {
                  mDataValue: 'QBaseDamage',
                  __type: 'NamedDataValueCalculationPart',
                },
                {
                  mStat: 2,
                  mDataValue: 'QTotalADRatio',
                  __type: 'StatByNamedDataValueCalculationPart',
                },
              ],
              __type: 'GameCalculation',
            },
            QMinionDamage: {
              mExpandedTooltipCalculationDisplay: 5,
              mFormulaParts: [
                {
                  mLevel1Value: 0.550000012,
                  mBreakpoints: [
                    {
                      mLevel: 6,
                      mAdditionalBonusAtThisLevel: 0.0500000007,
                      __type: 'Breakpoint',
                    },
                    {
                      mLevel: 11,
                      mAdditionalBonusAtThisLevel: 0.0500000007,
                      __type: 'Breakpoint',
                    },
                    {
                      mLevel: 16,
                      mAdditionalBonusAtThisLevel: 0.0500000007,
                      __type: 'Breakpoint',
                    },
                    {
                      mLevel: 21,
                      mAdditionalBonusAtThisLevel: 0.0500000007,
                      __type: 'Breakpoint',
                    },
                    {
                      mLevel: 26,
                      mAdditionalBonusAtThisLevel: 0.0500000007,
                      __type: 'Breakpoint',
                    },
                  ],
                  __type: 'ByCharLevelBreakpointsCalculationPart',
                },
              ],
              mDisplayAsPercent: true,
              __type: 'GameCalculation',
            },
            QEdgeDamage: {
              mMultiplier: {
                mSubparts: [
                  {
                    mNumber: 1,
                    __type: 'NumberCalculationPart',
                  },
                  {
                    mDataValue: 'QSweetSpotBonus',
                    __type: 'NamedDataValueCalculationPart',
                  },
                ],
                __type: 'SumOfSubPartsCalculationPart',
              },
              mSimpleTooltipCalculationDisplay: 6,
              tooltipOnly: true,
              mModifiedGameCalculation: 'QDamage',
              __type: 'GameCalculationModified',
            },
          },
        },
      },
    },
  },
  AnnieQ: {
    apiName: 'annie',
    spell: {
      id: 'AnnieQ',
      tooltip:
        'Annie hurls a fireball, dealing <magicDamage>{{ totaldamage }} magic damage</magicDamage>. If the target dies, Annie refunds the Mana cost and reduces the Cooldown by 50%.{{ spellmodifierdescriptionappend }}',
      maxrank: 5,
    },
    file: {
      'Characters/Annie/Spells/AnnieQAbility/AnnieQ': {
        mSpell: {
          DataValues: [
            {
              name: 'BaseDamage',
              values: [35, 80, 125, 170, 215, 260, 305],
            },
            {
              name: 'APRatio',
              values: [0.800000012, 0.800000012, 0.800000012, 0.800000012, 0.800000012, 0.800000012, 0.800000012],
            },
          ],
          mSpellCalculations: {
            TotalDamage: {
              mFormulaParts: [
                {
                  mDataValue: 'BaseDamage',
                  __type: 'NamedDataValueCalculationPart',
                },
                {
                  mDataValue: 'APRatio',
                  __type: 'StatByNamedDataValueCalculationPart',
                },
              ],
              __type: 'GameCalculation',
            },
          },
        },
      },
    },
  },
  GarenE: {
    apiName: 'garen',
    spell: {
      id: 'GarenE',
      tooltip:
        'Garen rapidly spins his sword for {{ duration }} seconds, dealing <physicalDamage>{{ totaldamage }} physical damage</physicalDamage> {{ f1 }} times over the duration. The nearest enemy takes <physicalDamage>{{ nearestenemybonus*100 }}% increased damage</physicalDamage>. Champions hit by {{ stackstoshred }} strikes lose <scaleArmor>{{ shredamount*100 }}% Armor</scaleArmor> for {{ shredduration }} seconds.<br /><br /><recast>Recast</recast>: Garen ends this Ability early.{{ spellmodifierdescriptionappend }}',
      maxrank: 5,
    },
    file: {
      'Characters/Garen/Spells/GarenEAbility/GarenE': {
        mSpell: {
          DataValues: [
            {
              name: 'NumTicks',
              values: [7, 7, 7, 7, 7, 7, 7],
            },
            {
              name: 'ASPerTick',
              values: [0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25],
            },
            {
              name: 'BaseDamagePerTick',
              values: [1, 4, 7, 10, 13, 16, 19],
            },
            {
              name: 'ADRatioPerTick',
              values: [0.370000005, 0.400000006, 0.430000007, 0.460000008, 0.49000001, 0.519999981, 0.550000012],
            },
            {
              name: 'ShredDuration',
              values: [6, 6, 6, 6, 6, 6, 6],
            },
            {
              name: 'StacksToShred',
              values: [6, 6, 6, 6, 6, 6, 6],
            },
            {
              name: 'Duration',
              values: [3, 3, 3, 3, 3, 3, 3],
            },
            {
              name: 'ShredAmount',
              values: [0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25],
            },
            {
              name: 'NearestEnemyBonus',
              values: [0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25],
            },
            {
              name: 'CritMod',
              values: [0.300000012, 0.300000012, 0.300000012, 0.300000012, 0.300000012, 0.300000012, 0.300000012],
            },
          ],
          mSpellCalculations: {
            TotalDamage: {
              mFormulaParts: [
                {
                  mDataValue: 'BaseDamagePerTick',
                  __type: 'NamedDataValueCalculationPart',
                },
                {
                  mStat: 2,
                  mDataValue: 'ADRatioPerTick',
                  __type: 'StatByNamedDataValueCalculationPart',
                },
              ],
              __type: 'GameCalculation',
            },
            CriticalDamage: {
              mMultiplier: {
                mSubparts: [
                  {
                    mNumber: 1,
                    __type: 'NumberCalculationPart',
                  },
                  {
                    mPart1: {
                      mDataValue: 'CritMod',
                      __type: 'NamedDataValueCalculationPart',
                    },
                    mPart2: {
                      mSubparts: [
                        {
                          mStat: 9,
                          mCoefficient: 1,
                          __type: 'StatByCoefficientCalculationPart',
                        },
                        {
                          mNumber: -1,
                          __type: 'NumberCalculationPart',
                        },
                      ],
                      __type: 'SumOfSubPartsCalculationPart',
                    },
                    __type: 'ProductOfSubPartsCalculationPart',
                  },
                ],
                __type: 'SumOfSubPartsCalculationPart',
              },
              mModifiedGameCalculation: 'TotalDamage',
              __type: 'GameCalculationModified',
            },
            NumberOfStrikes: {
              mFormulaParts: [
                {
                  mDataValue: 'NumTicks',
                  __type: 'NamedDataValueCalculationPart',
                },
              ],
              __type: 'GameCalculation',
            },
          },
        },
      },
    },
  },
  DariusExecute: {
    apiName: 'darius',
    spell: {
      id: 'DariusExecute',
      tooltip:
        'Darius leaps to an enemy and strikes a lethal blow, dealing <trueDamage>{{ damage }} true damage</trueDamage>. For each <keywordMajor>Hemorrhage</keywordMajor> on the target, this Ability deals an additional {{ rdamagepercentperhemostack*100 }}% damage, up to a max of <trueDamage>{{ maximumdamage }} damage</trueDamage>.<br /><br />If this kills the target, Darius may <recast>Recast</recast> this Ability once within {{ rrecastduration }} seconds. At rank 3, this Ability has no Mana cost and kills refresh the Cooldown completely.{{ spellmodifierdescriptionappend }}',
      maxrank: 3,
    },
    file: {
      'Characters/Darius/Spells/DariusExecuteAbility/DariusExecute': {
        mSpell: {
          DataValues: [
            {
              name: 'RBaseDamage',
              values: [0, 125, 250, 375, 500, 625, 750],
            },
            {
              name: 'RDamagePercentPerHemoStack',
              values: [0.200000003, 0.200000003, 0.200000003, 0.200000003, 0.200000003, 0.200000003, 0.200000003],
            },
            {
              name: 'RRecastDuration',
              values: [20, 20, 20, 20, 20, 20, 20],
            },
          ],
          mSpellCalculations: {
            Damage: {
              mFormulaParts: [
                {
                  mDataValue: 'RBaseDamage',
                  __type: 'NamedDataValueCalculationPart',
                },
                {
                  mStat: 2,
                  mStatFormula: 2,
                  mCoefficient: 0.75,
                  __type: 'StatByCoefficientCalculationPart',
                },
              ],
              __type: 'GameCalculation',
            },
            MaximumDamage: {
              mMultiplier: {
                mNumber: 2,
                __type: 'NumberCalculationPart',
              },
              tooltipOnly: true,
              mModifiedGameCalculation: 'Damage',
              __type: 'GameCalculationModified',
            },
          },
        },
      },
    },
  },
  EkkoW: {
    apiName: 'ekko',
    spell: {
      id: 'EkkoW',
      tooltip:
        "<spellPassive>Passive:</spellPassive> Ekko's Attacks against enemies below {{ belowhealththreshold*100 }}% Health deal <magicDamage>{{ missinghealthpercent }} missing Health magic damage</magicDamage>.<br /><br /><spellActive>Active:</spellActive> Ekko launches a chronosphere lasting {{ slowzoneduration }} seconds after a delay that <status>Slows</status> enemies inside by {{ slowpercent }}%. If Ekko enters the sphere, he detonates it, <status>Stunning</status> for {{ stunduration }} seconds and gaining <shield>{{ totalshield }} Shield</shield>.{{ spellmodifierdescriptionappend }}",
      maxrank: 5,
    },
    file: {
      'Characters/Ekko/Spells/EkkoWAbility/EkkoW': {
        mSpell: {
          DataValues: [
            {
              name: 'BaseOnHitDamage',
              values: [3, 3, 3, 3, 3, 3, 3],
            },
            {
              name: 'BelowHealthThreshold',
              values: [0.300000012, 0.300000012, 0.300000012, 0.300000012, 0.300000012, 0.300000012, 0.300000012],
            },
            {
              name: 'OnHitMinMinionDamage',
              values: [15, 15, 15, 15, 15, 15, 15],
            },
            {
              name: 'OnHitMaxMinionDamage',
              values: [150, 150, 150, 150, 150, 150, 150],
            },
            {
              name: 'AoERadius',
              values: [375, 375, 375, 375, 375, 375, 375],
            },
            {
              name: 'StunDuration',
              values: [2.25, 2.25, 2.25, 2.25, 2.25, 2.25, 2.25],
            },
            {
              name: 'ShieldBase',
              values: [80, 100, 120, 140, 160, 180, 200],
            },
            {
              name: 'SlowZoneDuration',
              values: [1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5],
            },
            {
              name: 'DelayBeforeDetonation',
              values: [3, 3, 3, 3, 3, 3, 3],
            },
            {
              name: 'DelayBeforeEnemyCanSee',
              values: [2, 2, 2, 2, 2, 2, 2],
            },
            {
              name: 'SlowPercent',
              values: [40, 40, 40, 40, 40, 40, 40],
            },
          ],
          mSpellCalculations: {
            MissingHealthPercent: {
              mMultiplier: {
                mNumber: 0.00999999978,
                __type: 'NumberCalculationPart',
              },
              mFormulaParts: [
                {
                  mDataValue: 'BaseOnHitDamage',
                  __type: 'NamedDataValueCalculationPart',
                },
                {
                  mCoefficient: 0.0299999993,
                  __type: 'StatByCoefficientCalculationPart',
                },
              ],
              mDisplayAsPercent: true,
              __type: 'GameCalculation',
            },
            TotalShield: {
              mFormulaParts: [
                {
                  mDataValue: 'ShieldBase',
                  __type: 'NamedDataValueCalculationPart',
                },
                {
                  mCoefficient: 1.5,
                  __type: 'StatByCoefficientCalculationPart',
                },
              ],
              __type: 'GameCalculation',
            },
            '{79b6144b}': {
              mMultiplier: {
                '{a8cb9c14}': true,
                mStat: 15,
                mCoefficient: 1,
                __type: 'StatByCoefficientCalculationPart',
              },
              DamageType: 1,
              mModifiedGameCalculation: 'MissingHealthPercent',
              __type: 'GameCalculationModified',
            },
          },
        },
      },
    },
  },
  Landslide: {
    apiName: 'malphite',
    spell: {
      id: 'Landslide',
      tooltip:
        'Malphite slams the ground, dealing <magicDamage>{{ edamagecalc }} magic damage</magicDamage> and reducing <attackSpeed>Attack Speed by {{ asreduction }}%</attackSpeed> for {{ duration }} seconds.{{ spellmodifierdescriptionappend }}',
      maxrank: 5,
    },
    file: {
      'Characters/Malphite/Spells/LandslideAbility/Landslide': {
        mSpell: {
          DataValues: [
            {
              name: 'BaseDamage',
              values: [25, 60, 95, 130, 165, 200, 235],
            },
            {
              name: 'ASReduction',
              values: [25, 30, 35, 40, 45, 50, 55],
            },
            {
              name: 'Duration',
              values: [3, 3, 3, 3, 3, 3, 3],
            },
          ],
          mSpellCalculations: {
            EDamageCalc: {
              mFormulaParts: [
                {
                  mDataValue: 'BaseDamage',
                  __type: 'NamedDataValueCalculationPart',
                },
                {
                  mStat: 1,
                  mCoefficient: 0.400000006,
                  __type: 'StatByCoefficientCalculationPart',
                },
                {
                  mCoefficient: 0.600000024,
                  __type: 'StatByCoefficientCalculationPart',
                },
              ],
              __type: 'GameCalculation',
            },
          },
        },
      },
    },
  },
  KaisaQ: {
    apiName: 'kaisa',
    spell: {
      id: 'KaisaQ',
      tooltip:
        "Kai'Sa launches {{ e2 }} missiles that split among nearby enemies, each dealing <physicalDamage>{{ totalindividualmissiledamage }} physical damage</physicalDamage>, up to a maximum of {{ maxdamagedisplay }}. Additional missile hits on champions or monsters deal {{ extrahitreduction*100 }}% damage.<br /><br /><keywordMajor>Evolved</keywordMajor>: Kai'Sa instead fires {{ e7 }} missiles.<br />Current: <physicalDamage>{{ f11.1 }}/{{ e6 }} Bonus Attack Damage</physicalDamage>{{ spellmodifierdescriptionappend }}",
      maxrank: 5,
    },
    file: {
      'Characters/Kaisa/Spells/KaisaQAbility/KaisaQ': {
        mSpell: {
          DataValues: [
            {
              name: 'MaxDamage',
              values: [56.25, 90, 123.75, 157.5, 191.25, 225, 258.75],
            },
            {
              name: 'MaxDamageNL',
              values: [90, 123.75, 157.5, 191.25, 225, 258.75, 292.5],
            },
            {
              name: 'MaxDamageEvolved',
              values: [93.75, 150, 206.25, 262.5, 318.75, 375, 431.25],
            },
            {
              name: 'MaxDamageEvolvedNL',
              values: [150, 206.25, 262.5, 318.75, 375, 431.25, 487.5],
            },
            {
              name: 'BonusADRatio',
              values: [0.550000012, 0.550000012, 0.550000012, 0.550000012, 0.550000012, 0.550000012, 0.550000012],
            },
            {
              name: 'APRatio',
              values: [0.200000003, 0.200000003, 0.200000003, 0.200000003, 0.200000003, 0.200000003, 0.200000003],
            },
            {
              name: 'BaseDamage',
              values: [25, 40, 55, 70, 85, 100, 115],
            },
            {
              name: 'ExtraHitReduction',
              values: [0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25],
            },
            {
              name: 'MinionDamageMultiplier',
              values: [2, 2, 2, 2, 2, 2, 2],
            },
            {
              name: 'MinionHPThreshold',
              values: [0.349999994, 0.349999994, 0.349999994, 0.349999994, 0.349999994, 0.349999994, 0.349999994],
            },
          ],
          mSpellCalculations: {
            MaxDamageTotal: {
              mFormulaParts: [
                {
                  mSubparts: [
                    {
                      mSubparts: [
                        {
                          mSubparts: [
                            {
                              mDataValue: 'BaseDamage',
                              __type: 'NamedDataValueCalculationPart',
                            },
                            {
                              mStat: 2,
                              mStatFormula: 2,
                              mDataValue: 'BonusADRatio',
                              __type: 'StatByNamedDataValueCalculationPart',
                            },
                            {
                              mDataValue: 'APRatio',
                              __type: 'StatByNamedDataValueCalculationPart',
                            },
                          ],
                          __type: 'SumOfSubPartsCalculationPart',
                        },
                      ],
                      __type: 'SumOfSubPartsCalculationPart',
                    },
                    {
                      mPart1: {
                        mPart1: {
                          mSubparts: [
                            {
                              mDataValue: 'BaseDamage',
                              __type: 'NamedDataValueCalculationPart',
                            },
                            {
                              mStat: 2,
                              mStatFormula: 2,
                              mDataValue: 'BonusADRatio',
                              __type: 'StatByNamedDataValueCalculationPart',
                            },
                            {
                              mDataValue: 'APRatio',
                              __type: 'StatByNamedDataValueCalculationPart',
                            },
                          ],
                          __type: 'SumOfSubPartsCalculationPart',
                        },
                        mPart2: {
                          mNumber: 5,
                          __type: 'NumberCalculationPart',
                        },
                        __type: 'ProductOfSubPartsCalculationPart',
                      },
                      mPart2: {
                        mDataValue: 'ExtraHitReduction',
                        __type: 'NamedDataValueCalculationPart',
                      },
                      __type: 'ProductOfSubPartsCalculationPart',
                    },
                  ],
                  __type: 'SumOfSubPartsCalculationPart',
                },
              ],
              __type: 'GameCalculation',
            },
            '{b2bd0d2f}': {
              mFormulaParts: [
                {
                  mSubparts: [
                    {
                      mSubparts: [
                        {
                          mSubparts: [
                            {
                              mDataValue: 'BaseDamage',
                              __type: 'NamedDataValueCalculationPart',
                            },
                            {
                              mStat: 2,
                              mStatFormula: 2,
                              mDataValue: 'BonusADRatio',
                              __type: 'StatByNamedDataValueCalculationPart',
                            },
                            {
                              mDataValue: 'APRatio',
                              __type: 'StatByNamedDataValueCalculationPart',
                            },
                          ],
                          __type: 'SumOfSubPartsCalculationPart',
                        },
                      ],
                      __type: 'SumOfSubPartsCalculationPart',
                    },
                    {
                      mPart1: {
                        mPart1: {
                          mSubparts: [
                            {
                              mDataValue: 'BaseDamage',
                              __type: 'NamedDataValueCalculationPart',
                            },
                            {
                              mStat: 2,
                              mStatFormula: 2,
                              mDataValue: 'BonusADRatio',
                              __type: 'StatByNamedDataValueCalculationPart',
                            },
                            {
                              mDataValue: 'APRatio',
                              __type: 'StatByNamedDataValueCalculationPart',
                            },
                          ],
                          __type: 'SumOfSubPartsCalculationPart',
                        },
                        mPart2: {
                          mNumber: 11,
                          __type: 'NumberCalculationPart',
                        },
                        __type: 'ProductOfSubPartsCalculationPart',
                      },
                      mPart2: {
                        mDataValue: 'ExtraHitReduction',
                        __type: 'NamedDataValueCalculationPart',
                      },
                      __type: 'ProductOfSubPartsCalculationPart',
                    },
                  ],
                  __type: 'SumOfSubPartsCalculationPart',
                },
              ],
              __type: 'GameCalculation',
            },
            MaxDamageDisplay: {
              mSimpleTooltipCalculationDisplay: 5,
              mExpandedTooltipCalculationDisplay: 5,
              mDefaultGameCalculation: 'MaxDamageTotal',
              mConditionalGameCalculation: '{b2bd0d2f}',
              mConditionalCalculationRequirements: {
                mBuffName: '{89ae79fa}',
                __type: 'HasBuffCastRequirement',
              },
              __type: 'GameCalculationConditional',
            },
            TotalIndividualMissileDamage: {
              tooltipOnly: true,
              mFormulaParts: [
                {
                  mDataValue: 'BaseDamage',
                  __type: 'NamedDataValueCalculationPart',
                },
                {
                  mStat: 2,
                  mStatFormula: 2,
                  mDataValue: 'BonusADRatio',
                  __type: 'StatByNamedDataValueCalculationPart',
                },
                {
                  mDataValue: 'APRatio',
                  __type: 'StatByNamedDataValueCalculationPart',
                },
              ],
              __type: 'GameCalculation',
            },
          },
        },
      },
    },
  },
  JinxQ: {
    apiName: 'jinx',
    spell: {
      id: 'JinxQ',
      tooltip:
        "Jinx swaps weapons between Fishbones the rocket launcher and Pow-Pow the minigun.<br /><br />While using the rocket launcher, Jinx's Attacks deal <physicalDamage>{{ rocketdamage }} physical damage</physicalDamage> to the target and nearby enemies, gain {{ rocketbonusrange }} range, cost Mana, and scale {{ rocketaspdpenalty*100 }}% less with bonus Attack Speed.<br /><br />While using the minigun, Jinx's Attacks grant <attackSpeed>Attack Speed</attackSpeed> for {{ minigunattackspeedduration }} seconds, stacking up to {{ minigunattackspeedstacks }} times (<attackSpeed>+{{ minigunattackspeedmax }}% %i:scaleAS% max</attackSpeed>).{{ spellmodifierdescriptionappend }}",
      maxrank: 5,
    },
    file: {
      'Characters/Jinx/Spells/JinxQAbility/JinxQ': {
        mSpell: {
          DataValues: [
            {
              name: 'RocketAoERadius',
              values: [250, 250, 250, 250, 250, 250, 250],
            },
            {
              name: 'RocketBonusRange',
              values: [75, 100, 125, 150, 175, 200, 225],
            },
            {
              name: 'MinigunAttackSpeedMax',
              values: [5, 30, 55, 80, 105, 130, 155],
            },
            {
              name: 'MinigunAttackSpeedDuration',
              values: [2.5, 2.5, 2.5, 2.5, 2.5, 2.5, 2.5],
            },
            {
              name: 'MinigunAttackSpeedStacks',
              values: [3, 3, 3, 3, 3, 3, 3],
            },
            {
              name: 'RocketTAD',
              values: [1.10000002, 1.10000002, 1.10000002, 1.10000002, 1.10000002, 1.10000002, 1.10000002],
            },
            {
              name: 'RocketASPDPenalty',
              values: [0.100000001, 0.100000001, 0.100000001, 0.100000001, 0.100000001, 0.100000001, 0.100000001],
            },
          ],
          mSpellCalculations: {
            RocketDamage: {
              DamageType: 0,
              mFormulaParts: [
                {
                  mStat: 2,
                  mDataValue: 'RocketTAD',
                  __type: 'StatByNamedDataValueCalculationPart',
                },
              ],
              __type: 'GameCalculation',
            },
          },
        },
      },
    },
  },
} as Record<string, { apiName: string; spell: { id: string; tooltip: string; maxrank: number }; file: unknown }>;
