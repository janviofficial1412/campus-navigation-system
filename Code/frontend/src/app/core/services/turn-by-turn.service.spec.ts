import { describe, it, expect, beforeEach } from 'vitest';
import { TurnByTurnService } from './turn-by-turn.service';
import { CAMPUS_NODES } from '../data/campus-nodes.data';

describe('TurnByTurnService', () => {

  let service: TurnByTurnService;

  const junctionEntry = Object.entries(CAMPUS_NODES).find(
    ([, node]) => node.type === 'junction'
  );

  if (!junctionEntry) {
    throw new Error('No junction found in CAMPUS_NODES');
  }

  const [junctionId, junction] = junctionEntry;

  const junctionCoordinate: [number, number] = [
    junction.coordinates.longitude,
    junction.coordinates.latitude
  ];

  const startId = Object.keys(CAMPUS_NODES).find(
    id => id !== junctionId
  )!;

  const endId = Object.keys(CAMPUS_NODES).find(
    id => id !== junctionId && id !== startId
  )!;

  function createRoute(
    outgoing: [number, number]
  ): [number, number][] {
    return [
      [junctionCoordinate[0] - 0.001, junctionCoordinate[1]],
      junctionCoordinate,
      outgoing
    ];
  }

  beforeEach(() => {
    service = new TurnByTurnService();
  });

  it('should detect a left turn', () => {
    const coordinates = createRoute([
      junctionCoordinate[0],
      junctionCoordinate[1] + 0.001
    ]);

    const result = service.generateInstructions(
      [startId, junctionId, endId],
      coordinates
    );

    expect(result.length).toBe(1);
    expect(result[0].type).toBe('left');
  });

  it('should detect a right turn', () => {
    const coordinates = createRoute([
      junctionCoordinate[0],
      junctionCoordinate[1] - 0.001
    ]);

    const result = service.generateInstructions(
      [startId, junctionId, endId],
      coordinates
    );

    expect(result.length).toBe(1);
    expect(result[0].type).toBe('right');
  });

  it('should detect a U-turn', () => {
    const coordinates = createRoute([
      junctionCoordinate[0] - 0.001,
      junctionCoordinate[1]
    ]);

    const result = service.generateInstructions(
      [startId, junctionId, endId],
      coordinates
    );

    expect(result.length).toBe(1);
    expect(result[0].type).toBe('uturn');
  });

  it('should ignore insignificant direction changes', () => {
    const coordinates = createRoute([
      junctionCoordinate[0] + 0.001,
      junctionCoordinate[1]
    ]);

    const result = service.generateInstructions(
      [startId, junctionId, endId],
      coordinates
    );

    expect(result.length).toBe(0);
  });

  it('should calculate distance to the next turn', () => {
    const coordinates = createRoute([
      junctionCoordinate[0],
      junctionCoordinate[1] + 0.001
    ]);

    service.generateInstructions(
      [startId, junctionId, endId],
      coordinates
    );

    const state = service.getInstructionState(0);

    expect(state.current).not.toBeNull();
    expect(state.distanceToTurn).toBeGreaterThan(100);
    expect(state.distanceToTurn).toBeLessThan(120);
  });

  it('should return no instructions when there are no junctions', () => {
    const result = service.generateInstructions(
      [startId, endId],
      [
        [junctionCoordinate[0], junctionCoordinate[1]],
        [junctionCoordinate[0] + 0.001, junctionCoordinate[1]]
      ]
    );

    expect(result).toEqual([]);
  });

  it('should return null instruction state after all turns are passed', () => {
    const coordinates = createRoute([
      junctionCoordinate[0],
      junctionCoordinate[1] + 0.001
    ]);

    service.generateInstructions(
      [startId, junctionId, endId],
      coordinates
    );

    const state = service.getInstructionState(100000);

    expect(state.current).toBeNull();
    expect(state.next).toBeNull();
    expect(state.distanceToTurn).toBeNull();
  });

});
