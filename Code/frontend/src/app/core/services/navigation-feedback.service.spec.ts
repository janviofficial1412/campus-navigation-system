import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NavigationFeedbackService } from './navigation-feedback.service';

describe('NavigationFeedbackService', () => {

  let service: NavigationFeedbackService;

  beforeEach(() => {
    service = new NavigationFeedbackService();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should not throw when notifying reroute', () => {
    expect(() => service.notifyReroute()).not.toThrow();
  });

  it('should not throw when notifying arrival', () => {
    vi.useFakeTimers();

    expect(() => service.notifyArrival()).not.toThrow();

    vi.runAllTimers();
    vi.useRealTimers();
  });

});
