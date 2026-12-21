import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class NavigationFeedbackService {

  private audioContext?: AudioContext;

  notifyReroute(): void {
    this.vibrate([150, 100, 150]);

    this.playTone(650, 180);
  }

  notifyArrival(): void {
    this.vibrate([300, 150, 300, 150, 500]);

    this.playTone(523, 250);
    setTimeout(() => this.playTone(659, 250), 280);
    setTimeout(() => this.playTone(784, 400), 560);
  }

  private vibrate(pattern: number[]): void {

    if (typeof navigator === 'undefined') return;

    if ('vibrate' in navigator) {
      navigator.vibrate(pattern);
    }
  }

  private playTone(
    frequency: number,
    duration: number
  ): void {

    if (typeof window === 'undefined') return;

    try {

      const AudioContextClass = window.AudioContext;

      if (!AudioContextClass) return;

      if (!this.audioContext) {
        this.audioContext = new AudioContextClass();
      }

      const context = this.audioContext;

      if (context.state === 'suspended') {
        context.resume();
      }

      const oscillator = context.createOscillator();
      const gain = context.createGain();

      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;

      gain.gain.setValueAtTime(0.15, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        context.currentTime + duration / 1000
      );

      oscillator.connect(gain);
      gain.connect(context.destination);

      oscillator.start();

      oscillator.stop(
        context.currentTime + duration / 1000
      );

    } catch (error) {
      console.error('Navigation feedback failed:', error);
    }
  }
}
