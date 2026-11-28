import type {
  ClassCode,
  CoachLayoutTemplateId,
  CoachSpec,
  RakeType,
  TrainCoachLayout,
  TrainType,
} from '@/lib/schemas';

export function inferRakeType(trainType: TrainType): RakeType {
  if (trainType === 'VANDE_BHARAT') return 'VANDE_BHARAT';
  if (trainType === 'RAJDHANI' || trainType === 'SHATABDI' || trainType === 'DURONTO' || trainType === 'SUPERFAST') {
    return 'LHB';
  }
  return 'ICF';
}

function addSeries(
  list: CoachSpec[],
  prefix: string,
  count: number,
  classCode: ClassCode,
  seatCapacity: number,
  layoutTemplateId: CoachLayoutTemplateId
) {
  for (let i = 1; i <= count; i += 1) {
    list.push({
      position: list.length + 1,
      coachCode: `${prefix}${i}`,
      classCode,
      seatCapacity,
      layoutTemplateId,
    });
  }
}

/**
 * Build deterministic Indian Railways rake composition (locomotive to guard)
 * aligned with PNR allocator coach numbers (H1, A2, B4, M2, S6, C3, E1, D2).
 */
export function buildTrainCoachLayout(params: {
  readonly trainNumber: string;
  readonly trainName: string;
  readonly trainType: TrainType;
  readonly hasPantry: boolean;
  readonly classes: readonly ClassCode[];
}): TrainCoachLayout {
  const rakeType = inferRakeType(params.trainType);
  const classSet = new Set(params.classes);
  const coaches: CoachSpec[] = [];

  if (rakeType === 'VANDE_BHARAT') {
    coaches.push({
      position: 1,
      coachCode: 'DTC',
      seatCapacity: 0,
      layoutTemplateId: 'LOCO',
    });
    addSeries(coaches, 'C', 4, 'CC', 78, 'VB_CC_78');
    if (classSet.has('EC')) {
      addSeries(coaches, 'E', 2, 'EC', 52, 'VB_EC_52');
    }
    addSeries(coaches, 'C', 4, 'CC', 78, 'VB_CC_78');
    // Re-number C5..C8 sequentially after E coaches
    let cIdx = 1;
    for (const c of coaches) {
      if (c.classCode === 'CC') {
        (c as { coachCode: string }).coachCode = `C${cIdx}`;
        cIdx += 1;
      }
    }
    coaches.push({
      position: coaches.length + 1,
      coachCode: 'DTC',
      seatCapacity: 0,
      layoutTemplateId: 'EOG',
    });
    return {
      trainNumber: params.trainNumber,
      trainName: params.trainName,
      rakeType,
      coaches,
      sourceNotice: 'LHB/Vande Bharat rake layout calibrated for sandbox seat visualization.',
    };
  }

  coaches.push({
    position: 1,
    coachCode: 'LOCO',
    seatCapacity: 0,
    layoutTemplateId: 'LOCO',
  });
  coaches.push({
    position: 2,
    coachCode: rakeType === 'LHB' ? 'EOG1' : 'SLR1',
    seatCapacity: 0,
    layoutTemplateId: 'EOG',
  });

  if (params.trainType !== 'RAJDHANI' && params.trainType !== 'SHATABDI' && !classSet.has('CC')) {
    coaches.push({ position: coaches.length + 1, coachCode: 'GS1', seatCapacity: 90, layoutTemplateId: 'GS' });
  }

  if (classSet.has('1A')) {
    addSeries(coaches, 'H', 1, '1A', 24, 'LHB_1A_24');
  }
  if (classSet.has('2A')) {
    addSeries(coaches, 'A', 2, '2A', 52, 'LHB_2A_52');
  }
  if (params.hasPantry && (classSet.has('1A') || classSet.has('2A') || classSet.has('3A'))) {
    coaches.push({ position: coaches.length + 1, coachCode: 'PC', seatCapacity: 0, layoutTemplateId: 'PC' });
  }
  if (classSet.has('3A')) {
    addSeries(coaches, 'B', 5, '3A', 72, 'LHB_3A_72');
  }
  if (classSet.has('3E')) {
    addSeries(coaches, 'M', 2, '3E', 83, 'LHB_3E_83');
  }
  if (classSet.has('SL')) {
    addSeries(
      coaches,
      'S',
      7,
      'SL',
      72,
      rakeType === 'LHB' ? 'LHB_SL_72' : 'ICF_SL_72'
    );
  }
  if (classSet.has('EC')) {
    addSeries(coaches, 'E', 1, 'EC', 52, 'VB_EC_52');
  }
  if (classSet.has('CC')) {
    addSeries(coaches, 'C', 5, 'CC', 78, 'VB_CC_78');
  }
  if (classSet.has('2S')) {
    addSeries(coaches, 'D', 3, '2S', 108, 'CHAIR_2S_108');
  }

  if (params.trainType !== 'RAJDHANI' && params.trainType !== 'SHATABDI' && !classSet.has('CC')) {
    coaches.push({ position: coaches.length + 1, coachCode: 'GS2', seatCapacity: 90, layoutTemplateId: 'GS' });
  }
  coaches.push({
    position: coaches.length + 1,
    coachCode: rakeType === 'LHB' ? 'EOG2' : 'SLR2',
    seatCapacity: 0,
    layoutTemplateId: 'EOG',
  });

  return {
    trainNumber: params.trainNumber,
    trainName: params.trainName,
    rakeType,
    coaches,
    sourceNotice: `${rakeType} rake sequence & berth numbering for demo passenger orientation.`,
  };
}
