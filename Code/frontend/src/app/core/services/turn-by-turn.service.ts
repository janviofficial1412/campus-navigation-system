import { Injectable } from '@angular/core';
import { CAMPUS_NODES } from '../data/campus-nodes.data';

export interface TurnInstruction {
  type: 'left' | 'right' | 'uturn';
  junctionId: string;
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
  private readonly STRAIGHT_ANGLE_THRESHOLD = 25;
  private readonly UTURN_ANGLE_THRESHOLD = 150;

  generateInstructions(
    routePath: string[],
    coordinates: [number, number][]
  ): TurnInstruction[] {

    this.instructions = [];

    if (routePath.length < 3 || coordinates.length < 3) {
      return [];
    }

    const cumulativeDistances: number[] = [0];

    for (let i = 1; i < coordinates.length; i++) {
      cumulativeDistances.push(
        cumulativeDistances[i - 1] +
        this.calculateDistance(
          coordinates[i - 1],
          coordinates[i]
        )
      );
    }

    for (let i = 1; i < routePath.length - 1; i++) {

      const junctionId = routePath[i];
      const junction = CAMPUS_NODES[junctionId];

      if (!junction || junction.type !== 'junction') {
        continue;
      }

      const junctionIndex = coordinates.findIndex(
        coordinate =>
          Math.abs(
            coordinate[0] - junction.coordinates.longitude
          ) < 0.0000001 &&
          Math.abs(
            coordinate[1] - junction.coordinates.latitude
          ) < 0.0000001
      );

      if (
        junctionIndex <= 0 ||
        junctionIndex >= coordinates.length - 1
      ) {
        continue;
      }

      const incomingIndex = this.findSignificantPoint(
        coordinates,
        junctionIndex,
        -1
      );

      const outgoingIndex = this.findSignificantPoint(
        coordinates,
        junctionIndex,
        1
      );

      if (incomingIndex === -1 || outgoingIndex === -1) {
        continue;
      }

      const incomingBearing = this.calculateBearing(
        coordinates[incomingIndex],
        coordinates[junctionIndex]
      );

      const outgoingBearing = this.calculateBearing(
        coordinates[junctionIndex],
        coordinates[outgoingIndex]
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

      this.instructions.push({
        type,
        junctionId,
        distanceFromStart: cumulativeDistances[junctionIndex],
        text
      });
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

  private findSignificantPoint(
    coordinates: [number, number][],
    junctionIndex: number,
    direction: -1 | 1
  ): number {

    let index = junctionIndex + direction;

    while (index >= 0 && index < coordinates.length) {

      const distance = this.calculateDistance(
        coordinates[junctionIndex],
        coordinates[index]
      );

      if (distance >= this.MIN_POINT_DISTANCE) {
        return index;
      }

      index += direction;
    }

    return -1;
  }

  private calculateBearing(
    start: [number, number],
    end: [number, number]
  ): number {

    const [lon1, lat1] = start.map(
      value => value * Math.PI / 180
    );

    const [lon2, lat2] = end.map(
      value => value * Math.PI / 180
    );

    const y =
      Math.sin(lon2 - lon1) * Math.cos(lat2);

    const x =
      Math.cos(lat1) * Math.sin(lat2) -
      Math.sin(lat1) * Math.cos(lat2) *
      Math.cos(lon2 - lon1);

    return (
      Math.atan2(y, x) * 180 / Math.PI + 360
    ) % 360;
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

    const deltaLon =
      (point2[0] - point1[0]) * Math.PI / 180;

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
