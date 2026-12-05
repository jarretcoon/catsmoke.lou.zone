/**
 * What the controller says to a car, analog (src/gamepad.ts writes it, main.ts reads it where the keys and the touch stick are read).
 * steer: -1 (full left) to 1 (full right), the same sign as the touch stick; gas and brake: 0 to 1. All zero when not driving.
 * A half push of the stick is a gentle turn, not full lock; the car's own model (src/driveModel.ts) answers any value from -1 to 1.
 */
export const padDrive = { steer: 0, gas: 0, brake: 0 };

export function setPadDrive(steer: number, gas: number, brake: number): void {
  padDrive.steer = steer;
  padDrive.gas = gas;
  padDrive.brake = brake;
}
