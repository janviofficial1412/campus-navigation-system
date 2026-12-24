import { Injectable } from '@angular/core';
import { CAMPUS_NODES } from '../data/campus-nodes.data';

export interface TurnInstruction {
  type: 'left' | 'right' | 'uturn';
  junctionId: string;
  coordinateIndex: number;
  distanceFromStart: number;
  text: string;
}

export interface NavigationInstructionState {
  current: TurnInstruction | null;
  next: TurnInstruction | null;
  distanceToTurn: number | null;
}

@Injectable({
  providedIn: 'root'
})
export class TurnByTurnService {

  private instructions: TurnInstruction[] = [];

  private readonly MIN_POINT_DISTANCE = 8;
  private readonly STRAIGHT_ANGLE_THRESHOLD = 15;
  private readonly UTURN_ANGLE_THRESHOLD = 150;
  private readonly MIN_TURN_SEPARATION = 12;

  generateInstructions(
    routePath: string[],
    coordinates: [number, number][]
  ): TurnInstruction[] {

    this.instructions = [];

    if (coordinates.length < 3) {
      return [];
    }

    const cumulativeDistances: number[] = [0];

    for (let i = 1; i < coordinates.length; i++) {
      cumulativeDistances.push(
        cumulativeDistances[i - 1] +
        this.calculateDistance(coordinates[i - 1], coordinates[i])
      );
    }

    const detectedTurns: TurnInstruction[] = [];

    for (let i = 1; i < coordinates.length - 1; i++) {

      const incomingPoint = this.findPointAtDistance(
        coordinates,
        cumulativeDistances,
        i,
        -1,
        this.MIN_POINT_DISTANCE
      );

      const outgoingPoint = this.findPointAtDistance(
        coordinates,
        cumulativeDistances,
        i,
        1,
        this.MIN_POINT_DISTANCE
      );

      if (!incomingPoint || !outgoingPoint) {
        continue;
      }

      const incomingBearing = this.calculateBearing(
        incomingPoint,
        coordinates[i]
      );

      const outgoingBearing = this.calculateBearing(
        coordinates[i],
        outgoingPoint
      );

      const angle = this.normalizeAngle(
        outgoingBearing - incomingBearing
      );

      const absoluteAngle = Math.abs(angle);

      if (absoluteAngle < this.STRAIGHT_ANGLE_THRESHOLD) {
        continue;
      }

      let type: TurnInstruction['type'];
      let text: string;

      if (absoluteAngle > this.UTURN_ANGLE_THRESHOLD) {
        type = 'uturn';
        text = 'Make a U-turn';
      } else if (angle > 0) {
        type = 'right';
        text = 'Turn right';
      } else {
        type = 'left';
        text = 'Turn left';
      }

      const graphNode = routePath.find(id => {
        const node = CAMPUS_NODES[id];

        return node &&
          node.type === 'junction' &&
          Math.abs(node.coordinates.longitude - coordinates[i][0]) < 0.0000001 &&
          Math.abs(node.coordinates.latitude - coordinates[i][1]) < 0.0000001;
      });

      detectedTurns.push({
        type,
        junctionId: graphNode ?? `bend-${i}`,
        coordinateIndex: i,
        distanceFromStart: cumulativeDistances[i],
        text
      });
    }

    // Remove duplicate detections around the same physical bend.
    for (const turn of detectedTurns) {

      const previous = this.instructions[
      this.instructions.length - 1
        ];

      if (
        previous &&
        turn.distanceFromStart - previous.distanceFromStart <
        this.MIN_TURN_SEPARATION
      ) {

        const previousIndex = previous.coordinateIndex;
        const currentIndex = turn.coordinateIndex;

        const previousAngle = this.getTurnAngle(
          coordinates,
          previousIndex
        );

        const currentAngle = this.getTurnAngle(
          coordinates,
          currentIndex
        );

        if (Math.abs(currentAngle) > Math.abs(previousAngle)) {
          this.instructions[this.instructions.length - 1] = turn;
        }

        continue;
      }

      this.instructions.push(turn);
    }

    return [...this.instructions];
  }

  getInstructionState(
    travelledDistance: number
  ): NavigationInstructionState {

    const upcomingIndex = this.instructions.findIndex(
      instruction =>
        instruction.distanceFromStart > travelledDistance
    );

    if (upcomingIndex === -1) {
      return {
        current: null,
        next: null,
        distanceToTurn: null
      };
    }

    const current = this.instructions[upcomingIndex];

    return {
      current,
      next: this.instructions[upcomingIndex + 1] ?? null,
      distanceToTurn: Math.max(
        0,
        current.distanceFromStart - travelledDistance
      )
    };
  }

  reset(): void {
    this.instructions = [];
  }

  private findPointAtDistance(
    coordinates: [number, number][],
    cumulativeDistances: number[],
    startIndex: number,
    direction: -1 | 1,
    targetDistance: number
  ): [number, number] | null {

    const target = cumulativeDistances[startIndex] +
      direction * targetDistance;

    if (
      target < cumulativeDistances[0] ||
      target > cumulativeDistances[cumulativeDistances.length - 1]
    ) {
      return null;
    }

    if (direction === -1) {

      for (let i = startIndex - 1; i >= 0; i--) {

        if (cumulativeDistances[i] <= target) {

          const segmentLength =
            cumulativeDistances[i + 1] - cumulativeDistances[i];

          const fraction = segmentLength === 0
            ? 0
            : (target - cumulativeDistances[i]) / segmentLength;

          return this.interpolatePoint(
            coordinates[i],
            coordinates[i + 1],
            fraction
          );
        }
      }

    } else {

      for (let i = startIndex; i < coordinates.length - 1; i++) {

        if (cumulativeDistances[i + 1] >= target) {

          const segmentLength =
            cumulativeDistances[i + 1] - cumulativeDistances[i];

          const fraction = segmentLength === 0
            ? 0
            : (target - cumulativeDistances[i]) / segmentLength;

          return this.interpolatePoint(
            coordinates[i],
            coordinates[i + 1],
            fraction
          );
        }
      }
    }

    return null;
  }

  private getTurnAngle(
    coordinates: [number, number][],
    index: number
  ): number {

    const cumulativeDistances = [0];

    for (let i = 1; i < coordinates.length; i++) {
      cumulativeDistances.push(
        cumulativeDistances[i - 1] +
        this.calculateDistance(coordinates[i - 1], coordinates[i])
      );
    }

    const before = this.findPointAtDistance(
      coordinates, cumulativeDistances, index, -1,
      this.MIN_POINT_DISTANCE
    );

    const after = this.findPointAtDistance(
      coordinates, cumulativeDistances, index, 1,
      this.MIN_POINT_DISTANCE
    );

    if (!before || !after) return 0;

    return this.normalizeAngle(
      this.calculateBearing(coordinates[index], after) -
      this.calculateBearing(before, coordinates[index])
    );
  }

  private interpolatePoint(
    start: [number, number],
    end: [number, number],
    fraction: number
  ): [number, number] {

    return [
      start[0] + (end[0] - start[0]) * fraction,
      start[1] + (end[1] - start[1]) * fraction
    ];
  }

  private calculateBearing(
    start: [number, number],
    end: [number, number]
  ): number {

    const lat1 = start[1] * Math.PI / 180;
    const lat2 = end[1] * Math.PI / 180;
    const deltaLng = (end[0] - start[0]) * Math.PI / 180;

    const y = Math.sin(deltaLng) * Math.cos(lat2);

    const x =
      Math.cos(lat1) * Math.sin(lat2) -
      Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLng);

    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }

  private normalizeAngle(angle: number): number {
    return ((angle + 540) % 360) - 180;
  }

  private calculateDistance(
    point1: [number, number],
    point2: [number, number]
  ): number {

    const earthRadius = 6371000;

    const lat1 = point1[1] * Math.PI / 180;
    const lat2 = point2[1] * Math.PI / 180;

    const deltaLat = lat2 - lat1;
    const deltaLon = (point2[0] - point1[0]) * Math.PI / 180;

    const a =
      Math.sin(deltaLat / 2) ** 2 +
      Math.cos(lat1) * Math.cos(lat2) *
      Math.sin(deltaLon / 2) ** 2;

    return earthRadius * 2 * Math.atan2(
      Math.sqrt(a),
      Math.sqrt(1 - a)
    );
  }
}
